import { lazy, Suspense } from 'react';
import { Route, Switch, Router as WouterRouter, Redirect, useLocation } from 'wouter';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { ThemeProvider } from '@/theme/ThemeContext';
import { CurrencyProvider } from '@/context/CurrencyContext';
import ScrollToTop from '@/components/ScrollToTop';
import Navbar from '@/components/Navbar';
import { RouteLoadErrorBoundary, RouteLoadingState } from '@/components/RouteLoadState';
// Home stays eager — it's the first paint for most visitors.
import Home from '@/pages/Home';

// Everything else is route-split: each page ships as its own chunk instead
// of bloating the initial bundle every visitor downloads on the homepage.
const StudentPage              = lazy(() => import('@/pages/StudentPage'));
const CourseVoiceoverPage      = lazy(() => import('@/pages/CourseVoiceoverPage'));

const CourseVoiceoverAdvancedPage = lazy(() => import('@/pages/CourseVoiceoverAdvancedPage'));
const CoursePresenterPage      = lazy(() => import('@/pages/CoursePresenterPage'));
const CourseArabicLanguagePage = lazy(() => import('@/pages/CourseArabicLanguagePage'));
const MasarElamiPage           = lazy(() => import('@/pages/MasarElamiPage'));
const MasarSotiPage            = lazy(() => import('@/pages/MasarSotiPage'));
const VoiceTestPage            = lazy(() => import('@/pages/VoiceTestPage'));
const PrivacyPolicyPage        = lazy(() => import('@/pages/PrivacyPolicyPage'));
const TermsPage                = lazy(() => import('@/pages/TermsPage'));
const RefundPolicyPage         = lazy(() => import('@/pages/RefundPolicyPage'));
const ApplyVoiceTalentPage     = lazy(() => import('@/pages/ApplyVoiceTalentPage'));
const ApplyTrainerPage         = lazy(() => import('@/pages/ApplyTrainerPage'));
const CheckoutPage             = lazy(() => import('@/pages/CheckoutPage'));
const CheckoutSuccessPage      = lazy(() => import('@/pages/CheckoutSuccessPage'));
const AdminDashboard           = lazy(() => import('@/pages/admin/AdminDashboard'));
const EventsPage               = lazy(() => import('@/pages/EventsPage'));
const TrainersPage             = lazy(() => import('@/pages/TrainersPage'));
const TrainerDetailPage        = lazy(() => import('@/pages/TrainerDetailPage'));
const BlogIndexPage            = lazy(() => import('@/pages/BlogIndexPage'));
const BlogPostPage             = lazy(() => import('@/pages/BlogPostPage'));
const GenericCoursePage        = lazy(() => import('@/pages/GenericCoursePage'));
const VoicesPage              = lazy(() => import('@/pages/voice-bank/PublicEntry'));
const VoiceAdminPage          = lazy(() => import('@/pages/voice-bank/AdminEntry'));
const NotFoundPage             = lazy(() => import('@/pages/not-found'));
const PrivateTrainingPage      = lazy(() => import('@/pages/PrivateTrainingPage'));
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

