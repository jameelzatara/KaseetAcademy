/**
 * Serves the prerendered Kaseet Academy website (artifacts/kaseet-academy/dist/public)
 * from the same Express process as the API, replacing Replit's path router that used
 * to send "/" to a separate static server and "/api" + "/sitemap.xml" to this one.
 *
 * Behaviour mirrors artifacts/kaseet-academy/serve.mjs: precompressed .br/.gz assets,
 * long-lived caching for hashed bundles, and an SPA fallback for extension-less paths.
 */
import express, { type Express, type Request, type Response, type NextFunction } from "express";
import { existsSync } from "node:fs";
import { resolve, extname, sep, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { logger } from "./logger.js";

// Paths owned by the API — never answered by the static site.
const isApiPath = (p: string) => p === "/api" || p.startsWith("/api/") || p === "/sitemap.xml" || p.startsWith("/sitemap");

export const LEGACY_REDIRECTS: Record<string, string> = {
  "/voice-test.html": "/voice-test",
  // The masterclasses have their own pages; the generic course page showed stale facts.
  "/courses/masar-soti": "/masterclass-voice",
  "/courses/masar-elami": "/masterclass-elam",
  // Same course as /courses/voiceover — one page per course.
  "/courses/voiceover-basics": "/courses/voiceover",
  "/courses/voiceover-live": "/courses/voiceover?mode=live",
  // The voice bank became "Kaseet student work".
  "/voices": "/student-work",
  "/voices/admin": "/student-work/admin",
  "/graduation-projects": "/student-work",
  // Short and old-site links that may still sit in ads and bios (were 404 or a client-only redirect).
  "/voiceover": "/courses/voiceover",
  "/kaseet-academy": "/",
  "/kaseet-academy/voiceover": "/courses/voiceover",
  // Old-site URLs Google still had indexed (now 404). The English home lives on /?lang=en.
  "/en": "/?lang=en",
  "/en/home": "/?lang=en",
  "/privacy": "/privacy-policy",
  // Short masterclass links: answer with a real 301 instead of a client-side redirect.
  "/masar-soti": "/masterclass-voice",
  "/masar-elami": "/masterclass-elam",
};

/**
 * Redirect target with the request's query string kept (UTM tags, click ids).
 * A target with its own query (/?lang=en) keeps its values; the request's other
 * parameters are appended after them, never as a second "?".
 */
export function withQuery(to: string, originalUrl: string): string {
  const q = originalUrl.indexOf("?");
  if (q < 0) return to;
  if (!to.includes("?")) return to + originalUrl.slice(q);
  const [path, own] = to.split("?", 2);
  const merged = new URLSearchParams(own);
  const fixed = new Set(merged.keys());
  for (const [key, value] of new URLSearchParams(originalUrl.slice(q + 1))) {
    if (!fixed.has(key)) merged.append(key, value);
  }
  return `${path}?${merged.toString()}`;
}

/** Answers "is this an active course?" for /courses/<slug> URLs without a prerendered page. */
export type CourseExists = (slug: string) => Promise<boolean>;

/**
 * Wraps a database lookup with a short cache, a timeout and request sharing.
 * Answers (found or not found) are cached for ttlMs; failures and timeouts are
 * never cached and reject, so the caller can answer 503 instead of guessing.
 * Identical slugs asked at the same time share one lookup. The cache keeps at
 * most maxEntries slugs, dropping the oldest first.
 */
export function createCourseChecker(
  lookup: CourseExists,
  { ttlMs = 60_000, timeoutMs = 3_000, maxEntries = 500 } = {},
): CourseExists {
  const cache = new Map<string, { exists: boolean; at: number }>();
  const inFlight = new Map<string, Promise<boolean>>();
  const load = (slug: string): Promise<boolean> => {
    const running = inFlight.get(slug);
    if (running) return running;
    const p = lookup(slug)
      .then((exists) => {
        cache.delete(slug);
        if (cache.size >= maxEntries) cache.delete(cache.keys().next().value as string);
        cache.set(slug, { exists, at: Date.now() });
        return exists;
      })
      .finally(() => inFlight.delete(slug));
    inFlight.set(slug, p);
    return p;
  };
  return async (slug) => {
    const hit = cache.get(slug);
    if (hit && Date.now() - hit.at < ttlMs) return hit.exists;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        load(slug),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("course check timed out")), timeoutMs);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  };
}

