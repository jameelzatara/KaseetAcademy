/**
 * BlogPostPage — التصميم منقول حرفياً من blog-article.html
 * ⛔ لا Tailwind · ⛔ لا تعديل على الألوان أو المقاسات
 */
import { useEffect, useMemo, useRef } from 'react';
import { Link, useParams } from 'wouter';
import PageBreadcrumb from '@/components/PageBreadcrumb';
import SiteFooter from '../components/SiteFooter';
import { usePageMeta } from '../hooks/usePageMeta';
import { getBlogPost, getRelatedPosts, localizePost, BLOG_CATEGORY_EN } from '../data/blog';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';

const BASE_SITE = 'https://kaseet.com';

/* ── حقن mid-cta بعد ثاني عنصر h2 ─────────────────────── */
const MID_CTA_AR = `
<div class="mid-cta">
  <div class="mc-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/></svg></div>
  <div class="mc-b">
    <b>هل تريد معرفة مستوى صوتك الحقيقي؟</b>
    <span>تقييم صوتي مجاني يستمع إليه مدرّب متخصّص — يحدّد نقاط قوّتك ومسار تطوّرك.</span>
  </div>
  <a class="btn btn-gold" href="/kaseet-academy/voiceover">سمّعنا صوتك ←</a>
</div>`;

const MID_CTA_EN = `
<div class="mid-cta">
  <div class="mc-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/></svg></div>
  <div class="mc-b">
    <b>Want to know how good your voice really is?</b>
    <span>A free voice assessment, listened to by a specialist trainer — it pinpoints your strengths and your path forward.</span>
  </div>
  <a class="btn btn-gold" href="/kaseet-academy/voiceover">Test your voice →</a>
</div>`;

function injectMidCta(html: string, isEn = false): string {
  let count = 0;
  const cta = isEn ? MID_CTA_EN : MID_CTA_AR;
  return html.replace(/<h2/g, (match) => {
    count++;
    return count === 2 ? cta + match : match;
  });
}

/* ── الغلاف المولَّد ─────────────────────────────────────── */
function GeneratedCover({ slug, title, category }: { slug: string; title: string; category: string }) {
  const { tr, isEn } = useLang();
  const catGrad: Record<string, string> = {
    'البداية':  'radial-gradient(ellipse 80% 74% at 28% 18%,color-mix(in srgb,var(--k-honey) 26%,transparent),transparent 72%)',
    'المهارة':  'radial-gradient(ellipse 80% 74% at 28% 18%,rgba(74,130,196,.26),transparent 72%)',
    'التقنية':  'radial-gradient(ellipse 80% 74% at 28% 18%,rgba(62,90,128,.26),transparent 72%)',
    'السوق':    'radial-gradient(ellipse 80% 74% at 28% 18%,rgba(107,91,168,.26),transparent 72%)',
    'قصص':      'radial-gradient(ellipse 80% 74% at 28% 18%,rgba(31,157,87,.22),transparent 72%)',
  };
  return (
    <div className="gc" style={{ ['--gc-grad' as string]: catGrad[category] || catGrad['المهارة'] }}>
      <svg className="gc-pat" preserveAspectRatio="none" viewBox="0 0 800 400" aria-hidden="true">
        <defs>
          <pattern id={`fm-art-${slug}`} width="44" height="44" patternUnits="userSpaceOnUse">
            <path d="M0,0 L22,22 L0,44 Z" fill="rgba(255,255,255,.022)" />
            <path d="M44,0 L22,22 L44,44 Z" fill="rgba(255,255,255,.042)" />
            <path d="M0,0 L22,22 L44,0 Z" fill="rgba(255,255,255,.034)" />
            <path d="M0,44 L22,22 L44,44 Z" fill="rgba(255,255,255,.012)" />
          </pattern>
        </defs>
        <rect width="800" height="400" fill={`url(#fm-art-${slug})`} />
      </svg>
      <span className="gc-cat">{isEn ? (BLOG_CATEGORY_EN[category] ?? category) : category}</span>
      <h2 className="gc-title">{title}</h2>
      <span className="gc-mark">{tr('كاسيت', 'Kaseet')}</span>
    </div>
  );
}

