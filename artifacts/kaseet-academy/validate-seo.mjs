import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST = join(HERE, 'dist/public');
const SEO_ROUTE = resolve(HERE, '../api-server/src/routes/seo.ts');
const API_ARTIFACT_CONFIG = resolve(HERE, '../api-server/.replit-artifact/artifact.toml');
const ROUTES_FILE = resolve(HERE, '../../lib/public-routes.json');
const SITE = 'https://kaseet.com';
const errors = [];

function fail(message) {
  errors.push(message);
}

function matches(html, pattern) {
  return [...html.matchAll(pattern)];
}

function routeFor(file) {
  const directory = relative(DIST, dirname(file)).split(sep).join('/');
  return directory ? `/${directory}` : '/';
}

function findPrerenderedHtml(directory) {
  return readdirSync(directory).flatMap((name) => {
    const file = join(directory, name);
    if (statSync(file).isDirectory()) return findPrerenderedHtml(file);
    return name === 'index.html' ? [file] : [];
  });
}

function expectedSchema(route) {
  if (route === '/') return ['Organization', 'LocalBusiness'];
  if (route.startsWith('/courses/') || route.startsWith('/masterclass-')) return ['Course'];
  if (route.startsWith('/blog/')) return ['BlogPosting'];
  return [];
}

