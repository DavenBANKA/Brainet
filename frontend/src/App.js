import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import Login from './pages/Login';
import Register from './pages/Register';
import PendingApproval from './pages/PendingApproval';
import Dashboard from './pages/Dashboard';
import LandingPage from './pages/LandingPage';
import SearchPage from './pages/SearchPage';
import CreatePostPage from './pages/CreatePostPage';
import CreatePostMentionsPage from './pages/CreatePostMentionsPage';
import Settings from './pages/Settings';
import Info from './pages/Info';
import Vision from './pages/Vision';
import Mission from './pages/Mission';
import Values from './pages/Values';
import Team from './pages/Team';
import About from './pages/About';
import Blog from './pages/Blog';
import Careers from './pages/Careers';
import HelpCenter from './pages/HelpCenter';
import Contact from './pages/Contact';
import Status from './pages/Status';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import SolutionsEntreprises from './pages/SolutionsEntreprises';
import SolutionsIndividuels from './pages/SolutionsIndividuels';
import DashboardLayout from './components/DashboardLayout';
import AdminSpace from './pages/AdminSpace';
import OrganizationRegister from './pages/organization/OrganizationRegister';
import Accessibility from './pages/Accessibility';
import CustomerSupport from './pages/CustomerSupport';
import AdPreferences from './pages/AdPreferences';
import Advertising from './pages/Advertising';




import StudentGroup from './pages/StudentGroup';
import Communities from './pages/Communities';
import PrivateGroupsPage from './pages/PrivateGroupsPage';
import ConstellationPage from './pages/ConstellationPage';
import NotificationsPage from './pages/NotificationsPage';
import MessagingPage from './pages/MessagingPage';
import CalendarPage from './pages/CalendarPage';
import FavoritesPage from './pages/FavoritesPage';
import FeedbackPage from './pages/FeedbackPage';
import FollowingPage from './pages/FollowingPage';
import HelpCenterInternal from './pages/HelpCenterInternal';
import PostPage from './pages/PostPage';
import AlbumPage from './pages/AlbumPage';
import LegacySocialRedirect from './components/LegacySocialRedirect';
import RequireAuth from './components/RequireAuth';
import ProfileGate from './components/ProfileGate';
import BadgesPage from './pages/BadgesPage';
import BadgesEnterprisePage from './pages/BadgesEnterprisePage';
import AccountPage from './pages/AccountPage';
import SecurityPage from './pages/SecurityPage';
import NotificationsListPage from './pages/NotificationsListPage';
import AppearancePage from './pages/AppearancePage';
import LanguagePage from './pages/LanguagePage';
import LogoutPage from './pages/LogoutPage';
import DeleteAccountPage from './pages/DeleteAccountPage';
import OnboardingGate from './components/OnboardingGate';
import Onboarding from './pages/Onboarding';
import ExplorePage from './pages/ExplorePage';


import ReelsPage from './pages/ReelsPage';
import MomentsPage from './pages/MomentsPage';
import LivePage from './pages/LivePage';
import LiveListPage from './pages/LiveListPage';
import CreateLivePage from './pages/CreateLivePage';
import SpacesPage from './pages/SpacesPage';
import CreateSpacePage from './pages/CreateSpacePage';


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
          <Route path="lives-list" element={<RequireAuth><LiveListPage /></RequireAuth>} />
          <Route path="lives/create" element={<RequireAuth><CreateLivePage /></RequireAuth>} />
          <Route path="spaces" element={<RequireAuth><SpacesPage /></RequireAuth>} />
          <Route path="spaces/create" element={<RequireAuth><CreateSpacePage /></RequireAuth>} />
          <Route path="live/:postId" element={<RequireAuth><LivePage /></RequireAuth>} />
        </Route>
      </Routes>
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
