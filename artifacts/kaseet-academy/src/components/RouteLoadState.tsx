import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, TriangleAlert } from 'lucide-react';
import KaseetLoader from './KaseetLoader';
import { useLang } from '@/i18n/LanguageContext';

const FONT = 'var(--font-ar)';

/** Shown while a route-split page is downloaded on slower connections. */
export function RouteLoadingState() {
  const [isVisible, setIsVisible] = useState(false);
  const { tr } = useLang();

  useEffect(() => {
    const timer = window.setTimeout(() => setIsVisible(true), 180);
    return () => window.clearTimeout(timer);
  }, []);

  if (!isVisible) return null;

  return (
    <div
      role="status"
      aria-label={tr('جار التحميل', 'Loading')}
      style={{
        minHeight: 'calc(100vh - 76px)',
        display: 'grid',
        placeItems: 'center',
        pointerEvents: 'none',
      }}
    >
      <KaseetLoader width={110} />
    </div>
  );
}

/**
 * After a deploy, page files get new names and the old ones are deleted. A tab
 * (or cached copy) still running the previous version then asks for a file
 * that no longer exists. That is not the visitor's fault: reload once to pick
 * up the new version. The timestamp guard stops a reload loop if the file is
 * genuinely unreachable (offline, blocked).
 */
const RELOAD_KEY = 'kaseet:new-version-reload';

export function isStaleChunkError(error: unknown): boolean {
  const msg = String((error as { message?: string })?.message ?? error ?? '');
  return /dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk|Unable to preload CSS|module script/i.test(msg);
}

export function reloadForNewVersion(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < 20_000) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // Storage blocked (private mode): still reload once per page load.
    if ((window as { __kaseetReloaded?: boolean }).__kaseetReloaded) return false;
    (window as { __kaseetReloaded?: boolean }).__kaseetReloaded = true;
  }
  window.location.reload();
  return true;
}

/** Class components can't use hooks, so the error copy lives in a tiny function component. */
function RouteErrorText({ k }: { k: 'title' | 'body' | 'retry' }) {
  const { tr } = useLang();
  if (k === 'title') return <>{tr('تعذّر فتح الصفحة', "Couldn't open this page")}</>;
  if (k === 'body') return <>{tr('تأكّد من اتصال الإنترنت ثم أعد المحاولة.', 'Check your internet connection and try again.')}</>;
  return <>{tr('إعادة المحاولة', 'Try again')}</>;
}

type Props = { children: ReactNode; resetKey?: string };
type State = { hasError: boolean; reloading?: boolean };

/**
 * A failed lazy-loaded chunk would otherwise leave the route empty. Reloading
 * fetches the latest asset manifest after a deployment or interrupted download.
 */
export class RouteLoadErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (isStaleChunkError(error) && reloadForNewVersion()) {
      this.setState({ reloading: true });
      return;
    }
    console.error('Unable to load route', error, info);
  }

  componentDidUpdate(prev: Props) {
    // Moving to another page clears an error left by the previous one.
    if (this.state.hasError && prev.resetKey !== this.props.resetKey) this.setState({ hasError: false, reloading: false });
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    if (this.state.reloading) return <RouteLoadingState />;

    return (
      <main
        role="alert"
        style={{
          minHeight: 'calc(100vh - 76px)',
          display: 'grid',
          placeItems: 'center',
          padding: '32px 20px',
        }}
      >
        <div
          style={{
            width: 'min(100%, 390px)',
            padding: '28px 24px',
            borderRadius: 20,
            background: 'color-mix(in srgb, var(--k-page) 92%, transparent)',
            border: '1px solid rgba(255,193,7,.25)',
            boxShadow: '0 20px 48px rgb(var(--k-shadow) / .25)',
            textAlign: 'center',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 48,
              height: 48,
              margin: '0 auto 16px',
              display: 'grid',
              placeItems: 'center',
              borderRadius: '50%',
              color: 'var(--k-gold-text)',
              background: 'rgba(255,193,7,.12)',
              border: '1px solid rgba(255,193,7,.28)',
            }}
          >
            <TriangleAlert size={23} strokeWidth={2.2} />
          </span>
          <h1 style={{ margin: 0, color: 'rgb(var(--k-fg))', fontFamily: FONT, fontSize: 18, fontWeight: 900 }}>
            <RouteErrorText k="title" />
          </h1>
          <p style={{ margin: '8px 0 20px', color: 'rgb(var(--k-fg) / .7)', fontFamily: FONT, fontSize: 13.5, lineHeight: 1.75 }}>
            <RouteErrorText k="body" />
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              border: 'none',
              borderRadius: 10,
              padding: '11px 18px',
              background: '#FFC107',
              color: '#18202F',
              fontFamily: FONT,
              fontSize: 14,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            <RouteErrorText k="retry" /> <RefreshCw size={16} strokeWidth={2.3} />
          </button>
        </div>
      </main>
    );
  }
}