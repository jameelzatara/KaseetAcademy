// ── Refund Policy — بيركلي للصوتيات المسموعة (كاسيت أكاديمي) ─
// مسوّدة مهنية — تحتاج مراجعة محامٍ أردني مرخَّص قبل النشر
// The page is always cream/navy (both themes), so colours stay literal here.
import SiteFooter from '@/components/SiteFooter';
import Navbar from '@/components/Navbar';
import PageBreadcrumb from '@/components/PageBreadcrumb';
import { useLang } from '@/i18n/LanguageContext';
import { usePageMeta } from '@/hooks/usePageMeta';
import { CONTACT } from '@/data/contact';

const LINK = '#8A6200';   // dark gold — readable on cream
const OK   = '#15803D';   // green — readable on cream
const WARN = '#B45309';   // amber — readable on cream

const S = {
  page:  { minHeight: '100dvh', background: '#FDFBF7' },
  wrap:  { maxWidth: 820, margin: '0 auto', padding: '140px 24px 80px' },
  badge: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 14px', borderRadius: 999, background: 'rgba(123,45,96,0.08)', border: '1px solid rgba(123,45,96,0.22)', color: '#7B2D60', fontSize: 13, fontWeight: 700, marginBottom: 18 },
  h1:    { fontFamily: 'var(--font-ar)', fontWeight: 900, fontSize: 'clamp(26px,4vw,40px)', color: '#1A2533', margin: '0 0 8px', lineHeight: 1.25 },
  date:  { fontFamily: 'Poppins, sans-serif', fontSize: 12.5, color: 'rgba(26,37,51,0.44)', margin: '0 0 48px', display: 'block' },
  h2:    { fontFamily: 'var(--font-ar)', fontWeight: 800, fontSize: 'clamp(17px,2.2vw,22px)', color: '#7B2D60', margin: '0 0 16px' },
  p:     { fontFamily: 'var(--font-ar)', fontWeight: 400, fontSize: 15.5, color: 'rgba(26,37,51,0.75)', lineHeight: 1.95, margin: '0 0 14px', textAlign: 'start' as const },
  ul:    { paddingInlineStart: 20, margin: '0 0 14px', listStyleType: 'disc' as const },
  li:    { fontFamily: 'var(--font-ar)', fontSize: 15.5, color: 'rgba(26,37,51,0.72)', lineHeight: 1.9, marginBottom: 6 },
  info:  { background: 'rgba(255,193,7,0.05)', border: '1px solid rgba(255,193,7,0.20)', borderRadius: 14, padding: '20px 22px', marginBottom: 14 },
  table: { width: '100%', borderCollapse: 'collapse' as const, marginBottom: 20 },
  th:    { fontFamily: 'var(--font-ar)', fontWeight: 700, fontSize: 13.5, color: '#7B2D60', padding: '10px 14px', textAlign: 'start' as const, borderBottom: '1px solid rgba(123,45,96,0.18)', background: 'rgba(123,45,96,0.06)' },
  td:    { fontFamily: 'var(--font-ar)', fontSize: 13.5, color: 'rgba(26,37,51,0.72)', padding: '10px 14px', borderBottom: '1px solid rgba(26,37,51,0.07)', lineHeight: 1.7, textAlign: 'start' as const },
};

// email / WhatsApp come from the single source in data/contact.ts