export default function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const post     = getBlogPost(slug ?? '');
  const related  = getRelatedPosts(slug ?? '', 3);
  const barRef   = useRef<HTMLDivElement>(null);
  const { tr, isEn, dir } = useLang();
  const { isLight } = useTheme();
  const t        = useMemo(() => (post ? localizePost(post, isEn) : undefined), [post, isEn]);

  usePageMeta({
    title:       t ? tr(`${t.title} — مدوّنة كاسيت`, `${t.title} — Kaseet Blog`) : tr('مدوّنة كاسيت', 'Kaseet Blog'),
    description: t?.description ?? '',
    ogImage:     post ? `${BASE_SITE}/og-blog-${post.slug}.jpg` : undefined,
    ogType:      post ? 'article' : 'website',
    noIndex:     !post,
  });

  /* ── شريط التقدّم (منقول حرفياً من blog-article.html) ─── */
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    function onScroll() {
      const h = document.documentElement.scrollHeight - innerHeight;
      bar!.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + '%';
    }
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);


  /* ── Article-specific metadata + structured data ───────── */
  useEffect(() => {
    if (!post || !t) return;
    const canonical = `${BASE_SITE}/blog/${post.slug}`;
    const ogImg     = `${BASE_SITE}/og-blog-${post.slug}.jpg`;

    const setArticleMeta = (key: string, value: string) => {
      const sel = `meta[property="${key}"]`;
      let el = document.querySelector<HTMLMetaElement>(sel);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute('property', key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', value);
    };

    setArticleMeta('article:published_time', post.publishedAt);
    setArticleMeta('article:author', t.author);

    // JSON-LD BlogPosting (بلا aggregateRating)
    let ld = document.getElementById('ld-article') as HTMLScriptElement | null;
    if (!ld) { ld = document.createElement('script'); ld.id = 'ld-article'; ld.type = 'application/ld+json'; document.head.appendChild(ld); }
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: t.title,
      description: t.description,
      inLanguage: isEn ? 'en' : 'ar',
      author: { '@type': 'Organization', name: t.author },
      datePublished: post.publishedAt,
      publisher: { '@type': 'Organization', name: isEn ? 'Kaseet Academy' : 'كاسيت أكاديمي', url: BASE_SITE },
      image: ogImg,
      url: canonical,
    });

    return () => {
      document.getElementById('ld-article')?.remove();
      document.querySelector('meta[property="article:published_time"]')?.remove();
      document.querySelector('meta[property="article:author"]')?.remove();
    };
  }, [post, t, isEn]);

  if (!post) {
    return (
      <>
        <div style={{ background: 'var(--k-bg)', minHeight: '100vh', paddingTop: 120, textAlign: 'center', color: 'var(--k-honey-t)', fontFamily: 'var(--font-ar)' }}>
          <h1 style={{ fontSize: 32 }}>{tr('المقال غير موجود', 'Article not found')}</h1>
          <Link href="/blog" style={{ color: 'var(--k-honey-t)', marginTop: 24, display: 'inline-block' }}>← {tr('العودة للمدوّنة', 'Back to the blog')}</Link>
        </div>
        <SiteFooter />
      </>
    );
  }

  const tt          = t ?? localizePost(post, isEn);
  const bodyWithCta = injectMidCta(tt.body, isEn);

  return (
    <>
      {/* ── الأنماط المنقولة حرفياً ────────────────────── */}
      <style>{`
.art-page{font-family:var(--font-ar);background:#1A2533;color:#FFFFFF;line-height:1.9;-webkit-font-smoothing:antialiased;padding-top:64px}
.art-page::before{content:"";position:fixed;inset:0;z-index:0;pointer-events:none;background-image:linear-gradient(to right,rgb(var(--k-w) / .016) 1px,transparent 1px),linear-gradient(to bottom,rgb(var(--k-w) / .016) 1px,transparent 1px);background-size:64px 64px}
.art-page .page{position:relative;z-index:1}
.art-num{font-family:'Poppins'}
.art-page .btn{display:inline-flex;align-items:center;justify-content:center;gap:9px;font-family:inherit;font-size:15px;font-weight:700;padding:13px 26px;border-radius:999px;border:1px solid transparent;cursor:pointer;text-decoration:none;transition:.22s;white-space:nowrap}
.art-page .btn-gold{background:#FFC107;color:#1A1206;box-shadow:0 10px 28px rgba(255,193,7,.22)}
.art-page .btn-gold:hover{transform:translateY(-2px)}
.art-page .btn-ghost{background:rgb(var(--k-w) / .05);color:#FFFFFF;border-color:rgb(var(--k-w) / .16)}
.art-page .btn-ghost:hover{border-color:color-mix(in srgb,var(--k-honey) 38%,transparent);color:var(--k-honey-t)}
.bar{position:fixed;top:0;inset-inline-start:0;height:3px;background:var(--k-honey);z-index:70;width:0;transition:width .1s linear}
.crumb{max-width:720px;margin:0 auto;padding:30px 24px 0;font-size:13.5px;color:#7B879B}
.crumb a{color:#7B879B;text-decoration:none}
.crumb a:hover{color:var(--k-honey-t)}
.crumb .sep{margin:0 8px;opacity:.5}
.head{max-width:720px;margin:0 auto;padding:20px 24px 0}
.head .tag{display:inline-block;font-size:12px;font-weight:700;color:var(--k-honey-t);background:color-mix(in srgb,var(--k-honey) 12%,transparent);border:1px solid color-mix(in srgb,var(--k-honey) 38%,transparent);padding:5px 14px;border-radius:999px}
.head h1{font-size:clamp(27px,4.2vw,40px);font-weight:800;line-height:1.4;letter-spacing:-.8px;margin:18px 0 16px}
.head .meta{display:flex;align-items:center;gap:14px;font-size:13.5px;color:#7B879B;padding-bottom:26px;border-bottom:1px solid rgb(var(--k-w) / .09)}
.cover{max-width:900px;margin:30px auto;padding:0 24px}
.gc{position:relative;aspect-ratio:2/1;overflow:hidden;border-radius:20px;display:flex;flex-direction:column;justify-content:flex-end;padding:32px;background:#1A2533;border:1px solid rgb(var(--k-w) / .09)}
.gc::before{content:"";position:absolute;inset:0;z-index:1;background:var(--gc-grad,radial-gradient(ellipse 80% 74% at 28% 18%,rgba(74,130,196,.26),transparent 72%))}
.gc-pat{position:absolute;inset:0;width:100%;height:100%;z-index:0}
.gc-cat{position:relative;z-index:2;align-self:flex-start;margin-bottom:auto;font-size:12px;font-weight:700;color:var(--k-honey);background:rgba(0,0,0,.4);border:1px solid color-mix(in srgb,var(--k-honey) 38%,transparent);padding:5px 14px;border-radius:999px}
.gc-title{position:relative;z-index:2;font-size:clamp(20px,3vw,30px);font-weight:800;color:#fff;line-height:1.5;text-shadow:0 2px 18px rgba(0,0,0,.7);max-width:80%}
.gc-mark{position:absolute;top:28px;inset-inline-end:32px;z-index:2;font-size:19px;font-weight:800;color:var(--k-honey);opacity:.55}
article{max-width:720px;margin:0 auto;padding:14px 24px 60px}
article p{font-size:17.5px;line-height:2.1;color:#C7D1DF;margin-bottom:22px}
article p.lead{font-size:19px;color:#FFFFFF;line-height:2.05}
article b,article strong{color:#FFFFFF;font-weight:700}
article h2{font-size:27px;font-weight:800;color:#FFFFFF;margin:46px 0 18px;padding-top:26px;border-top:1px solid rgb(var(--k-w) / .09)}
article h3{font-size:20px;font-weight:800;color:#FFFFFF;margin:32px 0 12px}
article ul{margin:0 0 24px;margin-inline-start:22px;padding:0}
article ol{margin:0 0 24px;margin-inline-start:22px;padding:0}
article li{font-size:17px;line-height:2;color:#C7D1DF;margin-bottom:11px}
article blockquote{border-inline-start:3px solid var(--k-honey);background:color-mix(in srgb,var(--k-honey) 9%,transparent);padding:20px 24px;border-radius:0;border-start-end-radius:14px;border-end-end-radius:14px;margin:30px 0;font-size:18px;color:#FFFFFF;line-height:2}
article .note{font-size:14.5px;color:#7B879B;background:rgb(var(--k-w) / .04);border:1px solid rgb(var(--k-w) / .09);border-radius:12px;padding:16px 20px}
article table{width:100%;border-collapse:collapse;margin:28px 0;font-size:15px}
article th{background:color-mix(in srgb,var(--k-honey) 12%,transparent);color:var(--k-honey-t);font-weight:700;padding:12px 16px;text-align:start;border:1px solid rgb(var(--k-w) / .09)}
article td{padding:11px 16px;border:1px solid rgb(var(--k-w) / .09);color:#C7D1DF}
article tr:hover td{background:rgb(var(--k-w) / .03)}
.mid-cta{display:flex;align-items:center;gap:18px;flex-wrap:wrap;background:linear-gradient(100deg,color-mix(in srgb,var(--k-honey) 14%,transparent),var(--k-card) 62%);border:1px solid color-mix(in srgb,var(--k-honey) 30%,transparent);border-radius:var(--k-radius);padding:24px 26px;margin:40px 0}
.mc-ic{width:52px;height:52px;border-radius:15px;background:var(--k-honey);display:grid;place-content:center;font-size:24px;flex:0 0 auto}
.mc-b{flex:1;min-width:210px}
.mc-b b{display:block;font-size:17px;color:#FFFFFF}
.mc-b span{display:block;font-size:14.5px;color:#C7D1DF;margin-top:5px;line-height:1.8}
.art-page .endcta{background:#22303F;border-top:1px solid color-mix(in srgb,var(--k-honey) 38%,transparent);padding:54px 0;text-align:center}
.art-page .endcta h2{font-size:26px;font-weight:800;line-height:1.45}
.art-page .endcta h2 span{background:var(--k-grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.art-page .endcta p{color:#9DA9BB;margin:14px auto 26px;max-width:520px;padding:0 24px}
.art-page .endcta .row{display:flex;gap:13px;justify-content:center;flex-wrap:wrap;padding:0 24px}
.rels{max-width:1160px;margin:0 auto;padding:56px 24px 70px}
.rels h3{font-size:22px;font-weight:800;margin-bottom:22px}
.rgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.rel{--spot:var(--k-honey);background:var(--k-card);border:1px solid var(--k-card-line);border-radius:var(--k-radius);padding:22px 20px;text-decoration:none;display:block;transition:.25s}
.rel:hover{border-color:color-mix(in srgb,var(--k-honey) 38%,transparent);background:var(--k-card-hi);transform:translateY(-3px)}
.rtag{font-size:11.5px;font-weight:700;color:var(--k-honey-t)}
.rel h4{font-size:16px;font-weight:800;color:#FFFFFF;line-height:1.55;margin:10px 0 12px}
.rm{font-size:12.5px;color:#7B879B}
@media(max-width:820px){.rgrid{grid-template-columns:1fr}}
/* Light theme — warm white canvas, white panels, navy ink. The generated cover (.gc) stays dark like artwork. */
html[data-theme='light'] .art-page{background:var(--k-bg);color:var(--k-strong)}
html[data-theme='light'] .art-page .btn-ghost{color:var(--k-strong)}
html[data-theme='light'] .art-page .btn-ghost:hover,
html[data-theme='light'] .crumb a:hover{color:var(--k-honey-t)}
html[data-theme='light'] .crumb,
html[data-theme='light'] .crumb a,
html[data-theme='light'] .head .meta,
html[data-theme='light'] article .note,
html[data-theme='light'] .rm{color:var(--k-mut)}
html[data-theme='light'] article p,
html[data-theme='light'] article li,
html[data-theme='light'] article td,
html[data-theme='light'] .mc-b span,
html[data-theme='light'] .art-page .endcta p{color:var(--k-lt)}
html[data-theme='light'] article p.lead,
html[data-theme='light'] article b,
html[data-theme='light'] article strong,
html[data-theme='light'] article h2,
html[data-theme='light'] article h3,
html[data-theme='light'] article blockquote,
html[data-theme='light'] .mc-b b,
html[data-theme='light'] .rel h4{color:var(--k-strong)}
html[data-theme='light'] .mid-cta{background:linear-gradient(100deg,color-mix(in srgb,var(--k-honey) 16%,transparent),var(--k-card) 62%)}
html[data-theme='light'] .art-page .endcta{background:var(--k-surface)}
      `}</style>


      <div className="art-page">
        {/* ── شريط التقدّم ──────────────────────────────── */}
        <div className="bar" ref={barRef} id="bar" />

        <div className="page">

          {/* ── التنقّل الفتاتي ────────────────────────── */}
          <div style={{ marginBottom: 20 }} dir={dir}>
            <PageBreadcrumb crumbs={[{ label: tr('الرئيسية', 'Home'), href: '/' }, { label: tr('المدوّنة', 'Blog'), href: '/blog' }, { label: tt.category }]} theme={isLight ? 'light' : 'dark'} />
          </div>

          {/* ── رأس المقال ────────────────────────────── */}
          <div className="head">
            <span className="tag">{tt.category}</span>
            <h1>{tt.title}</h1>
            <div className="meta">
              <span>{post.publishedAt}</span>
              <span>·</span>
              <span><span className="art-num">{post.readingMinutes}</span> {tr('دقائق قراءة', 'min read')}</span>
              <span>·</span>
              <span>{tt.author}</span>
            </div>
          </div>

          {/* ── الغلاف ────────────────────────────────── */}
          <div className="cover">
            {post.cover
              ? <img src={`${import.meta.env.BASE_URL}blog-images/${post.cover}`} alt={tt.title} style={{ width: '100%', borderRadius: 20, display: 'block' }} />
              : <GeneratedCover slug={post.slug} title={tt.title} category={post.category} />
            }
          </div>

          {/* ── جسم المقال ────────────────────────────── */}
          <article dangerouslySetInnerHTML={{ __html: bodyWithCta }} />

          {/* ── الدعوة الختامية ────────────────────────── */}
          <section className="endcta">
            <h2>{tr(<>تريد أن تعرف أين يقف <span>صوتك فعلاً</span>؟</>, <>Want to know where <span>your voice really stands</span>?</>)}</h2>
            <p>{tr('تقييم صوتي مجاني يستمع إليه مدرّب من كاسيت — لا خوارزمية. تقريرك خلال 48 ساعة.', 'A free voice assessment, listened to by a Kaseet trainer — not an algorithm. Your report within 48 hours.')}</p>
            <div className="row">
              <Link href="/voiceover" className="btn btn-gold">{tr('سمّعنا صوتك — مجاناً ←', 'Test your voice — free →')}</Link>
              <Link href="/voiceover" className="btn btn-ghost">{tr('تحدّث مع ياقوت', 'Chat with Yaqout')}</Link>
            </div>
          </section>

          {/* ── اقرأ أيضاً ────────────────────────────── */}
          {related.length > 0 && (
            <section className="rels">
              <h3>{tr('اقرأ أيضاً', 'Read next')}</h3>
              <div className="rgrid">
                {related.map(rel => {
                  const rt = localizePost(rel, isEn);
                  return (
                    <Link key={rel.slug} href={`/blog/${rel.slug}`} className="rel k-spot">
                      <span className="rtag">{rt.category}</span>
                      <h4>{rt.title}</h4>
                      <span className="rm"><span className="art-num">{rel.readingMinutes}</span> {tr('دقائق', 'min')}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

        </div>
      </div>

      <SiteFooter />
    </>
  );
}
