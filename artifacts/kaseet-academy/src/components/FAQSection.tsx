// ── Kaseet FAQ Section — 8 questions + FAQPage schema ────────
import { useState } from 'react';
import SectionHeader, { Gold } from './SectionHeader';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';

interface FAQItem { q: string; a: string; defaultOpen?: boolean; }

const FAQS: FAQItem[] = [
  {
    q: 'صوتي عادي — هل ينفع أتدرب؟',
    a: 'بالتأكيد. ما تسمّيه "صوتاً عادياً" هو في الغالب طاقة لم تُصقَل بعد. كل الأصوات الاحترافية التي تسمعها في الإعلام والإعلانات مرّت بتدريب ممنهج. ما نقيسه في الجلسة الأولى هو قابليتك للتطور، لا المستوى الحالي، والغالبية العظمى من المتدربين يُفاجَؤون بما يكتشفونه في أنفسهم خلال أسابيع.',
    defaultOpen: true,
  },
  {
    q: 'ما الفرق بين الحضوري في عمّان والمباشر عن بُعد؟',
    a: 'الدورات الحضورية تُعقد في استوديو كاسيت بعمّان وتتيح تدريباً ميدانياً على معدات تسجيل احترافية، أمام الميكروفون فعلياً. أما المباشر عن بُعد فيُبثّ تفاعلياً بجدول أسبوعي ثابت ويتيح لك الانضمام من أي مكان في العالم مع تفاعل حي مع المدرب ومجموعة دراسية متقاربة. كلا الشكلين يمنحان شهادة رسمية.',
  },
  {
    q: 'أنا مبتدئ تماماً — من أين أبدأ؟',
    a: 'البداية الأنسب هي دورة "أساسيات التعليق والأداء الصوتي". إذا كنت محتاراً، تحدّث مع المستشارة التعليمية (ياقوت) للحصول على توجيه مجاني.',
  },
  {
    q: 'كم تستغرق الدورة؟ وما مواعيدها؟',
    a: 'الدورات الأساسية 12–16 ساعة، والماستركلاسات 40–44 ساعة. التفاصيل المحددة موجودة في صفحة كل برنامج.',
  },
  {
    q: 'كيف أسجّل؟ وكيف يتم الدفع؟',
    a: 'عبر صفحة الدورة أو واتساب. تتوفر وسائل دفع متنوعة (تحويل بنكي، دفع إلكتروني، فيزا، ماستركارد).',
  },
  {
    q: 'هل الشهادة معتمدة ومن أي جهة؟',
    a: 'نعم. يحصل كل خريج على شهادة إتمام رسمية موقّعة من أكاديمية كاسيت ومعتمدة من تطبيق وجيز، شريكنا الأكاديمي. الشهادة قابلة للمشاركة على LinkedIn وتُثبت اجتيازك للبرنامج الاحترافي بمعايير الصناعة.',
  },
  {
    q: 'ماذا لو فاتتني جلسة؟',
    a: 'عن بُعد: الجلسات مباشرة، وإذا فاتتك جلسة تجد تسجيلها على المنصة.\nالحضوري: فريق كاسيت يوضح خيارات التعويض المتاحة.',
  },
  {
    q: 'هل أستطيع الدراسة من خارج الأردن؟',
    a: 'نعم، البرامج المباشرة عن بُعد متاحة عالمياً من أي مكان.',
  },
];

const FAQS_EN: FAQItem[] = [
  {
    q: 'My voice is just ordinary. Can I still train?',
    a: 'Absolutely. What you call an "ordinary voice" is usually potential that hasn’t been polished yet. Every professional voice you hear in media and advertising went through structured training. In the first session we measure your capacity to grow, not your current level, and most trainees are surprised by what they discover in themselves within weeks.',
    defaultOpen: true,
  },
  {
    q: 'What’s the difference between in-person and live remote?',
    a: 'In-person courses take place at Kaseet Studio in Amman, with hands-on training on professional recording equipment, at a real microphone. Live remote courses are streamed interactively on a fixed weekly schedule, so you can join from anywhere in the world with live interaction with your trainer and a small study group. Both formats lead to an official certificate.',
  },
  {
    q: 'I’m a complete beginner. Where do I start?',
    a: 'The best place to start is the "Voice-over & Voice Performance Fundamentals" course. If you’re unsure, talk to our education advisor (Yaqoot) for free guidance.',
  },
  {
    q: 'How long is a course, and when does it run?',
    a: 'Core courses run for 12–16 hours, and Masterclasses for 40–44 hours. Exact details are on each programme’s page.',
  },
  {
    q: 'How do I enrol, and how do I pay?',
    a: 'Through the course page or on WhatsApp. Several payment methods are available (bank transfer, online payment, Visa, Mastercard).',
  },
  {
    q: 'Is the certificate accredited, and by whom?',
    a: 'Yes. Every graduate receives an official certificate of completion signed by Kaseet Academy and accredited by Wajeez, our academic partner. You can share it on LinkedIn, and it shows you have completed a professional programme to industry standards.',
  },
  {
    q: 'What if I miss a session?',
    a: 'Live remote: sessions are live, and if you miss one, its recording is on the platform.\nIn person: the Kaseet team will explain the make-up options available.',
  },
  {
    q: 'Can I study from outside Jordan?',
    a: 'Yes. Our live remote programmes are open to everyone, wherever you are.',
  },
];

