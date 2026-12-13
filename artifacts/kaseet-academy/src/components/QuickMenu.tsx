/**
 * Site menu — a side drawer opened from the navbar's menu button.
 * Top: the student's account (sign in, or "Hi Sara · open my page" when signed in).
 * Then: site navigation, and the language / theme / currency controls (the currency pill is hidden on phones).
 */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation } from 'wouter';
import {
  X, UserRound, ArrowLeft, ArrowRight, Home, GraduationCap, Mic2, Clapperboard, Users, CalendarDays,
  BookOpen, AudioLines, UserCheck, Headphones, Sun, Moon, Languages, MessageCircle, ChevronDown,
} from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';
import { useCurrency } from '@/context/CurrencyContext';
import { CURRENCY_LIST, CURRENCY_NAMES, CURRENCY_NAMES_EN } from '@/data/currency';

interface Props { open: boolean; onClose: () => void }

const GOLD = '#FFC107';
const WA = '962771052222';

type Item = { href: string; ar: string; en: string; icon: React.ReactNode; hash?: boolean };
const NAV: Item[] = [
  { href: '/',                  ar: 'الرئيسية',                   en: 'Home',                     icon: <Home size={18} /> },
  { href: '/#courses',          ar: 'الدورات',                    en: 'Courses',                  icon: <GraduationCap size={18} />, hash: true },
  { href: '/private-training',  ar: 'التدريب الخاص',               en: 'Private training',         icon: <UserCheck size={18} /> },
  { href: '/masterclass-voice', ar: 'ماستركلاس التعليق والأداء الصوتي', en: 'Voice-over Masterclass', icon: <Mic2 size={18} /> },
  { href: '/masterclass-elam',  ar: 'ماستركلاس الإعلام',           en: 'Media Masterclass',        icon: <Clapperboard size={18} /> },
  { href: '/trainers',          ar: 'المدرّبون',                   en: 'Trainers',                 icon: <Users size={18} /> },
  { href: '/student-work',      ar: 'أعمال طلاب كاسيت',            en: 'Kaseet student work',               icon: <Headphones size={18} /> },
  { href: '/events',            ar: 'الفعاليات',                   en: 'Events',                   icon: <CalendarDays size={18} /> },
  { href: '/blog',              ar: 'المدوّنة',                    en: 'Blog',                     icon: <BookOpen size={18} /> },
];

