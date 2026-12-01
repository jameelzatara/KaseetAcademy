/**
 * Build-time HTML metadata prerenderer.
 *
 * Vite produces one SPA shell. This script copies that shell to each public,
 * indexable route and gives every copy crawler-visible metadata and structured
 * data. Static route metadata comes from the shared workspace manifest.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'fs';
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

function render(template, page, { post, articleBody } = {}) {
  const url = absoluteUrl(page.path);
  const type = post ? 'article' : 'website';
  const schema = schemasFor(page, post);
  const tags = [
    `<title>${esc(page.title)}</title>`,
    `<meta name="description" content="${esc(page.desc)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    '<meta name="robots" content="index,follow" />',
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:site_name" content="كاسيت أكاديمي" />`,
    '<meta property="og:locale" content="ar_JO" />',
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
  ].filter(Boolean).join('\n    ');
  let html = removeManagedTags(template).replace('</head>', `    ${tags}\n  </head>`);
  if (articleBody) {
    html = html.replace('</body>', `  <noscript><article lang="ar" dir="rtl"><h1>${esc(post.title)}</h1>${articleBody}</article></noscript>\n</body>`);
  }
  return html;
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

let count = 0;
for (const page of PAGES) {
  const dir = outputDirectory(page.path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), render(template, page));
  count += 1;
}
for (const post of posts) {
  const page = { path: `/blog/${post.slug}`, title: `${post.title} | مدوّنة كاسيت`, desc: post.desc };
  const dir = outputDirectory(page.path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), render(template, page, { post, articleBody: marked.parse(post.content) }));
  count += 1;
}

console.log(`✅ Prerendered ${count} public routes (including root index) → dist/public/`);