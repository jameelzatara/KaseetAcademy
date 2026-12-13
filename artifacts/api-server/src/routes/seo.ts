import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";
import { pool } from "@workspace/db";
import publicRoutes from "../../../../lib/public-routes.json" with { type: "json" };

const router = Router();
const SITE_URL = "https://kaseet.com";
const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const BLOG_DIR_CANDIDATES = [
  path.join(process.cwd(), "artifacts/kaseet-academy/content/blog"),
  path.resolve(process.cwd(), "../kaseet-academy/content/blog"),
  path.resolve(MODULE_DIR, "../../kaseet-academy/content/blog"),
];

type SitemapEntry = {
  path: string;
  changefreq: "daily" | "weekly" | "monthly" | "yearly";
  priority: number;
  lastmod?: string;
};

function assertValidSitemapPath(entry: SitemapEntry, source: string): void {
  if (!entry.path.startsWith("/") || entry.path.includes("?") || entry.path.includes("#")) {
    throw new Error(`${source} produced an invalid sitemap path: ${entry.path}`);
  }
  const url = new URL(entry.path, SITE_URL);
  if (url.origin !== SITE_URL || `${url.pathname}${url.search}${url.hash}` !== entry.path) {
    throw new Error(`${source} produced an unsafe sitemap path: ${entry.path}`);
  }
}

const STATIC_PUBLIC_ROUTES: SitemapEntry[] = publicRoutes.map(({ path, changefreq, priority }) => ({
  path,
  changefreq: changefreq as SitemapEntry["changefreq"],
  priority,
}));

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function frontmatterValue(source: string, key: string): string | undefined {
  const match = source.match(new RegExp(`^${key}:\\s*(.+)$`, "m"));
  return match?.[1]?.trim().replace(/^['"]|['"]$/g, "");
}

async function getBlogEntries(): Promise<SitemapEntry[]> {
  for (const blogDir of BLOG_DIR_CANDIDATES) {
    try {
      const files = (await readdir(blogDir)).filter((file) => file.endsWith(".md"));
      if (files.length === 0) {
        throw new Error(`Blog content directory is empty: ${blogDir}`);
      }
      return await Promise.all(files.map(async (file) => {
        const fullPath = path.join(blogDir, file);
        const [source, fileStat] = await Promise.all([readFile(fullPath, "utf8"), stat(fullPath)]);
        const slug = frontmatterValue(source, "slug") ?? file.replace(/\.md$/, "");
        const publishedAt = frontmatterValue(source, "publishedAt");
        return {
          path: `/blog/${slug}`,
          changefreq: "monthly" as const,
          priority: 0.8,
          lastmod: publishedAt || fileStat.mtime.toISOString().slice(0, 10),
        };
      }));
    } catch {
      // Try the next path: development and production use different cwd values.
    }
  }
  throw new Error("Blog content could not be loaded from any runtime path");
}

// Courses listed elsewhere in the sitemap (the masterclass pages) or not bookable,
// so /courses/<slug> must not be offered to search engines for them.
// voiceover-live is the live mode of /courses/voiceover (redirected), not a page of its own.
const NOT_A_COURSE_PAGE = new Set(["masar-soti", "masar-elami", "masar-khataba", "public-speaking", "voiceover-live"]);

async function getCourseEntries(): Promise<SitemapEntry[]> {
  const { rows } = await pool.query<{ slug: string; updated_at: Date | string | null }>(
    `SELECT slug, updated_at
     FROM courses
     WHERE status = 'active'
     ORDER BY display_order ASC, id ASC`,
  );
  if (rows.length === 0) {
    throw new Error("Production database returned no active courses");
  }
  return rows.filter((course) => !NOT_A_COURSE_PAGE.has(course.slug)).map((course) => ({
    path: `/courses/${course.slug}`,
    changefreq: "weekly",
    priority: 0.9,
    lastmod: course.updated_at ? new Date(course.updated_at).toISOString().slice(0, 10) : undefined,
  }));
}

function buildSitemapXml(entries: SitemapEntry[]): string {
  const urls = entries.map((entry) => {
    const fields = [
      `    <loc>${escapeXml(`${SITE_URL}${entry.path}`)}</loc>`,
      entry.lastmod ? `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : "",
      `    <changefreq>${entry.changefreq}</changefreq>`,
      `    <priority>${entry.priority.toFixed(1)}</priority>`,
    ].filter(Boolean).join("\n");
    return `  <url>\n${fields}\n  </url>`;
  }).join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function assertSitemapContainsExpectedEntries(
  xml: string,
  entries: SitemapEntry[],
  blogEntries: SitemapEntry[],
  courseEntries: SitemapEntry[],
): void {
  const locations = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  if (locations.length !== entries.length || new Set(locations).size !== locations.length) {
    throw new Error("Generated sitemap contains missing or duplicate URLs");
  }
  const locationSet = new Set(locations);
  for (const entry of [...blogEntries, ...courseEntries]) {
    const expected = escapeXml(`${SITE_URL}${entry.path}`);
    if (!locationSet.has(expected)) {
      throw new Error(`Generated sitemap is missing expected live URL: ${entry.path}`);
    }
  }
  if (!xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset ') || !xml.endsWith("</urlset>\n")) {
    throw new Error("Generated sitemap is not a complete XML document");
  }
}

router.get("/sitemap.xml", async (_req, res) => {
  try {
    const [blogEntries, courseEntries] = await Promise.all([
      getBlogEntries(),
      getCourseEntries(),
    ]);
    const uniqueEntries = new Map<string, SitemapEntry>();
    for (const [source, entries] of [
      ["static routes", STATIC_PUBLIC_ROUTES],
      ["blog content", blogEntries],
      ["active courses", courseEntries],
    ] as const) {
      for (const entry of entries) {
        assertValidSitemapPath(entry, source);
        uniqueEntries.set(entry.path, entry);
      }
    }
    const entries = [...uniqueEntries.values()];
    const xml = buildSitemapXml(entries);
    assertSitemapContainsExpectedEntries(xml, entries, blogEntries, courseEntries);

    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.send(xml);
  } catch (error) {
    console.error("[seo] sitemap generation failed:", error);
    res.status(500).type("text/plain").send("Unable to generate sitemap");
  }
});

export default router;