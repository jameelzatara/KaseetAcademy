/**
 * Build-time render of a public page to HTML (used by prerender.mjs only, never shipped
 * to the browser). Search engines and AI crawlers that do not run JavaScript then read
 * the page's real content; in the browser React mounts over it as before.
 */
import { prerenderToNodeStream } from 'react-dom/static';
import { Router as WouterRouter } from 'wouter';
import App from './App';

/** Errors React hit while rendering (the page part that failed is left for the browser). */
export const lastErrors = new Map<string, string[]>();

export async function renderPage(path: string, lang: 'ar' | 'en' = 'ar'): Promise<string> {
  const errors: string[] = [];
  const search = lang === 'en' ? 'lang=en' : '';
  (globalThis as { __KASEET_SSR_LANG__?: string }).__KASEET_SSR_LANG__ = lang;
  const { prelude } = await prerenderToNodeStream(
    <WouterRouter ssrPath={path} ssrSearch={search}>
      <App />
    </WouterRouter>,
    { onError: (e) => { errors.push(e instanceof Error ? (e.stack ?? e.message) : String(e)); } },
  );
  if (errors.length) lastErrors.set(lang === 'en' ? path + '?lang=en' : path, errors);
  const chunks: Buffer[] = [];
  for await (const c of prelude) chunks.push(typeof c === 'string' ? Buffer.from(c) : c);
  return Buffer.concat(chunks).toString('utf8');
}