/**
 * Routes the React app answers that have no prerendered page (sign-in, checkout,
 * admin, forms, events). Anything else
 * without a prerendered page is unknown: it still gets the app shell, which shows
 * the "not found" page, but with HTTP 404 so search engines drop it instead of
 * indexing a copy of the home page.
 */
const APP_ROUTES: RegExp[] = [
  /^\/student$/, /^\/sign-(in|up)(\/.*)?$/,
  /^\/checkout(\/success)?$/, /^\/admin(\/.*)?$/, /^\/student-work\/admin$/,
  /^\/apply\/(voice-talent|trainer)$/,
  // /courses/<slug> is not listed here: courses created from the admin are checked
  // against the database (200 / 404 / 503) in the fallback below.
  // Events: served by the app (noindex while empty) and kept out of the sitemap until there is one.
  /^\/events$/,
];
export const isAppRoute = (path: string) => APP_ROUTES.some((re) => re.test(path));

function defaultRoot(): string {
  // dist/index.mjs → artifacts/api-server/dist → artifacts/kaseet-academy/dist/public
  const here = dirname(fileURLToPath(import.meta.url));
  return resolve(here, "../../kaseet-academy/dist/public");
}

export interface StaticSiteOptions {
  courseExists: CourseExists;
  /**
   * Per-visitor limit on /courses/<slug> checks: 0 = go ahead, otherwise the
   * seconds to wait (answered 429 + Retry-After, no database work).
   */
  limitCourseChecks?: (req: Request) => number;
}

