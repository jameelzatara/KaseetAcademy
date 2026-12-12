import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { CONTACT } from '@/data/contact';
import './closing-cta.css';

/* Last word before the footer: one line that sums up the offer, and two ways to act. */
export default function ClosingCta() {
  const { tr, isEn } = useLang();
  const toCourses = () => document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth' });
  const wa = `https://wa.me/${CONTACT.whatsapp.yaqoot}?text=${encodeURIComponent(tr('مرحباً، أريد أن أعرف أكثر عن دورات كاسيت', 'Hi, I would like to know more about Kaseet courses'))}`;

  return (
    <section className="kcc" aria-labelledby="kcc-title">
      <div className="kcc-card">
        <span className="kcc-wave" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 7) * 0.12}s` }} />)}</span>
        <h2 id="kcc-title">
          {tr(<>الميكروفون جاهز. <span>ينقصه صوتك.</span></>, <>The microphone is ready. <span>It just needs your voice.</span></>)}
        </h2>
        <p>{tr('حضورياً في عمّان أو مباشرةً عن بُعد، مع مدرّبين يسمعونك جملةً جملة، وشهادة معتمدة من وجيز.', 'In person in Amman or live remote, with trainers who hear you line by line, and a certificate accredited by Wajeez.')}</p>
        <div className="kcc-ctas">
          <button type="button" className="kcc-primary" onClick={toCourses} data-testid="button-closing-courses">
            {tr('اختر دورتك', 'Choose your course')} {isEn ? <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" /> : <ArrowLeft size={16} strokeWidth={2.4} aria-hidden="true" />}
          </button>
          <a className="kcc-ghost" href={wa} target="_blank" rel="noopener noreferrer" data-testid="link-closing-whatsapp">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z" /></svg>
            {tr('تحدّث معنا على واتساب', 'Chat with us on WhatsApp')}
          </a>
        </div>
      </div>
    </section>
  );
}
