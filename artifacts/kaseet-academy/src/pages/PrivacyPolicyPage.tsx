// ── Privacy Policy — بيركلي للصوتيات المسموعة (كاسيت أكاديمي) ─
// مسوّدة مهنية — تحتاج مراجعة محامٍ أردني مرخَّص قبل النشر
// The page is always cream/navy (both themes), so colours stay literal here.
import SiteFooter from '@/components/SiteFooter';
import Navbar from '@/components/Navbar';
import PageBreadcrumb from '@/components/PageBreadcrumb';
import { useLang } from '@/i18n/LanguageContext';
import { usePageMeta } from '@/hooks/usePageMeta';
import { contactFor } from '@/data/contact';

const LINK = '#8A6200';   // dark gold — readable on cream

const S = {
  page:    { minHeight: '100dvh', background: '#FDFBF7' },
  wrap:    { maxWidth: 820, margin: '0 auto', padding: '140px 24px 80px' },
  badge:   { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 14px', borderRadius: 999, background: 'rgba(123,45,96,0.08)', border: '1px solid rgba(123,45,96,0.22)', color: '#7B2D60', fontSize: 13, fontWeight: 700, marginBottom: 18 },
  h1:      { fontFamily: 'var(--font-ar)', fontWeight: 900, fontSize: 'clamp(26px,4vw,40px)', color: '#1A2533', margin: '0 0 8px', lineHeight: 1.25 },
  date:    { fontFamily: 'Poppins, sans-serif', fontSize: 12.5, color: 'rgba(26,37,51,0.44)', margin: '0 0 48px', display: 'block' },
  h2:      { fontFamily: 'var(--font-ar)', fontWeight: 800, fontSize: 'clamp(17px,2.2vw,22px)', color: '#7B2D60', margin: '0 0 16px' },
  p:       { fontFamily: 'var(--font-ar)', fontWeight: 400, fontSize: 15.5, color: 'rgba(26,37,51,0.75)', lineHeight: 1.95, margin: '0 0 14px', textAlign: 'start' as const },
  ul:      { paddingInlineStart: 20, margin: '0 0 14px', listStyleType: 'disc' as const },
  li:      { fontFamily: 'var(--font-ar)', fontSize: 15.5, color: 'rgba(26,37,51,0.72)', lineHeight: 1.9, marginBottom: 6 },
  info:    { background: 'rgba(255,193,7,0.05)', border: '1px solid rgba(255,193,7,0.20)', borderRadius: 14, padding: '20px 22px', marginBottom: 14 },
  table:   { width: '100%', borderCollapse: 'collapse' as const, marginBottom: 20 },
  th:      { fontFamily: 'var(--font-ar)', fontWeight: 700, fontSize: 13.5, color: '#7B2D60', padding: '10px 14px', textAlign: 'start' as const, borderBottom: '1px solid rgba(123,45,96,0.18)', background: 'rgba(123,45,96,0.06)' },
  td:      { fontFamily: 'var(--font-ar)', fontSize: 13.5, color: 'rgba(26,37,51,0.72)', padding: '10px 14px', borderBottom: '1px solid rgba(26,37,51,0.07)', lineHeight: 1.7, textAlign: 'start' as const },
};

// Contact details come from the single source in data/contact.ts

export default function PrivacyPolicyPage() {
  const { tr, isEn, lang, dir } = useLang();
  const CONTACT = contactFor(lang);
  const rule = { height: 1, background: `linear-gradient(to ${isEn ? 'right' : 'left'}, rgba(123,45,96,0.18), transparent)`, margin: '40px 0' };
  const mail = <a href={`mailto:${CONTACT.email}`} style={{ color: LINK }}>{CONTACT.email}</a>;
  const name = CONTACT.name;
  const brand = tr('كاسيت أكاديمي · استوديو كاسيت', 'Kaseet Academy · Kaseet Studio');

  usePageMeta({
    title:       { ar: 'سياسة الخصوصية وحماية البيانات', en: 'Privacy & data protection policy' },
    description: {
      ar: 'كيف تجمع كاسيت أكاديمي بياناتك الشخصية وتستخدمها وتحميها، وما هي حقوقك.',
      en: 'How Kaseet Academy collects, uses and protects your personal data, and what your rights are.',
    },
  });

  return (
    <div style={S.page} dir={dir}>
      <Navbar />
      <main id="main" style={S.wrap}>

        <PageBreadcrumb crumbs={[{ label: tr('الرئيسية', 'Home'), href: '/' }, { label: tr('سياسة الخصوصية', 'Privacy policy') }]} theme="light" />
        <div style={{ marginBottom: 28 }} />
        <div style={S.badge}>{tr('سياسة الخصوصية', 'Privacy policy')}</div>
        <h1 style={S.h1}>{tr('سياسة الخصوصية وحماية البيانات', 'Privacy & data protection policy')}</h1>
        <span style={S.date} dir={dir}>{tr('آخر تحديث: كانون الأول 2026 — إصدار 1.0', 'Last updated: December 2026 — Version 1.0')}</span>

        {/* ── 1 ── */}
        <h2 style={S.h2}>{tr('1. مقدمة وتعريفات', '1. Introduction and definitions')}</h2>
        <p style={S.p}>
          {tr(
            <>تُصدر هذه السياسة عن شركة <strong style={{ color: '#1A2533' }}>{name}</strong>، المسجّلة في المملكة الأردنية الهاشمية
          برقم ضريبي {CONTACT.tax}، وتمارس نشاطها التجاري تحت العلامة التجارية <strong style={{ color: '#1A2533' }}>{brand}</strong>.</>,
            <>This policy is issued by <strong style={{ color: '#1A2533' }}>{name}</strong>, a company registered in the Hashemite Kingdom of Jordan
          under tax number {CONTACT.tax}, trading under the brand <strong style={{ color: '#1A2533' }}>{brand}</strong>.</>,
          )}
        </p>
        <p style={S.p}>
          {tr(
            'نلتزم بحماية بياناتك الشخصية وفق نظام حماية البيانات الأردني المعمول به. بتصفّح موقعنا أو التسجيل في أي من برامجنا التدريبية، فإنك توافق على الشروط الواردة في هذه السياسة.',
            'We are committed to protecting your personal data in accordance with the Jordanian data protection law in force. By browsing our website or enrolling in any of our training programmes, you agree to the terms set out in this policy.',
          )}
        </p>
        <div style={S.info}>
          <strong style={{ color: LINK, display: 'block', marginBottom: 8, fontFamily: 'var(--font-ar)', fontSize: 14 }}>{tr('تعريفات أساسية', 'Key definitions')}</strong>
          <ul style={S.ul}>
            <li style={S.li}>{tr(<><strong>"البيانات الشخصية"</strong>: أي معلومات تُعرَّف بها أو يمكن من خلالها تعريفك كشخص طبيعي.</>, <><strong>"Personal data"</strong>: any information that identifies you, or can be used to identify you, as a natural person.</>)}</li>
            <li style={S.li}>{tr(<><strong>"المعالجة"</strong>: أي عملية تُجرى على البيانات الشخصية بما فيها الجمع والتخزين والاستخدام.</>, <><strong>"Processing"</strong>: any operation performed on personal data, including collection, storage and use.</>)}</li>
            <li style={S.li}>{tr(<><strong>"المتدرب"</strong>: كل شخص سجّل في برنامج تدريبي أو استفسر عنه.</>, <><strong>"Trainee"</strong>: anyone who has enrolled in, or enquired about, a training programme.</>)}</li>
            <li style={S.li}>{tr(<><strong>"المنصة"</strong>: الموقع الإلكتروني kaseet.com وأنظمة إدارة التعلم المرتبطة به.</>, <><strong>"Platform"</strong>: the kaseet.com website and its associated learning management systems.</>)}</li>
          </ul>
        </div>
        <div style={rule} />

        {/* ── 2 ── */}
        <h2 style={S.h2}>{tr('2. البيانات التي نجمعها', '2. Data we collect')}</h2>
        <table style={S.table}>
          <thead>
            <tr>
              <th style={S.th}>{tr('نوع البيانات', 'Type of data')}</th>
              <th style={S.th}>{tr('أمثلة', 'Examples')}</th>
              <th style={S.th}>{tr('مصدر الجمع', 'Source')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={S.td}>{tr('بيانات هوية', 'Identity data')}</td>
              <td style={S.td}>{tr('الاسم الكامل، الجنس، الجنسية', 'Full name, gender, nationality')}</td>
              <td style={S.td}>{tr('نماذج التسجيل', 'Registration forms')}</td>
            </tr>
            <tr>
              <td style={S.td}>{tr('بيانات تواصل', 'Contact data')}</td>
              <td style={S.td}>{tr('البريد الإلكتروني، رقم الهاتف، واتساب', 'Email address, phone number, WhatsApp')}</td>
              <td style={S.td}>{tr('نماذج التسجيل والاستفسار', 'Registration and enquiry forms')}</td>
            </tr>
            <tr>
              <td style={S.td}>{tr('بيانات مالية', 'Financial data')}</td>
              <td style={S.td}>{tr('إيصالات الدفع، آخر 4 أرقام البطاقة', 'Payment receipts, last 4 digits of the card')}</td>
              <td style={S.td}>{tr('بوابات الدفع المعتمدة', 'Approved payment gateways')}</td>
            </tr>
            <tr>
              <td style={S.td}>{tr('بيانات صوتية ومرئية', 'Audio and video data')}</td>
              <td style={S.td}>{tr('تسجيلات التدريب، الملفات الصوتية', 'Training recordings, audio files')}</td>
              <td style={S.td}>{tr('الجلسات التدريبية (بموافقتك)', 'Training sessions (with your consent)')}</td>
            </tr>
            <tr>
              <td style={S.td}>{tr('بيانات تقنية', 'Technical data')}</td>
              <td style={S.td}>{tr('عنوان IP، نوع المتصفح، الصفحات المزارة', 'IP address, browser type, pages visited')}</td>
              <td style={S.td}>{tr('تلقائياً عبر الموقع', 'Automatically, through the website')}</td>
            </tr>
            <tr>
              <td style={S.td}>{tr('بيانات تواصل مع الدعم', 'Support communications')}</td>
              <td style={S.td}>{tr('رسائل واتساب، البريد الإلكتروني، ملاحظات الاستشارة', 'WhatsApp messages, emails, consultation notes')}</td>
              <td style={S.td}>{tr('التواصل المباشر', 'Direct contact')}</td>
            </tr>
          </tbody>
        </table>
        <div style={rule} />

        {/* ── 3 ── */}
        <h2 style={S.h2}>{tr('3. أسباب الجمع والأسس القانونية', '3. Why we collect data and our legal bases')}</h2>
        <ul style={S.ul}>
          <li style={S.li}>{tr(<><strong>تنفيذ العقد:</strong> معالجة التسجيل، تنظيم الجلسات، منح الشهادات.</>, <><strong>Performance of a contract:</strong> processing enrolments, organising sessions, issuing certificates.</>)}</li>
          <li style={S.li}>{tr(<><strong>المصلحة المشروعة:</strong> تحسين خدماتنا وتطوير مناهجنا التدريبية.</>, <><strong>Legitimate interest:</strong> improving our services and developing our training curricula.</>)}</li>
          <li style={S.li}>{tr(<><strong>الالتزام القانوني:</strong> الامتثال للمتطلبات الضريبية والمحاسبية الأردنية.</>, <><strong>Legal obligation:</strong> complying with Jordanian tax and accounting requirements.</>)}</li>
          <li style={S.li}>{tr(<><strong>الموافقة الصريحة:</strong> إرسال النشرات التسويقية والعروض الترويجية (يمكنك سحب موافقتك في أي وقت).</>, <><strong>Explicit consent:</strong> sending marketing newsletters and promotional offers (you can withdraw your consent at any time).</>)}</li>
        </ul>
        <div style={rule} />

        {/* ── 4 ── */}
        <h2 style={S.h2}>{tr('4. مشاركة البيانات مع أطراف ثالثة', '4. Sharing data with third parties')}</h2>
        <p style={S.p}>{tr('لا نبيع بياناتك الشخصية ولا نُتاجر بها. نشاركها فقط في الحالات التالية:', 'We do not sell or trade your personal data. We share it only in the following cases:')}</p>
        <ul style={S.ul}>
          <li style={S.li}>{tr('مزوّدو بوابات الدفع الإلكتروني — لإتمام المعاملات المالية فحسب.', 'Online payment gateway providers — solely to complete financial transactions.')}</li>
          <li style={S.li}>{tr('منصات البث المباشر — لتمكينك من حضور الجلسات عبر الإنترنت.', 'Live-streaming platforms — so you can attend sessions online.')}</li>
          <li style={S.li}>{tr('تطبيق وجيز — لإصدار الشهادات المعتمدة (الاسم الكامل وعنوان البريد الإلكتروني فقط).', 'The Wajeez app — to issue accredited certificates (full name and email address only).')}</li>
          <li style={S.li}>{tr('الجهات الحكومية والقضائية — عند الطلب القانوني الملزم.', 'Government and judicial authorities — when legally required.')}</li>
          <li style={S.li}>{tr('مقدّمو الاستضافة السحابية — بموجب اتفاقيات معالجة بيانات صارمة.', 'Cloud hosting providers — under strict data processing agreements.')}</li>
        </ul>
        <div style={rule} />

        {/* ── 5 ── */}
        <h2 style={S.h2}>{tr('5. الاحتفاظ بالبيانات ومدتها', '5. Data retention periods')}</h2>
        <table style={S.table}>
          <thead>
            <tr>
              <th style={S.th}>{tr('نوع البيانات', 'Type of data')}</th>
              <th style={S.th}>{tr('مدة الاحتفاظ', 'Retention period')}</th>
            </tr>
          </thead>
          <tbody>
            <tr><td style={S.td}>{tr('بيانات المتدربين النشطين', 'Active trainee data')}</td><td style={S.td}>{tr('طوال فترة الاشتراك + سنة', 'For the duration of enrolment + 1 year')}</td></tr>
            <tr><td style={S.td}>{tr('السجلات المالية والإيصالات', 'Financial records and receipts')}</td><td style={S.td}>{tr('7 سنوات (الحد الأدنى وفق النظام الأردني)', '7 years (the minimum under Jordanian law)')}</td></tr>
            <tr><td style={S.td}>{tr('الملفات الصوتية التدريبية', 'Training audio files')}</td><td style={S.td}>{tr('حتى انتهاء الدورة + 30 يوماً إلا بموافقتك', 'Until the course ends + 30 days, unless you consent otherwise')}</td></tr>
            <tr><td style={S.td}>{tr('سجلات التواصل والدعم', 'Contact and support records')}</td><td style={S.td}>{tr('سنة واحدة من آخر تواصل', 'One year from the last contact')}</td></tr>
            <tr><td style={S.td}>{tr('البيانات التسويقية', 'Marketing data')}</td><td style={S.td}>{tr('حتى سحب الموافقة أو 3 سنوات أيهما أقرب', 'Until consent is withdrawn or 3 years, whichever is sooner')}</td></tr>
          </tbody>
        </table>
        <div style={rule} />

        {/* ── 6 ── */}
        <h2 style={S.h2}>{tr('6. حقوقك كموضوع بيانات', '6. Your rights as a data subject')}</h2>
        <ul style={S.ul}>
          <li style={S.li}>{tr(<><strong>حق الوصول:</strong> طلب نسخة من بياناتك المحفوظة لدينا.</>, <><strong>Right of access:</strong> request a copy of the data we hold about you.</>)}</li>
          <li style={S.li}>{tr(<><strong>حق التصحيح:</strong> تصحيح أي بيانات غير دقيقة أو ناقصة.</>, <><strong>Right to rectification:</strong> correct any inaccurate or incomplete data.</>)}</li>
          <li style={S.li}>{tr(<><strong>حق المحو:</strong> طلب حذف بياناتك (مع مراعاة الالتزامات القانونية).</>, <><strong>Right to erasure:</strong> request deletion of your data (subject to legal obligations).</>)}</li>
          <li style={S.li}>{tr(<><strong>حق تقييد المعالجة:</strong> تقييد استخدام بياناتك في ظروف معينة.</>, <><strong>Right to restrict processing:</strong> limit how your data is used in certain circumstances.</>)}</li>
          <li style={S.li}>{tr(<><strong>حق الاعتراض:</strong> الاعتراض على معالجة بياناتك للأغراض التسويقية في أي وقت.</>, <><strong>Right to object:</strong> object to the processing of your data for marketing purposes at any time.</>)}</li>
          <li style={S.li}>{tr(<><strong>حق النقل:</strong> الحصول على بياناتك بصيغة مقروءة آلياً لنقلها.</>, <><strong>Right to portability:</strong> receive your data in a machine-readable format so you can transfer it.</>)}</li>
        </ul>
        <p style={S.p}>
          {tr(
            <>لممارسة أي من هذه الحقوق، تواصل معنا على {mail} أو واتساب <span dir="ltr">{CONTACT.wa}</span>. سنردّ خلال 15 يوم عمل.</>,
            <>To exercise any of these rights, contact us at {mail} or on WhatsApp at <span dir="ltr">{CONTACT.wa}</span>. We will respond within 15 working days.</>,
          )}
        </p>
        <div style={rule} />

        {/* ── 7 ── */}
        <h2 style={S.h2}>{tr('7. الأمن والحماية', '7. Security and protection')}</h2>
        <ul style={S.ul}>
          <li style={S.li}>{tr('نشفّر البيانات المنقولة باستخدام بروتوكول TLS 1.2 أو أعلى (HTTPS).', 'We encrypt data in transit using TLS 1.2 or higher (HTTPS).')}</li>
          <li style={S.li}>{tr('لا نخزّن كلمات المرور نصاً صريحاً — نستخدم خوارزميات تجزئة آمنة (bcrypt/argon2).', 'We never store passwords in plain text — we use secure hashing algorithms (bcrypt/argon2).')}</li>
          <li style={S.li}>{tr('يقتصر وصول الموظفين على البيانات اللازمة لأداء مهامهم.', 'Staff access is limited to the data they need to do their jobs.')}</li>
          <li style={S.li}>{tr('نجري نسخاً احتياطياً دورياً مشفّراً لقواعد البيانات.', 'We take regular encrypted backups of our databases.')}</li>
        </ul>
        <div style={rule} />

        {/* ── 8 ── */}
        <h2 style={S.h2}>{tr('8. ملفات تعريف الارتباط (Cookies)', '8. Cookies')}</h2>
        <p style={S.p}>
          {tr(
            'نستخدم ملفات تعريف الارتباط الضرورية لتشغيل الموقع ولتذكّر تفضيلاتك (مثل اللغة والعملة والوضع الفاتح أو الغامق). يمكنك حذفها أو منعها من إعدادات متصفحك.',
            'We use essential cookies to run the website and to remember your preferences (such as language, currency and light or dark mode). You can delete or block them in your browser settings.',
          )}
        </p>
        <div style={rule} />

        {/* ── 9 ── */}
        <h2 style={S.h2}>{tr('9. الروابط الخارجية', '9. External links')}</h2>
        <p style={S.p}>
          {tr(
            'قد يحتوي موقعنا على روابط لمواقع خارجية مثل وجيز وخرائط Google. لا نتحمل أي مسؤولية عن سياسات الخصوصية أو ممارسات هذه المواقع. ننصحك بمراجعة سياسة الخصوصية لكل موقع تزوره.',
            'Our website may contain links to external sites such as Wajeez and Google Maps. We accept no responsibility for the privacy policies or practices of these sites. We recommend reviewing the privacy policy of every site you visit.',
          )}
        </p>
        <div style={rule} />

        {/* ── 10 ── */}
        <h2 style={S.h2}>{tr('10. بيانات الأطفال', '10. Children’s data')}</h2>
        <p style={S.p}>
          {tr(
            'خدماتنا موجّهة للبالغين (18 سنة فأكثر). لا نجمع بيانات الأشخاص دون هذا السن عن قصد. إذا علمت أن طفلاً قدّم بياناته دون علمك، تواصل معنا فوراً لحذفها.',
            'Our services are intended for adults (18 years and over). We do not knowingly collect data from anyone under this age. If you learn that a child has submitted their data without your knowledge, contact us immediately so we can delete it.',
          )}
        </p>
        <div style={rule} />

        {/* ── 11 ── */}
        <h2 style={S.h2}>{tr('11. التحديثات على هذه السياسة', '11. Updates to this policy')}</h2>
        <p style={S.p}>
          {tr(
            'نحتفظ بحق تحديث هذه السياسة في أي وقت. سنُبلّغك بالتغييرات الجوهرية عبر البريد الإلكتروني أو إشعار بارز على الموقع. مواصلة استخدام خدماتنا بعد إشعار التحديث يُعدّ قبولاً للتغييرات.',
            'We reserve the right to update this policy at any time. We will notify you of material changes by email or by a prominent notice on the website. Continuing to use our services after an update notice constitutes acceptance of the changes.',
          )}
        </p>
        <div style={rule} />

        {/* ── 12 ── */}
        <h2 style={S.h2}>{tr('12. التواصل والشكاوى', '12. Contact and complaints')}</h2>
        <div style={S.info}>
          <p style={{ ...S.p, margin: 0 }}>
            <strong style={{ color: '#1A2533' }}>{name}</strong><br/>
            {brand}<br/>
            {CONTACT.address}<br/>
            {tr('البريد:', 'Email:')} {mail}<br/>
            {tr('هاتف:', 'Phone:')} <span dir="ltr">{CONTACT.phone}</span> · {tr('واتساب:', 'WhatsApp:')} <span dir="ltr">{CONTACT.wa}</span><br/>
            {CONTACT.hours}
          </p>
        </div>
        <p style={S.p}>
          {tr(
            'إذا رأيت أننا لم نُعالج شكواك بشكل مُرضٍ، يحق لك التقدّم بشكوى إلى الجهة المختصة بحماية البيانات في المملكة الأردنية الهاشمية.',
            'If you feel we have not handled your complaint satisfactorily, you have the right to lodge a complaint with the competent data protection authority in the Hashemite Kingdom of Jordan.',
          )}
        </p>

      </main>
      <SiteFooter />
    </div>
  );
}