function validatePage(file) {
  const route = routeFor(file);
  const html = readFileSync(file, 'utf8');
  const canonical = route === '/' ? `${SITE}/` : `${SITE}${route}`;
  const checks = [
    ['title', matches(html, /<title\b[^>]*>[\s\S]*?<\/title>/gi)],
    ['description', matches(html, /<meta\b(?=[^>]*\bname=["']description["'])[^>]*>/gi)],
    ['canonical', matches(html, /<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/gi)],
    ['og:type', matches(html, /<meta\b(?=[^>]*\bproperty=["']og:type["'])[^>]*>/gi)],
  ];

  for (const [name, found] of checks) {
    if (found.length !== 1) fail(`${route}: expected exactly one ${name}, found ${found.length}`);
  }

  if (checks[0][1].length === 1 && !/<title\b[^>]*>\s*\S[\s\S]*<\/title>/i.test(checks[0][1][0][0])) {
    fail(`${route}: title is empty`);
  }
  if (checks[1][1].length === 1 && !/\bcontent=["']\s*\S[^"']*["']/i.test(checks[1][1][0][0])) {
    fail(`${route}: description is empty`);
  }
  if (checks[2][1].length === 1 && !checks[2][1][0][0].includes(`href="${canonical}"`)) {
    fail(`${route}: canonical must be ${canonical}`);
  }
  if (checks[3][1].length === 1 && !/\bcontent=["'](?:website|article)["']/i.test(checks[3][1][0][0])) {
    fail(`${route}: og:type must be website or article`);
  }

  const schemas = matches(html, /<script\b(?=[^>]*\btype=["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script>/gi);
  const schemaTypes = [];
  for (const schema of schemas) {
    try {
      const value = JSON.parse(schema[1]);
      const nodes = Array.isArray(value?.['@graph']) ? value['@graph'] : [value];
      schemaTypes.push(...nodes.map((node) => node?.['@type']).filter(Boolean));
    } catch (error) {
      fail(`${route}: invalid JSON-LD (${error.message})`);
    }
  }
  for (const type of expectedSchema(route)) {
    if (!schemaTypes.includes(type)) fail(`${route}: missing expected ${type} JSON-LD`);
  }
}

function validateRobots() {
  const file = join(DIST, 'robots.txt');
  if (!existsSync(file)) return fail('robots.txt is missing from dist/public');
  const robots = readFileSync(file, 'utf8');
  if (!/^User-agent:\s*\*$/mi.test(robots)) fail('robots.txt must include User-agent: *');
  if (!/^Allow:\s*\/$/mi.test(robots)) fail('robots.txt must allow /');
  if (!new RegExp(`^Sitemap:\\s*${SITE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\/sitemap\\.xml$`, 'mi').test(robots)) {
    fail(`robots.txt must reference ${SITE}/sitemap.xml`);
  }
}

function validateSitemapContract(prerenderedRoutes) {
  if (!existsSync(SEO_ROUTE)) return fail(`sitemap route source is missing: ${SEO_ROUTE}`);
  if (!existsSync(API_ARTIFACT_CONFIG)) return fail(`API deployment config is missing: ${API_ARTIFACT_CONFIG}`);
  if (!existsSync(ROUTES_FILE)) return fail(`shared public route manifest is missing: ${ROUTES_FILE}`);
  const source = readFileSync(SEO_ROUTE, 'utf8');
  const apiArtifactConfig = readFileSync(API_ARTIFACT_CONFIG, 'utf8');
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(ROUTES_FILE, 'utf8'));
  } catch (error) {
    return fail(`Could not read shared public route manifest: ${error.message}`);
  }
  const sitemapRoutes = manifest.map((entry) => entry.path);
  if (!sitemapRoutes.length) fail('Sitemap has no static public routes');
  if (new Set(sitemapRoutes).size !== sitemapRoutes.length) fail('Sitemap contains duplicate static routes');
  if (!source.includes('publicRoutes from "../../../../lib/public-routes.json"')) {
    fail('Sitemap generator must consume the shared public route manifest');
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapRoutes
    .map((route) => `  <url><loc>${SITE}${route}</loc></url>`)
    .join('\n')}\n</urlset>`;
  if (!/^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset\b[\s\S]*<\/urlset>\s*$/.test(xml)) {
    fail('Generated sitemap XML is not a complete XML urlset document');
  }
  for (const loc of matches(xml, /<loc>([\s\S]*?)<\/loc>/g)) {
    try {
      new URL(loc[1]);
    } catch {
      fail(`Sitemap contains an invalid URL: ${loc[1]}`);
    }
  }

  for (const entry of manifest) {
    const route = entry.path;
    if (route === '/voice-test.html') {
      if (!existsSync(join(DIST, 'voice-test.html'))) fail('/voice-test.html is listed in sitemap but missing from build');
    } else if (entry.prerender !== false && !prerenderedRoutes.has(route)) {
      fail(`${route} is listed in sitemap but has no prerendered page`);
    }
  }
  for (const route of prerenderedRoutes) {
    if (route.startsWith('/blog/')) continue;
    if (!sitemapRoutes.includes(route)) fail(`${route} is prerendered but missing from sitemap`);
  }

  if (!/res\.setHeader\("Content-Type",\s*"application\/xml; charset=utf-8"\)/.test(source)) {
    fail('Sitemap endpoint must return an XML content type');
  }
  if (!/escapeXml\(`\$\{SITE_URL\}\$\{entry\.path\}`\)/.test(source)) {
    fail('Sitemap <loc> values must be XML-escaped');
  }
  if (!source.includes('assertSitemapContainsExpectedEntries(xml, entries, blogEntries, courseEntries)')) {
    fail('Sitemap endpoint must verify live course and blog URLs before returning success');
  }
  if (!/\[services\.production\.health\.startup\]\s+path\s*=\s*"\/sitemap\.xml"/m.test(apiArtifactConfig)) {
    fail('Production deployment health must be gated by the live /sitemap.xml endpoint');
  }
}

if (!existsSync(DIST)) {
  console.error('⛔ dist/public was not found — run the production build first.');
  process.exit(1);
}

const pages = findPrerenderedHtml(DIST);
const routes = new Set(pages.map(routeFor));
for (const page of pages) validatePage(page);
validateRobots();
validateSitemapContract(routes);

if (errors.length) {
  console.error(`⛔ SEO validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`✅ SEO validation passed for ${pages.length} prerendered pages, robots.txt, and sitemap XML contract.`);