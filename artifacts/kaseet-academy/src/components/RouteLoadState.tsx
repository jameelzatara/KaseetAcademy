import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, TriangleAlert } from 'lucide-react';
import KaseetLoader from './KaseetLoader';

const FONT = "'Tajawal', sans-serif";

/** Shown while a route-split page is downloaded on slower connections. */
export function RouteLoadingState() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsVisible(true), 180);
    return () => window.clearTimeout(timer);
  }, []);

  if (!isVisible) return null;

  return (
    <div
      dir="rtl"
      role="status"
      aria-label="جار التحميل"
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
        dir="rtl"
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
            background: 'rgba(44,55,75,.92)',
            border: '1px solid rgba(255,193,7,.25)',
            boxShadow: '0 20px 48px rgba(0,0,0,.25)',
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
              color: '#FFC107',
              background: 'rgba(255,193,7,.12)',
              border: '1px solid rgba(255,193,7,.28)',
            }}
          >
            <TriangleAlert size={23} strokeWidth={2.2} />
          </span>
          <h1 style={{ margin: 0, color: '#FCFBFB', fontFamily: FONT, fontSize: 18, fontWeight: 900 }}>
            تعذّر فتح الصفحة
          </h1>
          <p style={{ margin: '8px 0 20px', color: 'rgba(252,251,251,.7)', fontFamily: FONT, fontSize: 13.5, lineHeight: 1.75 }}>
            تأكّد من اتصال الإنترنت ثم أعد المحاولة.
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
            إعادة المحاولة <RefreshCw size={16} strokeWidth={2.3} />
          </button>
        </div>
      </main>
    );
  }
}