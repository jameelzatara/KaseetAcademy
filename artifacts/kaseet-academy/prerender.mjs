/**
 * Build-time HTML metadata prerenderer.
 *
 * Vite produces one SPA shell. This script copies that shell to each public,
 * indexable route and gives every copy crawler-visible metadata and structured
 * data. Static route metadata comes from the shared workspace manifest.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { marked } from 'marked';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = join(__dirname, 'dist/public');
const CONTENT_DIR = join(__dirname, 'content/blog');
const ROUTES_FILE = join(__dirname, '../../lib/public-routes.json');
const BASE = 'https://kaseet.com';
const IMAGE = `${BASE}/og-image.jpg`;
const ORGANIZATION_ID = `${BASE}/#organization`;

const PAGES = JSON.parse(readFileSync(ROUTES_FILE, 'utf8'))
  .filter((route) => route.prerender !== false);

function esc(value = '') {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, content: raw };
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const separator = line.indexOf(':');
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    value = value.replace(/^(['"])([\s\S]*)\1$/, '$2');
    data[key] = value;
  }
  return { data, content: match[2].trim() };
}

function loadPosts() {
  if (!existsSync(CONTENT_DIR)) throw new Error(`Blog content directory not found: ${CONTENT_DIR}`);
  return readdirSync(CONTENT_DIR)
    .filter((file) => file.endsWith('.md'))
    .sort()
    .map((file) => {
      const { data, content } = parseFrontmatter(readFileSync(join(CONTENT_DIR, file), 'utf8'));
      const slug = data.slug || file.replace(/\.md$/, '');
      if (!data.title || !data.description || !data.publishedAt) {
        throw new Error(`Missing title, description, or publishedAt in content/blog/${file}`);
      }
      return { slug, title: data.title, desc: data.description, publishedAt: data.publishedAt, author: data.author || 'كاسيت أكاديمي', content };
    });
}

function jsonLd(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function schemasFor(page, post) {
  if (page.schema === 'home') {
    return {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'Organization', '@id': ORGANIZATION_ID, name: 'كاسيت أكاديمي', url: BASE, logo: IMAGE, image: IMAGE },
        { '@type': 'LocalBusiness', '@id': `${BASE}/#localbusiness`, name: 'كاسيت أكاديمي', url: BASE, image: IMAGE, description: page.desc, address: { '@type': 'PostalAddress', addressLocality: 'عمّان', addressCountry: 'JO' }, parentOrganization: { '@id': ORGANIZATION_ID } },
      ],
    };
  }
  if (post) {
    return {
      '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.desc,
      url: absoluteUrl(page.path), mainEntityOfPage: absoluteUrl(page.path), datePublished: post.publishedAt,
      dateModified: post.publishedAt, inLanguage: 'ar', image: IMAGE,
      author: { '@type': 'Organization', name: post.author, url: BASE }, publisher: { '@id': ORGANIZATION_ID },
    };
  }
  if (page.schema === 'course') {
    return { '@context': 'https://schema.org', '@type': 'Course', name: page.title, description: page.desc, url: absoluteUrl(page.path), image: IMAGE, inLanguage: 'ar', provider: { '@id': ORGANIZATION_ID } };
  }
  return null;
}

function absoluteUrl(path) {
  return path === '/' ? `${BASE}/` : `${BASE}${path}`;
}

function removeManagedTags(html) {
  html = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>\s*/gi, '');
  html = html.replace(/<link\b[^>]*\brel=(["'])canonical\1[^>]*>\s*/gi, '');
  html = html.replace(/<script\b[^>]*\btype=(["'])application\/ld\+json\1[^>]*>[\s\S]*?<\/script>\s*/gi, '');
  return html.replace(/<meta\b[^>]*>\s*/gi, (tag) => {
    const managed = /\b(?:name|property)=(["'])(?:description|robots|og:[^"']+|twitter:[^"']+)\1/i.test(tag);
    return managed ? '' : tag;
  });
}

/** The English copy of a page is the same path with ?lang=en (the app reads it). */
function englishUrl(path) {
  return `${absoluteUrl(path)}?lang=en`;
}

/** Arabic page + English copy, so search engines show each searcher the right one. */
function hreflangTags(page) {
  if (!page.titleEn) return '';
  return [
    `<link rel="alternate" hreflang="ar" href="${esc(absoluteUrl(page.path))}" />`,
    `<link rel="alternate" hreflang="en" href="${esc(englishUrl(page.path))}" />`,
    `<link rel="alternate" hreflang="x-default" href="${esc(absoluteUrl(page.path))}" />`,
  ].join('\n    ');
}

/** Same page with its English title, description, URL and text direction. */
function renderEnglish(template, page) {
  const en = { ...page, title: page.titleEn, desc: page.descEn, h1: page.h1En, en: true };
  return render(template.replace('<html lang="ar" dir="rtl"', '<html lang="en" dir="ltr"'), en);
}

function render(template, page, { post, articleBody } = {}) {
  const url = page.en ? englishUrl(page.path) : absoluteUrl(page.path);
  const type = post ? 'article' : 'website';
  const schema = schemasFor(page, post);
  const tags = [
    `<title>${esc(page.title)}</title>`,
    `<meta name="description" content="${esc(page.desc)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    '<meta name="robots" content="index,follow" />',
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:site_name" content="${page.en ? 'Kaseet Academy' : 'كاسيت أكاديمي'}" />`,
    `<meta property="og:locale" content="${page.en ? 'en_US' : 'ar_JO'}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:title" content="${esc(page.title)}" />`,
    `<meta property="og:description" content="${esc(page.desc)}" />`,
    `<meta property="og:image" content="${IMAGE}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${esc(page.title)}" />`,
    `<meta name="twitter:description" content="${esc(page.desc)}" />`,
    `<meta name="twitter:image" content="${IMAGE}" />`,
    schema ? `<script type="application/ld+json">${jsonLd(schema)}</script>` : '',
    hreflangTags(page),
    hintTags(page.path),
  ].filter(Boolean).join('\n    ');
  const html = removeManagedTags(template).replace('</head>', `    ${tags}\n  </head>`);
  return html.replace('<div id="root"></div>', `<div id="root">${crawlerShell(page, post, articleBody)}</div>`);
}

/**
 * Plain, readable content inside #root so search engines (and AI crawlers that
 * do not run JavaScript) see each page's heading, summary and links. Visitors
 * never see it: the branded loader covers the screen until React mounts, and
 * createRoot() replaces it with the real page, which says the same things.
 */
function crawlerShell(page, post, articleBody) {
  const en = Boolean(page.en);
  const heading = post ? post.title : page.h1 || page.title.split(' | ')[0];
  const nav = PAGES
    .filter((p) => p.path !== page.path)
    .map((p) => en && p.titleEn
      ? `<li><a href="${p.path}?lang=en">${esc(p.titleEn.split(' | ')[0])}</a></li>`
      : `<li><a href="${p.path}">${esc(p.title.split(' | ')[0])}</a></li>`)
    .join('');
  if (en) {
    return `<div lang="en" dir="ltr" data-crawler-shell>`
      + `<header><a href="/?lang=en">Kaseet Academy</a> · <a href="${page.path}" hreflang="ar" lang="ar">عربي</a></header>`
      + `<main><h1>${esc(heading)}</h1><p>${esc(page.desc)}</p></main>`
      + `<nav aria-label="Site pages"><ul>${nav}</ul></nav>`
      + `<footer><p>Kaseet Academy, Amman, Jordan · info@kaseet.com · +962 7 9023 4483</p></footer>`
      + `</div>`;
  }
  const body = articleBody
    ? `<article>${articleBody}</article>`
    : `<p>${esc(page.desc)}</p>`;
  return `<div lang="ar" dir="rtl" data-crawler-shell>`
    + `<header><a href="/">كاسيت أكاديمي</a>${page.titleEn ? ` · <a href="${page.path}?lang=en" hreflang="en" lang="en">English</a>` : ''}</header>`
    + `<main><h1>${esc(heading)}</h1>${post ? `<p>${esc(page.desc)}</p>` : ''}${body}</main>`
    + `<nav aria-label="صفحات الموقع"><ul>${nav}</ul></nav>`
    + `<footer><p>كاسيت أكاديمي، عمّان، الأردن · info@kaseet.com · +962 7 9023 4483</p></footer>`
    + `</div>`;
}

// ── Per-route loading hints ─────────────────────────────────────────────
// The app renders client-side, so without hints the browser discovers a
// route's code chunk and its hero image only after the main bundle has run.
// We emit <link rel="modulepreload"> for the route chunk (and its static
// imports) and <link rel="preload" as="image"> for the hero image, so both
// download in parallel with the main bundle.
const MANIFEST_PATH = join(DIST, '.vite/manifest.json');
const manifest = existsSync(MANIFEST_PATH) ? JSON.parse(readFileSync(MANIFEST_PATH, 'utf8')) : {};
const ENTRY_KEY = Object.keys(manifest).find((key) => manifest[key].isEntry);
const entryFiles = new Set();
(function collectEntry(key) {
  const chunk = manifest[key];
  if (!chunk || entryFiles.has(chunk.file)) return;
  entryFiles.add(chunk.file);
  (chunk.imports || []).forEach(collectEntry);
})(ENTRY_KEY);

const ROUTE_HINTS = {
  // No homepage hero preload: measured on mobile 4G it competes with the main
  // bundle for bandwidth and delays the first render (LCP 2.6s → 4.5s).
  // homeHeroPreload() is kept for a future server-rendered hero.
  '/courses/voiceover': { module: 'src/pages/CourseVoiceoverPage.tsx', image: 'voiceover-cover-900' },

  '/courses/voiceover-live': { module: 'src/pages/CourseVoiceoverLivePage.tsx', image: 'voiceover-cover-900' },
  '/courses/voiceover-advanced': { module: 'src/pages/CourseVoiceoverAdvancedPage.tsx', image: 'voiceover-advanced-cover-1080' },
  '/courses/presenter': { module: 'src/pages/CoursePresenterPage.tsx', image: 'presenter-cover-900' },
  '/courses/arabic-language': { module: 'src/pages/CourseArabicLanguagePage.tsx', image: 'arabic-language-cover-900' },
  '/masterclass-elam': { module: 'src/pages/MasarElamiPage.tsx', image: 'media-masterclass-cover-1600' },
  '/masterclass-voice': { module: 'src/pages/MasarSotiPage.tsx' },
  '/voice-test': { module: 'src/pages/VoiceTestPage.tsx', image: 'voice-hero-1400' },
  '/student-work': { module: 'src/pages/voice-bank/PublicEntry.tsx' },
  '/events': { module: 'src/pages/EventsPage.tsx' },
  '/trainers': { module: 'src/pages/TrainersPage.tsx' },
  '/blog': { module: 'src/pages/BlogIndexPage.tsx' },
  '/privacy-policy': { module: 'src/pages/PrivacyPolicyPage.tsx' },
  '/terms': { module: 'src/pages/TermsPage.tsx' },
  '/refund-policy': { module: 'src/pages/RefundPolicyPage.tsx' },
};

/**
 * Route chunk + its *substantial* static imports (≥ 8 KB, e.g. the page
 * layout), minus files the entry already loads. Measured on mobile 4G:
 * preloading every tiny icon module (20+ files) competed with the main
 * bundle and delayed the first render, so small modules are left to load
 * normally once the route chunk is parsed.
 */
const MIN_PRELOAD_BYTES = 8 * 1024;
function routeChunkFiles(moduleKey) {
  const files = [];
  const seen = new Set();
  (function walk(key, isRoot) {
    const chunk = manifest[key];
    if (!chunk || seen.has(key)) return;
    seen.add(key);
    const big = existsSync(join(DIST, chunk.file)) && statSync(join(DIST, chunk.file)).size >= MIN_PRELOAD_BYTES;
    if (!entryFiles.has(chunk.file) && (isRoot || big)) files.push(chunk.file);
    (chunk.imports || []).forEach((k) => walk(k, false));
  })(moduleKey, true);
  return files;
}

/** Hashed URL of an imported image asset, looked up by its base file name. */
function assetUrl(baseName) {
  const key = Object.keys(manifest).find((k) => k.endsWith(`/${baseName}.webp`));
  return key ? `/${manifest[key].file}` : null;
}

/** Homepage hero: same srcset/sizes as HeroSection, read from home-images.ts. */
function homeHeroPreload() {
  const source = readFileSync(join(__dirname, 'src/data/home-images.ts'), 'utf8');
  const match = source.match(/\[image0\]:\s*\{[^}]*"src":"([^"]+)","srcSet":"([^"]+)"/);
  if (!match) return '';
  const sizes = '(max-width: 767px) 1280px, max(100vw, 126.4vh)';
  return `<link rel="preload" as="image" href="${match[1]}" imagesrcset="${esc(match[2])}" imagesizes="${sizes}" fetchpriority="high" />`;
}

function hintTags(path) {
  const hint = ROUTE_HINTS[path];
  if (!hint) return '';
  const tags = [];
  if (hint.image === 'home-hero') {
    tags.push(homeHeroPreload());
  } else if (hint.image) {
    const url = assetUrl(hint.image);
    // Normal priority: discovered early, but doesn't starve the main bundle.
    if (url) tags.push(`<link rel="preload" as="image" href="${url}" type="image/webp" />`);
    else console.warn(`⚠️  hero image not found in manifest: ${hint.image}`);
  }
  if (hint.module) {
    const files = routeChunkFiles(hint.module);
    if (files.length === 0) console.warn(`⚠️  route chunk not found in manifest: ${hint.module}`);
    for (const file of files) tags.push(`<link rel="modulepreload" crossorigin href="/${file}" />`);
  }
  return tags.filter(Boolean).join('\n    ');
}

function outputDirectory(path) {
  return path === '/' ? DIST : join(DIST, path.slice(1));
}

function clearPreviousPrerenders() {
  // Delete only directories this generator owns, including legacy stale routes.
  for (const dir of ['blog', 'courses', 'trainers', 'events', 'privacy-policy', 'terms', 'refund-policy', 'masterclass-elam', 'masterclass-voice', 'masterclass-khataba', 'masar-elami', 'masar-soti', 'masar-khataba']) {
    rmSync(join(DIST, dir), { recursive: true, force: true });
  }
}

const templatePath = join(DIST, 'index.html');
if (!existsSync(templatePath)) {
  console.error('⛔ dist/public/index.html was not found — run vite build first.');
  process.exit(1);
}

// Keep the inline branded shell paintable while the main stylesheet travels.
// React mounts independently; reveal it only after its styles are ready.
const template = readFileSync(templatePath, 'utf8')
  .replace(' data-css-ready', '')
  .replace(/<link rel="stylesheet"([^>]*href="[^"]+\.css"[^>]*)>/g,
    '<link rel="preload" as="style"$1 onload="this.onload=null;this.rel=\'stylesheet\';document.documentElement.setAttribute(\'data-css-ready\',\'\')"><noscript><link rel="stylesheet"$1></noscript>');
const posts = loadPosts();
clearPreviousPrerenders();

// Generic shell for routes without a prerendered copy (SPA fallback in the
// server). It must not carry the homepage's route hints (hero preload etc.).
writeFileSync(join(DIST, 'spa.html'), template);

let count = 0;
for (const page of PAGES) {
  const dir = outputDirectory(page.path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), render(template, page));
  if (page.titleEn) writeFileSync(join(dir, 'index.en.html'), renderEnglish(template, page));
  count += 1;
}
for (const post of posts) {
  const page = { path: `/blog/${post.slug}`, title: `${post.title} | مدوّنة كاسيت`, desc: post.desc };
  const dir = outputDirectory(page.path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), render(template, page, { post, articleBody: marked.parse(post.content) }));
  count += 1;
}

// The manifest is a build artifact only; don't publish it.
rmSync(join(DIST, '.vite'), { recursive: true, force: true });

console.log(`✅ Prerendered ${count} public routes (including root index) → dist/public/`);