import React, { useEffect, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
const Login = React.lazy(() => import('./pages/Login'));
const Register = React.lazy(() => import('./pages/Register'));
const PendingApproval = React.lazy(() => import('./pages/PendingApproval'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const LandingPage = React.lazy(() => import('./pages/LandingPage'));
const SearchPage = React.lazy(() => import('./pages/SearchPage'));
const CreatePostPage = React.lazy(() => import('./pages/CreatePostPage'));
const CreatePostMentionsPage = React.lazy(() => import('./pages/CreatePostMentionsPage'));
const Settings = React.lazy(() => import('./pages/Settings'));
const Info = React.lazy(() => import('./pages/Info'));
const Vision = React.lazy(() => import('./pages/Vision'));
const Mission = React.lazy(() => import('./pages/Mission'));
const Values = React.lazy(() => import('./pages/Values'));
const Team = React.lazy(() => import('./pages/Team'));
const About = React.lazy(() => import('./pages/About'));
const Blog = React.lazy(() => import('./pages/Blog'));
const Careers = React.lazy(() => import('./pages/Careers'));
const HelpCenter = React.lazy(() => import('./pages/HelpCenter'));
const Contact = React.lazy(() => import('./pages/Contact'));
const Status = React.lazy(() => import('./pages/Status'));
const Privacy = React.lazy(() => import('./pages/Privacy'));
const Terms = React.lazy(() => import('./pages/Terms'));
const SolutionsEntreprises = React.lazy(() => import('./pages/SolutionsEntreprises'));
const SolutionsIndividuels = React.lazy(() => import('./pages/SolutionsIndividuels'));
import DashboardLayout from './components/DashboardLayout';
const AdminSpace = React.lazy(() => import('./pages/AdminSpace'));
const OrganizationRegister = React.lazy(() => import('./pages/organization/OrganizationRegister'));
const Accessibility = React.lazy(() => import('./pages/Accessibility'));
const CustomerSupport = React.lazy(() => import('./pages/CustomerSupport'));
const AdPreferences = React.lazy(() => import('./pages/AdPreferences'));
const Advertising = React.lazy(() => import('./pages/Advertising'));




const StudentGroup = React.lazy(() => import('./pages/StudentGroup'));
const Communities = React.lazy(() => import('./pages/Communities'));
const PrivateGroupsPage = React.lazy(() => import('./pages/PrivateGroupsPage'));
const ConstellationPage = React.lazy(() => import('./pages/ConstellationPage'));
const NotificationsPage = React.lazy(() => import('./pages/NotificationsPage'));
const MessagingPage = React.lazy(() => import('./pages/MessagingPage'));
const CalendarPage = React.lazy(() => import('./pages/CalendarPage'));
const FavoritesPage = React.lazy(() => import('./pages/FavoritesPage'));
const FeedbackPage = React.lazy(() => import('./pages/FeedbackPage'));
const FollowingPage = React.lazy(() => import('./pages/FollowingPage'));
const HelpCenterInternal = React.lazy(() => import('./pages/HelpCenterInternal'));
const PostPage = React.lazy(() => import('./pages/PostPage'));
const AlbumPage = React.lazy(() => import('./pages/AlbumPage'));
import LegacySocialRedirect from './components/LegacySocialRedirect';
import RequireAuth from './components/RequireAuth';
import ProfileGate from './components/ProfileGate';
const BadgesPage = React.lazy(() => import('./pages/BadgesPage'));
const BadgesEnterprisePage = React.lazy(() => import('./pages/BadgesEnterprisePage'));
const AccountPage = React.lazy(() => import('./pages/AccountPage'));
const SecurityPage = React.lazy(() => import('./pages/SecurityPage'));
const NotificationsListPage = React.lazy(() => import('./pages/NotificationsListPage'));
const AppearancePage = React.lazy(() => import('./pages/AppearancePage'));
const LanguagePage = React.lazy(() => import('./pages/LanguagePage'));
const LogoutPage = React.lazy(() => import('./pages/LogoutPage'));
const DeleteAccountPage = React.lazy(() => import('./pages/DeleteAccountPage'));
import OnboardingGate from './components/OnboardingGate';
const Onboarding = React.lazy(() => import('./pages/Onboarding'));
const ExplorePage = React.lazy(() => import('./pages/ExplorePage'));


const ReelsPage = React.lazy(() => import('./pages/ReelsPage'));
const MomentsPage = React.lazy(() => import('./pages/MomentsPage'));

// Route publique (redirige vers dashboard si déjà connecté pour login/register uniquement)
const PublicRoute = ({ children, redirectIfLoggedIn = true }) => {
  const { user } = useAuth();
  return (user && redirectIfLoggedIn) ? <Navigate to="/dashboard" replace /> : children;
};

/** Route racine : landing pour invités, dashboard pour connectés */
const RootRedirect = () => {
  const { user, loading } = useAuth();

  // Pendant le chargement de l'auth :
  // - Invités (pas de session Firebase) → LandingPage immédiatement (le splash est déjà caché par index.html)
  // - Connectés (session Firebase en localStorage) → null pour laisser le splash HTML visible
  if (loading) {
    const hasSession = (() => {
      try {
        for (let i = 0; i < localStorage.length; i++) {
          if ((localStorage.key(i) || '').indexOf('firebase') !== -1) return true;
        }
      } catch(e) {}
      return false;
    })();
    return hasSession ? null : <LandingPage />;
  }

  return user ? <Navigate to="/dashboard" replace /> : <LandingPage />;
};

const LEGAL_PAGE_REGEX =
  /\/(privacy|terms|accessibility|customer-support|ad-preferences|advertising|download|about|help-center|status|vision|mission|team|values|contact|blog|careers)/;

/** Fallback léger affiché pendant le chargement d'un chunk de route (lazy). */
const RouteFallback = () => (
  <div
    style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-primary, #ffffff)',
    }}
    aria-busy="true"
    aria-live="polite"
  >
    <div className="route-spinner" aria-label="Chargement…" />
  </div>
);

const MainApp = () => {
  const { loading } = useAuth();

  // Retire le splash HTML dès que l'auth est prête ou que React a pris le relais
  useEffect(() => {
    if (!loading && window.__removeSplash) {
      window.__removeSplash();
    }
  }, [loading]);

  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Suspense fallback={<RouteFallback />}>
      <Routes>
            {/* Global Entry Point */}
        <Route path="/" element={<RootRedirect />} />

        {/* Public Routes */}
        <Route path="/login" element={<PublicRoute redirectIfLoggedIn={true}><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute redirectIfLoggedIn={true}><Register /></PublicRoute>} />
        <Route path="/pending-approval" element={<PendingApproval />} />
        <Route path="/onboarding" element={<RequireAuth><Onboarding /></RequireAuth>} />

        {/* Solution Presentation Pages */}
        <Route path="/vision" element={<Vision />} />
        <Route path="/mission" element={<Mission />} />
        <Route path="/values" element={<Values />} />
        <Route path="/team" element={<Team />} />
        <Route path="/solutions/entreprises" element={<SolutionsEntreprises />} />
        <Route path="/solutions/individuels" element={<SolutionsIndividuels />} />

        {/* Info Pages */}
        <Route path="/about" element={<About />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/careers" element={<Careers />} />
        <Route path="/help-center" element={<HelpCenter />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/status" element={<Status />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/accessibility" element={<Accessibility />} />
        <Route path="/customer-support" element={<CustomerSupport />} />
        <Route path="/ad-preferences" element={<AdPreferences />} />
        <Route path="/advertising" element={<Advertising />} />

        {/* Organization Routes */}
        <Route path="/organization/register" element={<OrganizationRegister />} />
        <Route path="/organization/pending-approval" element={<PendingApproval />} />

        {/* Post Page (Public - for Open Graph meta tags) */}
        <Route path="/post/:postId" element={<PostPage />} />

        {/* Album Page */}
        <Route path="/album/:postId" element={<AlbumPage />} />

        {/* Anciennes URL publiques → fil unifié */}
        <Route path="/social/:postId" element={<LegacySocialRedirect />} />
        <Route path="/social" element={<LegacySocialRedirect />} />

        {/* Fil + navigation : accessible aux invités ; pages sensibles derrière RequireAuth */}
        <Route path="/dashboard" element={<OnboardingGate><DashboardLayout /></OnboardingGate>}>
          <Route index element={<RequireAuth><Dashboard /></RequireAuth>} />
          <Route path="search" element={<RequireAuth><SearchPage /></RequireAuth>} />
          <Route path="create-post" element={<RequireAuth><CreatePostPage /></RequireAuth>} />
          <Route path="create-post/mentions" element={<RequireAuth><CreatePostMentionsPage /></RequireAuth>} />
          <Route path="settings" element={<RequireAuth><Settings /></RequireAuth>} />
          <Route path="info" element={<RequireAuth><Info /></RequireAuth>} />
          <Route path="admin" element={<RequireAuth><AdminSpace /></RequireAuth>} />
          <Route path="group/:groupId" element={<RequireAuth><StudentGroup /></RequireAuth>} />
          <Route path="social" element={<Dashboard />} />
          <Route path="messages" element={<RequireAuth><MessagingPage /></RequireAuth>} />
          <Route path="profile" element={<ProfileGate />} />
          <Route path="profile/:userId" element={<ProfileGate />} />
          <Route path="communities" element={<RequireAuth><Communities /></RequireAuth>} />
          <Route path="private-groups" element={<RequireAuth><PrivateGroupsPage /></RequireAuth>} />
          <Route path="notifications" element={<RequireAuth><NotificationsPage /></RequireAuth>} />
          <Route path="following" element={<RequireAuth><FollowingPage /></RequireAuth>} />
          <Route path="favorites" element={<RequireAuth><FavoritesPage /></RequireAuth>} />
          <Route path="feedback" element={<RequireAuth><FeedbackPage /></RequireAuth>} />
          <Route path="help" element={<RequireAuth><HelpCenterInternal /></RequireAuth>} />
          <Route path="constellation" element={<RequireAuth><ConstellationPage /></RequireAuth>} />
          <Route path="calendar" element={<RequireAuth><CalendarPage /></RequireAuth>} />
          <Route path="badges/entreprise" element={<RequireAuth><BadgesEnterprisePage /></RequireAuth>} />
          <Route path="badges" element={<RequireAuth><BadgesPage /></RequireAuth>} />
          <Route path="rewards" element={<Navigate to="../badges" replace relative="path" />} />
          <Route path="account" element={<RequireAuth><AccountPage /></RequireAuth>} />
          <Route path="security" element={<RequireAuth><SecurityPage /></RequireAuth>} />
          <Route path="notifications-list" element={<RequireAuth><NotificationsListPage /></RequireAuth>} />
          <Route path="appearance" element={<RequireAuth><AppearancePage /></RequireAuth>} />
          <Route path="language" element={<RequireAuth><LanguagePage /></RequireAuth>} />
          <Route path="logout" element={<RequireAuth><LogoutPage /></RequireAuth>} />
          <Route path="delete-account" element={<RequireAuth><DeleteAccountPage /></RequireAuth>} />
          <Route path="explore" element={<RequireAuth><ExplorePage /></RequireAuth>} />
          <Route path="reels" element={<RequireAuth><ReelsPage /></RequireAuth>} />
          <Route path="moments" element={<RequireAuth><MomentsPage /></RequireAuth>} />
        </Route>
      </Routes>
      </Suspense>
    </Router>
  );
};

function App() {
  // Charger le thème au démarrage
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';

    const applyTheme = (theme) => {
      if (theme === 'dark') {
        document.documentElement.classList.add('dark-theme');
      } else if (theme === 'light') {
        document.documentElement.classList.remove('dark-theme');
      } else if (theme === 'auto') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (prefersDark) {
          document.documentElement.classList.add('dark-theme');
        } else {
          document.documentElement.classList.remove('dark-theme');
        }
      }
    };

    applyTheme(savedTheme);

    if (savedTheme === 'auto') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = (e) => {
        if (e.matches) {
          document.documentElement.classList.add('dark-theme');
        } else {
          document.documentElement.classList.remove('dark-theme');
        }
      };

      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, []);

  return (
    <HelmetProvider>
      <AuthProvider>
        <LanguageProvider>
          <MainApp />
        </LanguageProvider>
      </AuthProvider>
    </HelmetProvider>
  );
}

export default App;