export default function QuickMenu({ open, onClose }: Props) {
  const [location, navigate] = useLocation();
  const { tr, isEn, setLang } = useLang();
  const { isLight, toggle } = useTheme();
  const { currency, setCurrency } = useCurrency();
  const [student, setStudent] = useState<{ name: string | null } | null>(null);
  const [curOpen, setCurOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const Fwd = isEn ? ArrowRight : ArrowLeft;

  // Is the visitor signed in as a student? (cheap; only when the menu opens)
  useEffect(() => {
    if (!open) return;
    let alive = true;
    fetch('/api/student/me', { credentials: 'same-origin', cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(j => { if (alive) setStudent(j ? { name: j.firstName ?? null } : null); })
      .catch(() => {});
    return () => { alive = false; };
  }, [open]);

  // Esc closes; lock page scroll; focus the panel
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setTimeout(() => panelRef.current?.focus(), 30);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open]);

  const go = (item: Item) => {
    onClose();
    if (item.hash) {
      if (location === '/') { document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth' }); return; }
      window.location.href = item.href; return;
    }
    navigate(item.href);
  };
  const openStudent = () => { onClose(); navigate('/student'); };

  // Drawer slides in from the reading-end side (left in Arabic, right in English)
  const fromX = isEn ? 40 : -40;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="qm-backdrop"
            onClick={onClose}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={tr('القائمة', 'Menu')}
            className="qm-panel"
            initial={{ opacity: 0, x: fromX }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: fromX }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
          >
            {/* Header */}
            <div className="qm-head">
              <span className="qm-title">{tr('القائمة', 'Menu')}</span>
              <button className="qm-x" onClick={onClose} aria-label={tr('إغلاق القائمة', 'Close menu')}><X size={20} /></button>
            </div>

            {/* Account card */}
            <button className="qm-account" onClick={openStudent}>
              <span className="qm-avatar"><UserRound size={22} /></span>
              <span className="qm-acc-text">
                {student ? (
                  <>
                    <b>{student.name ? tr(<>أهلاً <bdi>{student.name}</bdi></>, <>Hi <bdi>{student.name}</bdi></>) : tr('أهلاً بك', 'Welcome back')}</b>
                    <small>{tr('افتح صفحتي: دوراتي ومواعيدي ودفعاتي', 'Open my page: courses, schedule, payments')}</small>
                  </>
                ) : (
                  <>
                    <b>{tr('صفحة الطالب', 'Student page')}</b>
                    <small>{tr('ادخل برمز يصلك على بريدك، بدون كلمة سر', 'Sign in with a code sent to your email')}</small>
                  </>
                )}
              </span>
              <span className="qm-acc-cta">{student ? tr('افتح', 'Open') : tr('دخول', 'Sign in')}<Fwd size={15} /></span>
            </button>

            {/* Navigation */}
            <nav className="qm-nav" aria-label={tr('روابط الموقع', 'Site links')}>
              {NAV.map(item => {
                const active = !item.hash && (item.href === '/' ? location === '/' : location.startsWith(item.href));
                return (
                  <button key={item.href} className={`qm-link${active ? ' on' : ''}`} onClick={() => go(item)} aria-current={active ? 'page' : undefined}>
                    <span className="qm-ic">{item.icon}</span>
                    <span>{isEn ? item.en : item.ar}</span>
                    <Fwd className="qm-chev" size={15} />
                  </button>
                );
              })}
            </nav>

            <button className="qm-cta" onClick={() => { onClose(); navigate('/voice-test'); }}>
              <AudioLines size={18} />{tr('سمّعنا صوتك — تقييم مجاني', 'Test your voice — free evaluation')}
            </button>

            {/* Preferences */}
            <div className="qm-prefs">
              <div className="qm-seg" role="group" aria-label={tr('اللغة', 'Language')}>
                <Languages size={16} className="qm-seg-ic" />
                <button className={!isEn ? 'on' : ''} onClick={() => setLang('ar')} lang="ar">عربي</button>
                <button className={isEn ? 'on' : ''} onClick={() => setLang('en')} lang="en">English</button>
              </div>
              <div className="qm-seg" role="group" aria-label={tr('المظهر', 'Theme')}>
                <button className={!isLight ? 'on' : ''} onClick={() => isLight && toggle()}><Moon size={15} />{tr('غامق', 'Dark')}</button>
                <button className={isLight ? 'on' : ''} onClick={() => !isLight && toggle()}><Sun size={15} />{tr('فاتح', 'Light')}</button>
              </div>
              <div className="qm-cur">
                <button className="qm-cur-btn" onClick={() => setCurOpen(v => !v)} aria-expanded={curOpen}>
                  <span>{tr('العملة', 'Currency')}</span>
                  <b dir="ltr">{currency}</b>
                  <ChevronDown size={15} style={{ transform: curOpen ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }} />
                </button>
                {curOpen && (
                  <div className="qm-cur-list">
                    {CURRENCY_LIST.map(c => (
                      <button key={c} className={c === currency ? 'on' : ''} onClick={() => { setCurrency(c); setCurOpen(false); }}>
                        <span>{isEn ? CURRENCY_NAMES_EN[c] : CURRENCY_NAMES[c]}</span><b dir="ltr">{c}</b>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <a className="qm-wa" href={`https://wa.me/${WA}`} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={18} />{tr('تواصل معنا على واتساب', 'Chat with us on WhatsApp')}
            </a>
          </motion.div>

          <style>{CSS}</style>
        </>
      )}
    </AnimatePresence>
  );
}

const CSS = `
.qm-backdrop { position: fixed; inset: 0; z-index: 10000; background: rgba(4,9,15,.55); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
.qm-panel {
  position: fixed; top: 10px; bottom: 10px; inset-inline-end: 10px; z-index: 10001;
  width: min(390px, calc(100vw - 20px)); display: flex; flex-direction: column; gap: 12px;
  padding: 16px 14px 14px; overflow-y: auto; overscroll-behavior: contain; outline: none; scrollbar-width: thin; scrollbar-color: rgb(var(--k-w) / .15) transparent;
  background: var(--k-surface); color: var(--k-strong);
  border: 1px solid rgb(var(--k-w) / .09); border-radius: 24px;
  box-shadow: 0 30px 80px rgb(var(--k-shadow) / .38);
}
.qm-head { display: flex; align-items: center; justify-content: space-between; padding: 2px 4px; }
.qm-title { font: 900 18px var(--font-ar); }
.qm-x { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; cursor: pointer;
  border: 1px solid rgb(var(--k-w) / .12); background: rgb(var(--k-w) / .04); color: var(--k-lt); transition: background .2s, transform .2s; }
.qm-x:hover { background: rgb(var(--k-w) / .1); transform: rotate(90deg); }

.qm-account { display: flex; align-items: center; gap: 12px; width: 100%; text-align: start; cursor: pointer;
  padding: 12px; border-radius: 18px; border: 1px solid rgba(255,193,7,.35);
  background: linear-gradient(135deg, rgba(255,193,7,.16), rgba(255,193,7,.04)); color: inherit; transition: transform .15s, box-shadow .2s; }
.qm-account:hover { transform: translateY(-1px); box-shadow: 0 10px 24px rgba(255,193,7,.18); }
.qm-avatar { width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center; flex-shrink: 0; background: ${GOLD}; color: #0F172A; }
.qm-acc-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.qm-acc-text b { font: 800 15.5px var(--font-ar); color: var(--k-strong); }
.qm-acc-text small { font: 500 12.5px/1.5 var(--font-ar); color: var(--k-mut); }
.qm-acc-cta { display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; padding: 7px 12px; border-radius: 999px;
  background: ${GOLD}; color: #0F172A; font: 800 12.5px var(--font-ar); }

.qm-nav { display: flex; flex-direction: column; gap: 2px; }
.qm-link { display: flex; align-items: center; gap: 12px; width: 100%; padding: 7px 8px; border-radius: 12px; cursor: pointer;
  border: 0; background: transparent; color: var(--k-strong); font: 700 15px var(--font-ar); text-align: start; transition: background .15s; }
.qm-link:hover { background: rgb(var(--k-w) / .05); }
.qm-link.on { background: rgba(255,193,7,.1); color: var(--k-gold-text); }
.qm-ic { width: 32px; height: 32px; border-radius: 10px; display: grid; place-items: center; flex-shrink: 0;
  background: rgb(var(--k-w) / .05); color: var(--k-gold-text); }
.qm-link > span:nth-child(2) { flex: 1; }
.qm-chev { color: var(--k-mut); opacity: 0; transition: opacity .15s, transform .15s; }
.qm-link:hover .qm-chev, .qm-link.on .qm-chev { opacity: 1; }

.qm-cta { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; height: 44px; border-radius: 14px; cursor: pointer;
  border: 1.5px dashed rgba(255,193,7,.5); background: transparent; color: var(--k-gold-text); font: 800 14.5px var(--font-ar); transition: background .2s; }
.qm-cta:hover { background: rgba(255,193,7,.08); }

.qm-prefs { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding-top: 12px; border-top: 1px solid rgb(var(--k-w) / .08); }
.qm-seg { display: flex; align-items: center; gap: 4px; padding: 4px; border-radius: 12px; background: rgb(var(--k-w) / .05); }
.qm-seg-ic { display: none; }
.qm-seg button { flex: 1; height: 36px; border: 0; border-radius: 9px; cursor: pointer; background: transparent;
  color: var(--k-lt); font: 700 13.5px var(--font-ar); display: inline-flex; align-items: center; justify-content: center; gap: 6px; transition: background .15s, color .15s; }
.qm-seg button[lang="en"] { font-family: Poppins, sans-serif; }
.qm-seg button.on { background: var(--k-bg); color: var(--k-strong); box-shadow: 0 2px 8px rgb(var(--k-shadow) / .18); }
.qm-cur { position: relative; grid-column: 1 / -1; }
.qm-seg button { height: 34px; }
.qm-cur-btn { display: flex; align-items: center; gap: 8px; width: 100%; height: 44px; padding: 0 14px; border-radius: 12px; cursor: pointer;
  border: 0; background: rgb(var(--k-w) / .05); color: var(--k-lt); font: 700 13.5px var(--font-ar); }
.qm-cur-btn span { flex: 1; text-align: start; }
.qm-cur-btn b { font: 700 13px Poppins, sans-serif; color: var(--k-strong); }
.qm-cur-list { margin-top: 6px; max-height: 220px; overflow-y: auto; border-radius: 12px; border: 1px solid rgb(var(--k-w) / .08); background: var(--k-bg); }
.qm-cur-list button { display: flex; justify-content: space-between; width: 100%; padding: 10px 14px; border: 0; cursor: pointer;
  background: transparent; color: var(--k-lt); font: 600 13px var(--font-ar); }
.qm-cur-list button:hover { background: rgb(var(--k-w) / .05); }
.qm-cur-list button.on { color: var(--k-gold-text); background: rgba(255,193,7,.08); }
.qm-cur-list b { font: 700 12px Poppins, sans-serif; }

.qm-wa { display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: auto; height: 46px; border-radius: 14px;
  background: rgba(37,211,102,.12); border: 1px solid rgba(37,211,102,.3); color: #16A34A; font: 800 14px var(--font-ar); text-decoration: none; }
html[data-theme='dark'] .qm-wa { color: #4ADE80; }
.qm-wa:hover { background: rgba(37,211,102,.18); }
@media (prefers-reduced-motion: reduce) { .qm-x:hover { transform: none; } }
`;