function AccordionItem({ item, defaultOpen = false }: { item: FAQItem; defaultOpen?: boolean }) {
  const [open, setOpen]   = useState(defaultOpen);
  const [hov,  setHov]    = useState(false);
  const { isLight } = useTheme();
  const { isEn } = useLang();

  return (
    <div style={{
      borderRadius: 18,
      position: 'relative',
      backgroundColor: open || hov ? 'var(--k-card-hi)' : 'var(--k-card)',
      // when open: a honey bar on the reading side and a soft tint fading from it
      backgroundImage: open ? `linear-gradient(var(--k-honey), var(--k-honey)), linear-gradient(to ${isEn ? 'right' : 'left'}, color-mix(in srgb, var(--k-honey) 9%, transparent), transparent 40%)` : 'none',
      backgroundSize: '3px 100%, 100% 100%',
      backgroundRepeat: 'no-repeat',
      backgroundPosition: `${isEn ? 'left' : 'right'} top, 0 0`,
      backdropFilter:       'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      border:    open ? '1px solid color-mix(in srgb, var(--k-honey) 30%, transparent)' : '1px solid var(--k-card-line)',
      overflow:  'hidden',
      boxShadow: isLight ? '0 10px 30px rgb(var(--k-shadow) / 0.07)' : '0 10px 30px rgba(0,0,0,0.22)',
      transition: 'background 220ms, border 220ms, box-shadow 220ms',
    }}>
      {/* Trigger row */}
      <button
        onClick={() => setOpen(v => !v)}
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        style={{
          width:          '100%',
          minHeight:      64,
          display:        'flex',
          alignItems:     'center',
          paddingInline:  24,
          paddingBlock:   14,
          background:     'none',
          border:         'none',
          cursor:         'pointer',
          gap:            14,
        }}
      >
        {/* Toggle icon */}
        <span style={{
          flexShrink: 0,
          width: 28, height: 28,
          borderRadius: '50%',
          background: open ? 'var(--k-honey)' : 'rgb(var(--k-w) / 0.07)',
          border: `1px solid ${open ? 'var(--k-honey)' : 'rgb(var(--k-w) / 0.10)'}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: open ? '#1A2231' : 'rgb(var(--k-fg) / 0.52)',
          fontSize: 18, fontWeight: 500, lineHeight: 1,
          transition: 'all 220ms ease',
          transform: open ? 'rotate(45deg)' : 'rotate(0)',
        }}>+</span>

        {/* Question text */}
        <span style={{
          fontFamily: 'var(--font-ar)', fontWeight: 700,
          fontSize: 'clamp(14px,1.4vw,16px)',
          color: open ? 'var(--k-gold-text)' : 'rgb(var(--k-fg) / 0.88)',
          lineHeight: 1.4,
          flex: 1,
          textAlign: 'start',
          transition: 'color 220ms',
        }}>
          {item.q}
        </span>
      </button>

      {/* Expand panel */}
      <div style={{
        maxHeight:  open ? 600 : 0,
        overflow:   'hidden',
        transition: 'max-height 240ms cubic-bezier(0.4,0,0.2,1)',
      }}>
        <div style={{ padding: '0 24px 24px' }}>
          <div style={{
            height: 1,
            // fades away from the reading start
            background: `linear-gradient(to ${isEn ? 'right' : 'left'}, color-mix(in srgb, var(--k-honey) 40%, transparent), transparent)`,
            marginBottom: 18,
          }} />
          <p style={{
            fontFamily: 'var(--font-ar)', fontWeight: 400,
            fontSize: 16,
            color: isLight ? 'rgb(var(--k-fg) / 0.74)' : 'rgba(226,232,240,0.72)',
            lineHeight: 1.9, margin: 0,
            textAlign: 'start',
          }}>
            {item.a}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ── FAQPage JSON-LD schema ── */
function faqLd(items: FAQItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(f => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

export default function FAQSection() {
  const { tr, isEn } = useLang();
  const faqs = isEn ? FAQS_EN : FAQS;
  return (
    <section id="faq" className="sec sec--faq section-block relative overflow-hidden">
      {/* FAQPage structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd(faqs)) }}
      />

      {/* Subtle top glow */}
      <div className="absolute pointer-events-none" style={{
        top: -60, left: '50%', transform: 'translateX(-50%)',
        width: '70%', height: 200,
        background: 'radial-gradient(ellipse at top, color-mix(in srgb, var(--k-honey) 8%, transparent) 0%, transparent 70%)',
      }} />

      <div className="relative z-10 mx-auto px-4" style={{ maxWidth: 820 }}>

        <SectionHeader
          badge={tr('الأسئلة الشائعة', 'FAQ')}
          heading={tr(<>قبل أن <Gold>تسجّل</Gold></>, <>Before you <Gold>enrol</Gold></>)}
          description={tr('إجابات مختصرة على أكثر ما يسألنا عنه الطلاب.', 'Short answers to the questions students ask us most.')}
          style={{ marginBottom: 48 }}
        />

        {/* Accordion */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {faqs.map((item, i) => (
            <AccordionItem key={i} item={item} defaultOpen={!!item.defaultOpen} />
          ))}
        </div>
      </div>
    </section>
  );
}