function Router() {
  const [location] = useLocation();
  return (
    <>
      <ScrollToTop />
      <RouteLoadErrorBoundary resetKey={location}>
      <Suspense fallback={<RouteLoadingState />}>
      <Switch>
        {/* Student page: email-code sign-in + my courses. Old sign-in links land here too. */}
        <Route path="/student" component={StudentPage} />
        <Route path="/sign-in/*?" component={() => <Redirect to="/student" />} />
        <Route path="/sign-up/*?" component={() => <Redirect to="/student" />} />
        <Route path="/" component={Home} />

        {/* Course detail pages */}
        <Route path="/courses/voiceover"        component={CourseVoiceoverPage} />
        {/* One page per course: the basics URL was a copy of /courses/voiceover. */}
        <Route path="/courses/voiceover-basics" component={() => <Redirect to="/courses/voiceover" />} />
        {/* One page per course: the live basics are a mode of /courses/voiceover. */}
        <Route path="/courses/voiceover-live"   component={() => <Redirect to="/courses/voiceover?mode=live" />} />
        <Route path="/courses/voiceover-advanced" component={CourseVoiceoverAdvancedPage} />
        <Route path="/courses/presenter"        component={CoursePresenterPage} />
        <Route path="/courses/arabic-language"  component={CourseArabicLanguagePage} />
        <Route path="/courses/public-speaking"  component={NotFoundPage} />

        {/* Masterclass pages — new canonical routes */}
        <Route path="/masterclass-elam"    component={MasarElamiPage} />
        <Route path="/masterclass-voice"   component={MasarSotiPage} />
        <Route path="/masterclass-khataba" component={NotFoundPage} />

        {/* Client-side 301 redirects from old paths */}
        <Route path="/masar-elami"    component={() => <Redirect to="/masterclass-elam" />} />
        <Route path="/masar-soti"     component={() => <Redirect to="/masterclass-voice" />} />
        <Route path="/masar-khataba"  component={() => <Redirect to="/masterclass-khataba" />} />

        {/* Checkout & admin */}
        <Route path="/checkout/success"         component={CheckoutSuccessPage} />
        <Route path="/checkout"                 component={CheckoutPage} />
        <Route path="/admin/orders"             component={() => <Redirect to="/admin" />} />
        <Route path="/admin"                    component={AdminDashboard} />

        {/* Community & Resources */}
        <Route path="/student-work/admin"      component={VoiceAdminPage} />
        <Route path="/student-work"            component={VoicesPage} />
        {/* The page used to be called the voice bank, at /voices. */}
        <Route path="/voices/admin"            component={() => <Redirect to="/student-work/admin" />} />
        <Route path="/voices"                  component={() => <Redirect to="/student-work" />} />
        <Route path="/graduation-projects/*?"  component={() => <Redirect to="/student-work" />} />
        <Route path="/private-training"         component={PrivateTrainingPage} />
        <Route path="/events"                   component={EventsPage} />
        <Route path="/trainers/:slug"           component={TrainerDetailPage} />
        <Route path="/trainers"                 component={TrainersPage} />
        <Route path="/blog/:slug"               component={BlogPostPage} />
        <Route path="/blog"                     component={BlogIndexPage} />

        {/* Utility */}
        <Route path="/voice-test"               component={VoiceTestPage} />
        <Route path="/privacy-policy"           component={PrivacyPolicyPage} />
        <Route path="/terms"                    component={TermsPage} />
        <Route path="/refund-policy"            component={RefundPolicyPage} />
        {/* /cookies removed — Cookie Policy page deleted */}
        <Route path="/apply/voice-talent"       component={ApplyVoiceTalentPage} />
        <Route path="/apply/trainer"            component={ApplyTrainerPage} />

        {/* 301-equivalent client redirect from old /kaseet-academy/ prefix */}
        <Route path="/voiceover" component={() => <Redirect to="/courses/voiceover" />} />
        <Route path="/kaseet-academy/voiceover" component={() => <Redirect to="/courses/voiceover" />} />
        <Route path="/kaseet-academy" component={() => <Redirect to="/" />} />
        <Route path="/kaseet-academy/:rest*" component={() => <Redirect to="/" />} />

        {/* Catch-all dynamic course page (must be after explicit course routes) */}
        <Route path="/courses/masar-soti"  component={() => <Redirect to="/masterclass-voice" />} />
        <Route path="/courses/masar-elami" component={() => <Redirect to="/masterclass-elam" />} />
        <Route path="/courses/:slug" component={GenericCoursePage} />

        {/* 404 */}
        <Route component={NotFoundPage} />
      </Switch>
      </Suspense>
      </RouteLoadErrorBoundary>
    </>
  );
}

/** Hide the public site navbar on the full-screen admin pages (incl. /student-work/admin). */
function ChromeAwareNavbar() {
  const [location] = useLocation();
  if (location.startsWith('/admin') || location.startsWith('/student-work/')) return null;
  // Checkout: nothing to wander off to while paying — the page has its own slim bar.
  if (location === '/checkout') return null;
  return <Navbar />;
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <LanguageProvider>
      <ThemeProvider>
      <CurrencyProvider>
        <ChromeAwareNavbar />
        <Router />
      </CurrencyProvider>
      </ThemeProvider>
      </LanguageProvider>
    </WouterRouter>
  );
}

export default App;
