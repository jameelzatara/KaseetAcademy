import { ClerkProvider } from '@clerk/react';
import './auth-theme.css';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { arSA } from '@clerk/localizations';
import { useLocation } from 'wouter';
import AuthScreen from './AuthScreen';
import Home from '@/pages/Home';

interface AuthRouteProps {
  mode: 'sign-in' | 'sign-up';
  basePath: string;
}

function stripBase(path: string, basePath: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || '/'
    : path;
}

export default function AuthRoute({ mode, basePath }: AuthRouteProps) {
  const [, setLocation] = useLocation();
  const clerkPubKey = publishableKeyFromHost(
    window.location.hostname,
    import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
  );

  // This is intentionally empty in development and injected by the platform
  // for published builds. Clerk uses the direct development API when empty.
  const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      localization={arSA}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      routerPush={(to) => setLocation(stripBase(to, basePath))}
      routerReplace={(to) => setLocation(stripBase(to, basePath), { replace: true })}
    >
      <Home />
      <AuthScreen mode={mode} basePath={basePath} />
    </ClerkProvider>
  );
}