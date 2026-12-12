/**
 * usePageMeta — updates <title>, canonical, and OG/Twitter meta tags dynamically.
 * Since this is a client-side SPA, social bots see the static index.html
 * tags (homepage values). This hook updates the live DOM so that Google's
 * JS-rendering crawler and browser tab titles stay accurate.
 *
 * title / description accept a plain string (Arabic-only callers keep working)
 * or a bilingual { ar, en } object — or a string already chosen with tr(...).
 */
import { useEffect } from 'react';
import { useLang, pick, type Bi } from '@/i18n/LanguageContext';

type MetaText = string | Bi<string>;

interface PageMeta {
  title: MetaText;
  description?: MetaText;
  ogImage?: string; // absolute URL — defaults to https://kaseet.com/og-image.jpg
  ogType?: 'website' | 'article';
  noIndex?: boolean; // true for error/utility pages that shouldn't be indexed
}

const SITE_NAME_AR   = 'كاسيت أكاديمي';
const SITE_NAME_EN   = 'Kaseet Academy';
const OG_BASE        = 'https://kaseet.com';
const OG_IMG_DEFAULT = `${OG_BASE}/og-image.jpg`;

function setMeta(selector: string, attribute: 'name' | 'property', key: string, value: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attribute, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

function setCanonical(url: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', url);
}

/** Arabic page ↔ English copy (?lang=en), mirroring the prerendered tags. */
function setAlternate(hreflang: string, url: string) {
  let el = document.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${hreflang}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'alternate');
    el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', url);
}

function setRobots(noIndex: boolean) {
  let el = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', 'robots');
    document.head.appendChild(el);
  }
  // Keep links crawlable on utility pages while excluding that URL itself.
  el.setAttribute('content', noIndex ? 'noindex, follow' : 'index, follow');
}

export function usePageMeta({ title: titleIn, description: descIn, ogImage, ogType = 'website', noIndex }: PageMeta) {
  const { lang, isEn } = useLang();
  const title       = pick<string>(titleIn, lang);
  const description = descIn === undefined ? undefined : pick<string>(descIn, lang);

  useEffect(() => {
    const siteName  = isEn ? SITE_NAME_EN : SITE_NAME_AR;
    const fullTitle = isEn
      ? (title === SITE_NAME_EN || title.endsWith(`| ${SITE_NAME_EN}`) ? title : `${title} | ${SITE_NAME_EN}`)
      : (title === SITE_NAME_AR ? `${SITE_NAME_AR} | Kaseet Academy` : title.endsWith(`| ${SITE_NAME_AR}`) ? title : `${title} | ${SITE_NAME_AR}`);
    const img       = ogImage ? new URL(ogImage, OG_BASE).href : OG_IMG_DEFAULT;
    const pagePath  = window.location.pathname.replace(/\/{2,}/g, '/');

    // Build canonical from OG_BASE + current pathname (strip hash/search)
    const arabicUrl = pagePath === '/' ? `${OG_BASE}/` : `${OG_BASE}${pagePath.replace(/\/$/, '')}`;
    const englishUrl = `${arabicUrl}?lang=en`;
    const canonical = isEn ? englishUrl : arabicUrl;
    const url       = canonical; // og:url matches canonical

    document.title = fullTitle;

    // Canonical link
    setCanonical(canonical);
    if (!noIndex) {
      setAlternate('ar', arabicUrl);
      setAlternate('en', englishUrl);
      setAlternate('x-default', arabicUrl);
    }
    setRobots(Boolean(noIndex));

    setMeta('meta[name="description"]', 'name', 'description', description ?? '');

    // OG tags
    setMeta('meta[property="og:title"]',       'property', 'og:title', fullTitle);
    setMeta('meta[property="og:description"]', 'property', 'og:description', description ?? '');
    setMeta('meta[property="og:type"]',        'property', 'og:type', ogType);
    setMeta('meta[property="og:site_name"]',   'property', 'og:site_name', siteName);
    setMeta('meta[property="og:locale"]',      'property', 'og:locale', isEn ? 'en_US' : 'ar_JO');
    setMeta('meta[property="og:url"]',         'property', 'og:url', url);
    setMeta('meta[property="og:image"]',       'property', 'og:image', img);

    // Twitter
    setMeta('meta[name="twitter:card"]',        'name', 'twitter:card', 'summary_large_image');
    setMeta('meta[name="twitter:title"]',       'name', 'twitter:title', fullTitle);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description ?? '');
    setMeta('meta[name="twitter:image"]',       'name', 'twitter:image', img);
  }, [title, description, ogImage, ogType, noIndex, isEn]);
}