export function mountStaticSite(app: Express, { courseExists, limitCourseChecks }: StaticSiteOptions): void {
  const root = resolve(process.env.STATIC_SITE_DIR ?? defaultRoot());
  if (!existsSync(resolve(root, "index.html"))) {
    logger.info({ root }, "Static site not found — serving API only");
    return;
  }
  logger.info({ root }, "Serving static website");

  // Normalise Windows separators so the check also works in local dev.
  const immutable = (p: string) => /\/assets\/[^/]+-[\w-]{8,}\.[\w.]+$/.test(p.replace(/\\/g, "/"));
  const cache = (res: Response, file: string) =>
    res.setHeader(
      "Cache-Control",
      extname(file) === ".html" ? "no-cache"
        : immutable(file) ? "public, max-age=31536000, immutable" : "public, max-age=3600",
    );

  const site = express.Router();

  // Old URLs still shared in bios and messages → their React routes (query string kept).
  for (const [from, to] of Object.entries(LEGACY_REDIRECTS)) {
    site.get(from, (req: Request, res: Response) => {
      res.redirect(301, withQuery(to, req.originalUrl));
    });
  }

  // Precompressed text avoids spending CPU compressing the same bundles per request.
  site.use((req: Request, res: Response, next: NextFunction) => {
    if (!["GET", "HEAD"].includes(req.method)) return next();
    let file: string;
    try { file = resolve(root, "." + decodeURIComponent(req.path)); } catch { res.sendStatus(400); return; }
    if (!file.startsWith(root + sep) || !/\.(js|css|svg|json|html|xml|txt)$/.test(file)) return next();
    res.vary("Accept-Encoding");
    const encoding = req.acceptsEncodings("br", "gzip", "identity");
    const compressed = file + (encoding === "br" ? ".br" : encoding === "gzip" ? ".gz" : "");
    if (compressed === file || !existsSync(compressed)) return next();
    cache(res, file);
    res.type(extname(file)).setHeader("Content-Encoding", encoding as string);
    res.sendFile(compressed, { cacheControl: false }, (err) => { if (err) next(err); });
  });
  // One URL per page, without a trailing slash: that is the form in the sitemap,
  // the canonical tags and every internal link. A prerendered page lives at
  // <path>/index.html, so serve it straight from "/path" (no redirect), and send
  // "/path/" to "/path" so search engines never see two copies.
  // "?lang=en" gets the page's English copy (index.en.html), so crawlers that do
  // not run JavaScript still see an English title, description and heading.
  site.use((req: Request, res: Response, next: NextFunction) => {
    if (!["GET", "HEAD"].includes(req.method) || extname(req.path)) return next();
    const clean = req.path === "/" ? "/" : req.path.replace(/\/+$/, "");
    const file = req.query.lang === "en" ? "index.en.html" : "index.html";
    let page: string;
    try { page = resolve(root, "." + decodeURIComponent(clean), file); } catch { res.sendStatus(400); return; }
    if (!page.startsWith(root + sep) || !existsSync(page)) {
      if (file === "index.html") return next();
      try { page = resolve(root, "." + decodeURIComponent(clean), "index.html"); } catch { res.sendStatus(400); return; }
      if (!page.startsWith(root + sep) || !existsSync(page)) return next();
    }
    if (clean !== req.path) {
      const q = req.originalUrl.indexOf("?");
      res.redirect(301, clean + (q >= 0 ? req.originalUrl.slice(q) : ""));
      return;
    }
    res.vary("Accept-Encoding");
    const encoding = req.acceptsEncodings("br", "gzip", "identity");
    const compressed = page + (encoding === "br" ? ".br" : encoding === "gzip" ? ".gz" : "");
    res.setHeader("Cache-Control", "no-cache");
    if (compressed !== page && existsSync(compressed)) {
      res.type("html").setHeader("Content-Encoding", encoding as string);
      res.sendFile(compressed, { cacheControl: false }, (err) => { if (err) next(err); });
      return;
    }
    res.sendFile(page, { cacheControl: false }, (err) => { if (err) next(err); });
  });
  site.use(express.static(root, { setHeaders: cache, redirect: false }));
  // Routes without a prerendered copy get the generic shell (spa.html), which
  // has no route-specific preloads; fall back to index.html for older builds.
  const shell = existsSync(resolve(root, "spa.html")) ? "spa.html" : "index.html";
  site.get("/{*path}", async (req: Request, res: Response, next: NextFunction) => {
    // Missing chunks must fail, not return an HTML SPA shell.
    if (extname(req.path)) { res.sendStatus(404); return; }
    res.setHeader("Cache-Control", "no-cache");
    const clean = req.path === "/" ? "/" : req.path.replace(/\/+$/, "");
    const course = /^\/courses\/([a-z0-9-]+)$/.exec(clean);
    if (course) {
      // A course created from the admin: 200 only when the database confirms it.
      const wait = limitCourseChecks?.(req) ?? 0;
      if (wait) {
        res.status(429).setHeader("Retry-After", String(wait));
        res.setHeader("Cache-Control", "no-store");
        res.type("text/plain").send("Too many requests");
        return;
      }
      let exists: boolean;
      try {
        exists = await courseExists(course[1]);
      } catch (err) {
        // Could not check (database down or slow): say "try later" rather than
        // guess — 503 does not change what search engines have indexed.
        logger.warn({ err, slug: course[1] }, "Course check failed — answering 503");
        res.status(503).setHeader("Retry-After", "300");
        res.setHeader("Cache-Control", "no-store");
        res.sendFile(resolve(root, shell), { cacheControl: false }, (e) => { if (e) next(e); });
        return;
      }
      if (!exists) res.status(404).setHeader("X-Robots-Tag", "noindex");
    } else if (!isAppRoute(clean)) {
      // Unknown page: 404 plus noindex, so search engines never list it.
      res.status(404).setHeader("X-Robots-Tag", "noindex");
    }
    res.sendFile(resolve(root, shell), { cacheControl: false }, (err) => { if (err) next(err); });
  });

  app.use((req, res, next) => (isApiPath(req.path) ? next() : site(req, res, next)));
}
