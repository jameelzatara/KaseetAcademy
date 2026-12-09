// ── Terms & Conditions — بيركلي للصوتيات المسموعة (كاسيت أكاديمي) ─
// مسوّدة مهنية — تحتاج مراجعة محامٍ أردني مرخَّص قبل النشر
// The page is always cream/navy (both themes), so colours stay literal here.
import SiteFooter from '@/components/SiteFooter';
import Navbar from '@/components/Navbar';
import PageBreadcrumb from '@/components/PageBreadcrumb';
import { useLang } from '@/i18n/LanguageContext';
import { usePageMeta } from '@/hooks/usePageMeta';
import { CONTACT, contactFor } from '@/data/contact';

const LINK = '#8A6200';   // dark gold — readable on cream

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
};

// email / WhatsApp come from the single source in data/contact.ts

export default function TermsPage() {
  const { tr, isEn, lang, dir } = useLang();
  const rule = { height: 1, background: `linear-gradient(to ${isEn ? 'right' : 'left'}, rgba(123,45,96,0.18), transparent)`, margin: '40px 0' };
  const name  = contactFor(lang).name;
  const brand = tr('كاسيت أكاديمي', 'Kaseet Academy');

  usePageMeta({
    title:       { ar: 'الشروط والأحكام', en: 'Terms & conditions' },
    description: {
      ar: 'الشروط والأحكام العامة لاستخدام خدمات كاسيت أكاديمي ودوراتها.',
      en: 'The general terms and conditions for using Kaseet Academy services and courses.',
    },
  });

  return (
    <div style={S.page} dir={dir}>
      <Navbar />
      <main id="main" style={S.wrap}>

        <PageBreadcrumb crumbs={[{ label: tr('الرئيسية', 'Home'), href: '/' }, { label: tr('الشروط والأحكام', 'Terms & conditions') }]} theme="light" />
        <div style={{ marginBottom: 28 }} />
        <div style={S.badge}>{tr('الشروط والأحكام', 'Terms & conditions')}</div>
        <h1 style={S.h1}>{tr('الشروط والأحكام العامة لاستخدام الخدمات', 'General terms and conditions of service')}</h1>
        <span style={S.date} dir={dir}>{tr('آخر تحديث: كانون الأول 2026 — إصدار 1.0', 'Last updated: December 2026 — Version 1.0')}</span>

        {/* ── 1 ── */}
        <h2 style={S.h2}>{tr('1. الأطراف والقبول', '1. Parties and acceptance')}</h2>
        <p style={S.p}>
          {tr(
            <>تُبرَم هذه الاتفاقية بينك ("المتدرب" أو "المستخدم") وبين شركة <strong style={{ color: '#1A2533' }}>{name}</strong>، المسجّلة في الأردن والمشغّلة تحت علامة <strong style={{ color: '#1A2533' }}>{brand}</strong>.</>,
            <>This agreement is made between you (the "Trainee" or "User") and <strong style={{ color: '#1A2533' }}>{name}</strong>, a company registered in Jordan and operating under the <strong style={{ color: '#1A2533' }}>{brand}</strong> brand.</>,
          )}
        </p>
        <p style={S.p}>
          {tr(
            'بتسجيلك في أي برنامج أو دورة أو باستخدام الموقع الإلكتروني، فإنك تُقرّ بقراءة هذه الشروط وفهمها والموافقة عليها. إذا كنت لا توافق على أي من هذه الشروط، يُرجى عدم استخدام خدماتنا.',
            'By enrolling in any programme or course, or by using the website, you confirm that you have read, understood and agreed to these terms. If you do not agree with any of these terms, please do not use our services.',
          )}
        </p>
        <div style={rule} />

        {/* ── 2 ── */}
        <h2 style={S.h2}>{tr('2. وصف الخدمات', '2. Description of services')}</h2>
        <p style={S.p}>{tr(<>تقدّم {brand} الخدمات التالية:</>, <>{brand} provides the following services:</>)}</p>
        <ul style={S.ul}>
          <li style={S.li}>{tr('برامج تدريبية حضورية في استوديو كاسيت بعمّان، الأردن.', 'In-person training programmes at Kaseet Studio in Amman, Jordan.')}</li>
          <li style={S.li}>{tr('دورات مباشرة تفاعلية عبر الإنترنت (Online LIVE) بجداول أسبوعية ثابتة.', 'Interactive live online courses (Online LIVE) on fixed weekly schedules.')}</li>
          <li style={S.li}>{tr('ماستركلاسات احترافية في الأداء الصوتي، الإعلام، وفن الخطابة.', 'Professional Masterclasses in voice performance, media and public speaking.')}</li>
          <li style={S.li}>{tr('استشارات تعليمية مجانية عبر واتساب.', 'Free learning consultations via WhatsApp.')}</li>
          <li style={S.li}>{tr('إصدار شهادات إتمام معتمدة من تطبيق وجيز.', 'Completion certificates accredited by the Wajeez app.')}</li>
        </ul>
        <div style={rule} />

        {/* ── 3 ── */}
        <h2 style={S.h2}>{tr('3. التسجيل والأهلية', '3. Enrolment and eligibility')}</h2>
        <ul style={S.ul}>
          <li style={S.li}>{tr('يُشترط أن يكون عمر المتدرب 18 سنة فأكثر، أو الحصول على موافقة ولي الأمر.', 'Trainees must be 18 or over, or have the consent of a parent or guardian.')}</li>
          <li style={S.li}>{tr('يُقرّ المتدرب بصحة المعلومات المقدّمة عند التسجيل.', 'The trainee confirms that the information provided at enrolment is accurate.')}</li>
          <li style={S.li}>{tr('يحق للأكاديمية رفض أي طلب تسجيل دون إبداء أسباب.', 'The Academy may decline any enrolment request without giving reasons.')}</li>
          <li style={S.li}>{tr('لا يُسمح بنقل مقعد التدريب إلى طرف آخر إلا بموافقة خطية مسبقة.', 'A training seat may not be transferred to another person without prior written approval.')}</li>
        </ul>
        <div style={rule} />

        {/* ── 4 ── */}
        <h2 style={S.h2}>{tr('4. الرسوم والدفع', '4. Fees and payment')}</h2>
        <ul style={S.ul}>
          <li style={S.li}>{tr('الأسعار المعلنة بالدينار الأردني ما لم يُذكر خلاف ذلك صراحةً.', 'Advertised prices are in Jordanian dinars (JOD) unless explicitly stated otherwise.')}</li>
          <li style={S.li}>{tr('يُتمّ الحجز فور استلام الرسوم كاملةً أو الدفعة الأولى المتفق عليها.', 'A booking is confirmed once the full fee or the agreed first instalment has been received.')}</li>
          <li style={S.li}>{tr('نقبل: التحويل البنكي، الدفع الإلكتروني، كروت الفيزا/ماستركارد.', 'We accept bank transfer, online payment, and Visa/Mastercard cards.')}</li>
          <li style={S.li}>{tr('خيار الدفع على دفعتين متاح لبعض البرامج عند الطلب المسبق.', 'Paying in two instalments is available for some programmes on prior request.')}</li>
          <li style={S.li}>{tr('تخضع الأسعار للتغيير دون إشعار مسبق؛ لكن الرسوم المدفوعة مسبقاً ثابتة.', 'Prices may change without prior notice; however, fees already paid are fixed.')}</li>
        </ul>
        <div style={rule} />

        {/* ── 5 ── */}
        <h2 style={S.h2}>{tr('5. الجدول الزمني والحضور', '5. Schedule and attendance')}</h2>
        <ul style={S.ul}>
          <li style={S.li}>{tr('يُنشر الجدول المفصّل لكل دورة قبل بدئها بما لا يقل عن 7 أيام.', 'The detailed schedule for each course is published at least 7 days before it starts.')}</li>
          <li style={S.li}>{tr('تُسجَّل جلسات مباشر تفاعلي (Online LIVE) وتُرفع خلال 24 ساعة في مساحة المتدرب.', 'Live online sessions (Online LIVE) are recorded and uploaded to the trainee area within 24 hours.')}</li>
          <li style={S.li}>{tr('الغياب لا يُسقط الرسوم إلا في حالات مقبولة وموثّقة طبياً أو قانونياً.', 'Absence does not cancel fees, except in accepted cases with medical or legal documentation.')}</li>
          <li style={S.li}>{tr('تحتفظ الأكاديمية بحق تأجيل أي جلسة أو تغيير مكانها مع إشعار 48 ساعة.', 'The Academy may postpone or relocate any session with 48 hours’ notice.')}</li>
          <li style={S.li}>{tr('في حالة إلغاء الدورة كاملاً من طرف الأكاديمية، يُعاد المبلغ كاملاً خلال 7 أيام عمل.', 'If the Academy cancels a course entirely, the full amount is refunded within 7 working days.')}</li>
        </ul>
        <div style={rule} />

        {/* ── 6 ── */}
        <h2 style={S.h2}>{tr('6. الملكية الفكرية', '6. Intellectual property')}</h2>
        <p style={S.p}>
          {tr(
            <>جميع المواد التدريبية (فيديوهات، ملفات PDF، مقاطع صوتية، مناهج، اختبارات) ملكية حصرية لـ {brand} ومحمية بموجب قوانين الملكية الفكرية الأردنية والدولية.</>,
            <>All training materials (videos, PDF files, audio clips, curricula, tests) are the exclusive property of {brand} and are protected by Jordanian and international intellectual property laws.</>,
          )}
        </p>
        <ul style={S.ul}>
          <li style={S.li}>{tr('يُحظر إعادة نشر أي مادة تدريبية أو بيعها أو توزيعها دون إذن خطي.', 'Republishing, selling or distributing any training material without written permission is prohibited.')}</li>
          <li style={S.li}>{tr('يُحظر تسجيل الجلسات الحضورية أو المباشرة دون موافقة صريحة مسبقة.', 'Recording in-person or live sessions without prior explicit consent is prohibited.')}</li>
          <li style={S.li}>{tr('يحق للمتدرب الاحتفاظ بالمواد لاستخدامه الشخصي والتعليمي فحسب.', 'Trainees may keep the materials for their personal, educational use only.')}</li>
        </ul>
        <div style={rule} />

        {/* ── 7 ── */}
        <h2 style={S.h2}>{tr('7. قواعد السلوك', '7. Code of conduct')}</h2>
        <p style={S.p}>{tr('يلتزم المتدرب بما يلي داخل الجلسات (حضورياً ومباشر تفاعلي):', 'In sessions (in-person and live online), trainees agree to:')}</p>
        <ul style={S.ul}>
          <li style={S.li}>{tr('الاحترام الكامل للمدربين والمتدربين الآخرين.', 'Show full respect to trainers and fellow trainees.')}</li>
          <li style={S.li}>{tr('الالتزام بالجداول الزمنية والتعليمات الإدارية.', 'Follow the schedules and administrative instructions.')}</li>
          <li style={S.li}>{tr('عدم استخدام أي معدات أو أنظمة الأكاديمية لأغراض غير تدريبية.', 'Not use any Academy equipment or systems for non-training purposes.')}</li>
          <li style={S.li}>{tr('الامتناع عن أي سلوك مسيء أو تنمّر أو تحرّش.', 'Refrain from any abusive behaviour, bullying or harassment.')}</li>
        </ul>
        <p style={S.p}>
          {tr('يحق للأكاديمية فصل أي متدرب يخالف هذه القواعد دون استرداد الرسوم.', 'The Academy may dismiss any trainee who breaches these rules, without a refund of fees.')}
        </p>
        <div style={rule} />

        {/* ── 8 ── */}
        <h2 style={S.h2}>{tr('8. الشهادات والاعتماد', '8. Certificates and accreditation')}</h2>
        <ul style={S.ul}>
          <li style={S.li}>{tr('تُمنح الشهادة بعد إتمام متطلبات الدورة كاملةً.', 'The certificate is awarded once all course requirements have been completed.')}</li>
          <li style={S.li}>{tr('اعتماد وجيز مشروط بالتسجيل الصحيح وإكمال المتطلبات.', 'Wajeez accreditation depends on correct registration and completion of the requirements.')}</li>
          <li style={S.li}>{tr('الشهادة شخصية ولا يمكن نقلها أو التنازل عنها.', 'The certificate is personal and cannot be transferred or assigned.')}</li>
          <li style={S.li}>{tr('في حالة اكتشاف تزوير أو انتحال هوية، يُلغى الاعتماد فوراً وتُتخذ الإجراءات القانونية اللازمة.', 'If forgery or impersonation is discovered, the accreditation is revoked immediately and appropriate legal action is taken.')}</li>
        </ul>
        <div style={rule} />

        {/* ── 9 ── */}
        <h2 style={S.h2}>{tr('9. حدود المسؤولية', '9. Limitation of liability')}</h2>
        <p style={S.p}>
          {tr(
            <>تبذل {brand} أقصى الجهود لتقديم تدريب عالي الجودة، غير أنها لا تضمن نتائج محددة (كالتوظيف أو مستوى دخل معيّن) نتيجة المشاركة في أي برنامج.</>,
            <>{brand} makes every effort to provide high-quality training, but does not guarantee specific outcomes (such as employment or a particular level of income) from taking part in any programme.</>,
          )}
        </p>
        <ul style={S.ul}>
          <li style={S.li}>{tr('لا تتحمل الأكاديمية مسؤولية أي أضرار غير مباشرة أو تبعية تنشأ عن استخدام الخدمات.', 'The Academy is not liable for any indirect or consequential damages arising from use of the services.')}</li>
          <li style={S.li}>{tr('الحد الأقصى لمسؤولية الأكاديمية في جميع الأحوال لا يتجاوز مبلغ الرسوم المدفوعة فعلاً.', 'In all cases, the Academy’s maximum liability shall not exceed the fees actually paid.')}</li>
        </ul>
        <div style={rule} />

        {/* ── 10 ── */}
        <h2 style={S.h2}>{tr('10. السياسة الخاصة بالبيانات والخصوصية', '10. Data and privacy policy')}</h2>
        <p style={S.p}>
          {tr(
            <>تُطبَّق على جمع بياناتك ومعالجتها <a href="/privacy-policy" style={{ color: LINK }}>سياسة الخصوصية</a> المتكاملة المنشورة على الموقع، والتي تُشكّل جزءاً لا يتجزأ من هذه الشروط.</>,
            <>The collection and processing of your data are governed by the full <a href="/privacy-policy" style={{ color: LINK }}>Privacy policy</a> published on the website, which forms an integral part of these terms.</>,
          )}
        </p>
        <div style={rule} />

        {/* ── 11 ── */}
        <h2 style={S.h2}>{tr('11. التعديلات والإشعارات', '11. Amendments and notices')}</h2>
        <p style={S.p}>
          {tr(
            'تحتفظ الأكاديمية بحق تعديل هذه الشروط في أي وقت. ستُرسَل الإشعارات عبر البريد الإلكتروني المسجّل. مواصلة استخدام الخدمات يُعدّ قبولاً للتعديلات.',
            'The Academy reserves the right to amend these terms at any time. Notices will be sent to your registered email address. Continuing to use the services constitutes acceptance of the amendments.',
          )}
        </p>
        <div style={rule} />

        {/* ── 12 ── */}
        <h2 style={S.h2}>{tr('12. إنهاء الاتفاقية', '12. Termination')}</h2>
        <ul style={S.ul}>
          <li style={S.li}>
            {tr(
              <>يحق للمتدرب الانسحاب وفق شروط الاسترداد المفصّلة في <a href="/refund-policy" style={{ color: LINK }}>سياسة الاسترداد</a>.</>,
              <>Trainees may withdraw under the refund terms set out in the <a href="/refund-policy" style={{ color: LINK }}>Refund policy</a>.</>,
            )}
          </li>
          <li style={S.li}>{tr('يحق للأكاديمية إنهاء الاتفاقية فوراً في حال خرق جوهري لهذه الشروط.', 'The Academy may terminate the agreement immediately in the event of a material breach of these terms.')}</li>
        </ul>
        <div style={rule} />

        {/* ── 13 ── */}
        <h2 style={S.h2}>{tr('13. استمرارية الأحكام', '13. Severability')}</h2>
        <p style={S.p}>
          {tr(
            'إذا تبيّن أن أي بند من هذه الشروط غير قابل للتطبيق قانونياً، تبقى سائر الأحكام سارية المفعول الكامل.',
            'If any provision of these terms is found to be legally unenforceable, all other provisions remain in full force and effect.',
          )}
        </p>
        <div style={rule} />

        {/* ── 14 ── */}
        <h2 style={S.h2}>{tr('14. القانون الحاكم والقضاء المختص', '14. Governing law and jurisdiction')}</h2>
        <p style={S.p}>
          {tr(
            'تخضع هذه الشروط لأحكام القانون الأردني. يُعدّ القضاء الأردني صاحب الاختصاص الحصري للفصل في أي نزاع ينشأ عنها.',
            'These terms are governed by Jordanian law. The Jordanian courts have exclusive jurisdiction over any dispute arising from them.',
          )}
        </p>
        <div style={rule} />

        {/* ── 15 ── */}
        <h2 style={S.h2}>{tr('15. التواصل', '15. Contact')}</h2>
        <div style={S.info}>
          <p style={{ ...S.p, margin: 0 }}>
            {tr('للاستفسار عن هذه الشروط، تواصل معنا:', 'For questions about these terms, contact us:')}<br/>
            {tr('البريد:', 'Email:')} <a href={`mailto:${CONTACT.email}`} style={{ color: LINK }}>{CONTACT.email}</a><br/>
            {tr('واتساب:', 'WhatsApp:')} <span dir="ltr">{CONTACT.wa}</span>
          </p>
        </div>

      </main>
      <SiteFooter />
    </div>
  );
}
