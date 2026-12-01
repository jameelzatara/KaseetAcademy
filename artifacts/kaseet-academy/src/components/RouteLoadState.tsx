import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react';
import { LoaderCircle, RefreshCw, TriangleAlert } from 'lucide-react';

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
      <span
        aria-hidden="true"
        style={{
          display: 'grid',
          placeItems: 'center',
          width: 34,
          height: 34,
          color: '#FFC107',
          opacity: 0.9,
        }}
      >
        <LoaderCircle size={25} className="animate-spin" strokeWidth={2} />
      </span>
    </div>
  );
}

type Props = { children: ReactNode };
type State = { hasError: boolean };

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
    console.error('Unable to load route', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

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