export default function RefundPolicyPage() {
  const { tr, isEn, dir } = useLang();
  const rule = { height: 1, background: `linear-gradient(to ${isEn ? 'right' : 'left'}, rgba(123,45,96,0.18), transparent)`, margin: '40px 0' };
  const brand = tr('كاسيت أكاديمي', 'Kaseet Academy');
  const mail = <a href={`mailto:${CONTACT.email}`} style={{ color: LINK }}>{CONTACT.email}</a>;

  usePageMeta({
    title:       { ar: 'سياسة الاسترداد والإلغاء', en: 'Refund & cancellation policy' },
    description: {
      ar: 'استرداد كامل قبل بدء الدورة، ولا استرداد نقدي بعد بدئها — سياسة الاسترداد في كاسيت أكاديمي.',
      en: 'Full refund before your course starts, no cash refund after it begins — the Kaseet Academy refund policy.',
    },
  });

  return (
    <div style={S.page} dir={dir}>
      <Navbar />
      <main id="main" style={S.wrap}>

        <PageBreadcrumb crumbs={[{ label: tr('الرئيسية', 'Home'), href: '/' }, { label: tr('سياسة الاسترداد', 'Refund policy') }]} theme="light" />
        <div style={{ marginBottom: 28 }} />
        <div style={S.badge}>{tr('سياسة الاسترداد', 'Refund policy')}</div>
        <h1 style={S.h1}>{tr('سياسة الاسترداد والإلغاء', 'Refund & cancellation policy')}</h1>
        <span style={S.date} dir={dir}>{tr('آخر تحديث: 9 كانون الأول 2026 — إصدار 3.0', 'Last updated: 9 December 2026 — Version 3.0')}</span>

        {/* ── 1 ── */}
        <h2 style={S.h2}>{tr('1. نظرة عامة والمبادئ الأساسية', '1. Overview and core principles')}</h2>
        <p style={S.p}>
          {tr(
            <>تؤمن <strong style={{ color: '#1A2533' }}>{brand}</strong> بأن رضاك أولوية. هذه السياسة توضّح حقوقك بشكل شفاف، وتُحدّد الإجراءات المتبعة عند طلب الاسترداد أو الإلغاء.</>,
            <><strong style={{ color: '#1A2533' }}>{brand}</strong> believes your satisfaction comes first. This policy sets out your rights transparently and describes the procedure followed when you request a refund or cancellation.</>,
          )}
        </p>
        <p style={S.p}>
          {tr(
            'الخلاصة: يمكنك استرداد ما دفعته كاملاً — بما فيه العربون — إذا طلبت الإلغاء قبل بدء الدورة. بعد بدء الدورة لا يوجد استرداد نقدي. تنطبق هذه السياسة على جميع الدورات والماستركلاسات، حضورياً وأونلاين.',
            'In short: you can get back everything you paid — including the deposit — if you request cancellation before the course starts. Once the course has started, there is no cash refund. This policy applies to all courses and Masterclasses, in-person and live online.',
          )}
        </p>
        <div style={rule} />

        {/* ── 2 ── */}
        <h2 style={S.h2}>{tr('2. جدول الاسترداد التفصيلي', '2. Detailed refund schedule')}</h2>
        <table style={S.table}>
          <thead>
            <tr>
              <th style={S.th}>{tr('توقيت طلب الإلغاء', 'When you cancel')}</th>
              <th style={S.th}>{tr('نسبة الاسترداد', 'Refund rate')}</th>
              <th style={S.th}>{tr('المبلغ المُسترَد', 'Amount refunded')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={S.td}>{tr('قبل بدء الدورة (في أي وقت)', 'Before the course starts (at any time)')}</td>
              <td style={{ ...S.td, color: OK, fontWeight: 700 }}>100%</td>
              <td style={S.td}>{tr('المبلغ المدفوع كاملاً، بما فيه العربون', 'The full amount paid, including the deposit')}</td>
            </tr>
            <tr>
              <td style={S.td}>{tr('بعد بدء الدورة', 'After the course has started')}</td>
              <td style={{ ...S.td, color: WARN, fontWeight: 700 }}>{tr('لا يوجد', 'None')}</td>
              <td style={S.td}>{tr('لا استرداد نقدي بعد بدء الدورة', 'No cash refund once the course has started')}</td>
            </tr>
            <tr>
              <td style={S.td}>{tr('إلغاء الدورة من طرف الأكاديمية', 'Course cancelled by the Academy')}</td>
              <td style={{ ...S.td, color: OK, fontWeight: 700 }}>100%</td>
              <td style={S.td}>{tr('المبلغ كاملاً خلال 7 أيام عمل', 'The full amount within 7 working days')}</td>
            </tr>
          </tbody>
        </table>
        <div style={rule} />

        {/* ── 3 ── */}
        <h2 style={S.h2}>{tr('3. حالات الاسترداد الاستثنائي', '3. Exceptional refunds')}</h2>
        <p style={S.p}>{tr('قد يُمنح استرداد جزئي أو كامل خارج الجدول أعلاه في الحالات التالية (مع تقديم وثائق داعمة):', 'A partial or full refund outside the schedule above may be granted in the following cases (with supporting documents):')}</p>
        <ul style={S.ul}>
          <li style={S.li}>{tr('حالة طبية طارئة موثّقة بشهادة طبية رسمية.', 'A medical emergency documented by an official medical certificate.')}</li>
          <li style={S.li}>{tr('وفاة أحد أفراد الأسرة المباشرين.', 'The death of an immediate family member.')}</li>
          <li style={S.li}>{tr('نزاع مسلح أو قوة قاهرة تمنع الحضور.', 'Armed conflict or force majeure that prevents attendance.')}</li>
          <li style={S.li}>{tr('رفض تأشيرة الدخول لمتدرب قادم من خارج الأردن (للدورات الحضورية فقط).', 'Visa refusal for a trainee travelling from outside Jordan (in-person courses only).')}</li>
        </ul>
        <p style={S.p}>{tr('تُدرَس هذه الطلبات حالة بحالة خلال 5 أيام عمل من استلام الوثائق.', 'These requests are reviewed case by case within 5 working days of receiving the documents.')}</p>
        <div style={rule} />

        {/* ── 4 ── */}
        <h2 style={S.h2}>{tr('4. تأجيل الانضمام إلى دفعة لاحقة', '4. Deferring to a later cohort')}</h2>
        <p style={S.p}>
          {tr(
            'يحق للمتدرب طلب تأجيل انضمامه إلى الدفعة التالية من نفس الدورة مرة واحدة بدون رسوم إضافية، شريطة تقديم الطلب قبل بدء الدورة بـ 48 ساعة على الأقل. التأجيل الثاني يخضع لرسوم إدارية قدرها 15 د.أ.',
            'A trainee may defer to the next cohort of the same course once, free of charge, provided the request is made at least 48 hours before the course starts. A second deferral is subject to an administrative fee of 15 JOD.',
          )}
        </p>
        <div style={rule} />

        {/* ── 5 ── */}
        <h2 style={S.h2}>{tr('5. طريقة الاسترداد ومدته', '5. Refund method and timing')}</h2>
        <ul style={S.ul}>
          <li style={S.li}>{tr('يُعاد المبلغ بنفس طريقة الدفع الأصلية قدر الإمكان.', 'Refunds are made to the original payment method wherever possible.')}</li>
          <li style={S.li}>{tr('التحويل البنكي: 3–5 أيام عمل.', 'Bank transfer: 3–5 working days.')}</li>
          <li style={S.li}>{tr('كروت الائتمان: 5–10 أيام عمل حسب الجهة المُصدِرة.', 'Credit cards: 5–10 working days, depending on the issuer.')}</li>
          <li style={S.li}>{tr('المحافظ الإلكترونية: 1–3 أيام عمل.', 'E-wallets: 1–3 working days.')}</li>
        </ul>
        <div style={rule} />

        {/* ── 6 ── */}
        <h2 style={S.h2}>{tr('6. الحالات غير المشمولة بالاسترداد', '6. What is not refundable')}</h2>
        <ul style={S.ul}>
          <li style={S.li}>{tr('المواد التدريبية الرقمية التي تم تنزيلها أو الاطلاع عليها.', 'Digital training materials that have been downloaded or viewed.')}</li>
          <li style={S.li}>{tr('جلسات التسجيل الصوتي في الاستوديو التي تمّت فعلاً.', 'Studio recording sessions that have already taken place.')}</li>
          <li style={S.li}>{tr('حالات الفصل بسبب انتهاك قواعد السلوك.', 'Dismissal for breaching the code of conduct.')}</li>
        </ul>
        <div style={rule} />

        {/* ── 7 ── */}
        <h2 style={S.h2}>{tr('7. إجراءات تقديم طلب الاسترداد', '7. How to request a refund')}</h2>
        <ol style={{ ...S.ul, listStyleType: 'decimal' }}>
          <li style={S.li}>
            {tr(
              <>أرسل بريداً إلكترونياً إلى {mail} أو رسالة واتساب على <span dir="ltr">{CONTACT.wa}</span>.</>,
              <>Email {mail} or send a WhatsApp message to <span dir="ltr">{CONTACT.wa}</span>.</>,
            )}
          </li>
          <li style={S.li}>{tr('اذكر: الاسم الكامل، اسم الدورة، تاريخ الدفع، سبب الإلغاء، والمبلغ المدفوع.', 'Include: your full name, the course name, the payment date, the reason for cancelling, and the amount paid.')}</li>
          <li style={S.li}>{tr('أرفق رقم الطلب أو إيصال الدفع.', 'Attach your order number or payment receipt.')}</li>
          <li style={S.li}>{tr('ستتلقى تأكيداً باستلام الطلب خلال 24 ساعة، وقراراً نهائياً خلال 3 أيام عمل.', 'You will receive confirmation that we have your request within 24 hours, and a final decision within 3 working days.')}</li>
        </ol>
        <div style={rule} />

        {/* ── 8 ── */}
        <h2 style={S.h2}>{tr('8. التواصل والنزاعات', '8. Contact and disputes')}</h2>
        <div style={S.info}>
          <p style={{ ...S.p, margin: 0 }}>
            {tr('للاستفسار أو الطعن في قرار الاسترداد:', 'For questions, or to appeal a refund decision:')}<br/>
            {tr('البريد:', 'Email:')} {mail}<br/>
            {tr('واتساب:', 'WhatsApp:')} <span dir="ltr">{CONTACT.wa}</span><br/><br/>
            {tr(
              'في حال عدم التوصل إلى حل وديّ، يحق لك اللجوء إلى الجهات التحكيمية المختصة أو القضاء الأردني.',
              'If an amicable solution cannot be reached, you may refer the matter to the competent arbitration bodies or the Jordanian courts.',
            )}
          </p>
        </div>

      </main>
      <SiteFooter />
    </div>
  );
}
