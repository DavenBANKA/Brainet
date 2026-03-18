import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import PendingApproval from './pages/PendingApproval';
import ChooseCourse from './pages/ChooseCourse';
import Dashboard from './pages/Dashboard';
import MyCourses from './pages/MyCourses';
import CourseOverview from './pages/CourseOverview';
import ModuleDetail from './pages/ModuleDetail';
import StepDetail from './pages/StepDetail';
import Settings from './pages/Settings';
import Vision from './pages/Vision';
import Mission from './pages/Mission';
import Values from './pages/Values';
import Team from './pages/Team';
import Certificate from './pages/Certificate';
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
import SocialPage from './pages/SocialPage';
import RewardsPage from './pages/RewardsPage';
import Communities from './pages/Communities';
import EvaluationPage from './pages/EvaluationPage';
import Profile from './pages/Profile';
import ConstellationPage from './pages/ConstellationPage';
import PrivateGroups from './pages/PrivateGroups';
import NotificationsPage from './pages/NotificationsPage';
import MessagingPage from './pages/MessagingPage';
import CalendarPage from './pages/CalendarPage';
import FavoritesPage from './pages/FavoritesPage';
import FeedbackPage from './pages/FeedbackPage';
import HelpCenterInternal from './pages/HelpCenterInternal';
import BadgeShop from './pages/BadgeShop';
import SplashScreen from './components/SplashScreen';
import PWAInstallPrompt from './components/PWAInstallPrompt';
import PostPage from './pages/PostPage';
import PublicSocialPage from './pages/PublicSocialPage';


// Route protégée
const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" />;
};

// Route publique (redirige vers dashboard si déjà connecté pour login/register uniquement)
const PublicRoute = ({ children, redirectIfLoggedIn = true }) => {
  const { user } = useAuth();
  return (user && redirectIfLoggedIn) ? <Navigate to="/dashboard" replace /> : children;
};

const RootRedirect = () => {
  const { user } = useAuth();
  return user ? <Navigate to="/dashboard" replace /> : <Navigate to="/social" replace />;
};

const MainApp = () => {
  const { loading } = useAuth();

  // Don't show splash screen for legal pages
  const isLegalPage = window.location.pathname.match(/\/(privacy|terms|accessibility|customer-support|ad-preferences|advertising|download|about|help-center|status|vision|mission|team|values|contact|blog|careers)/);

  if (loading && !isLegalPage) {
    return <SplashScreen />;
  }

  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <PWAInstallPrompt />
      <Routes>
        {/* Global Entry Point */}
        <Route path="/" element={<RootRedirect />} />

        {/* Public Routes */}
        <Route path="/login" element={<PublicRoute redirectIfLoggedIn={true}><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute redirectIfLoggedIn={true}><Register /></PublicRoute>} />
        <Route path="/pending-approval" element={<PendingApproval />} />
        <Route path="/choose-course" element={<ChooseCourse />} />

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
        } />

        {/* Organization Routes */}
        <Route path="/organization/register" element={<OrganizationRegister />} />
        <Route path="/organization/pending-approval" element={<PendingApproval />} />

        {/* Post Page (Public - for Open Graph meta tags) */}
        <Route path="/post/:postId" element={<PostPage />} />

        {/* Public Social Feed */}
        <Route path="/social" element={<PublicSocialPage />} />
        <Route path="/social/:postId" element={<PublicSocialPage />} />

        {/* Certificate Page (Protected) */}
        <Route
          path="/certificate/:enrollmentId"
          element={
            <ProtectedRoute>
              <Certificate />
            </ProtectedRoute>
          }
        />

        {/* Protected Student Routes with Layout */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="courses" element={<MyCourses />} />
          <Route path="course-overview" element={<CourseOverview />} />
          <Route path="module/:moduleId" element={<ModuleDetail />} />
          <Route path="module/:moduleId/step/:stepIndex" element={<StepDetail />} />
          <Route path="settings" element={<Settings />} />
          <Route path="admin" element={<AdminSpace />} />
          <Route path="group/:groupId" element={<StudentGroup />} />
          <Route path="social" element={<SocialPage />} />
          <Route path="messages" element={<MessagingPage />} />
          <Route path="profile" element={<Profile />} />
          <Route path="profile/:userId" element={<Profile />} />
          <Route path="communities" element={<Communities />} />
          <Route path="private-groups" element={<PrivateGroups />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="rewards" element={<RewardsPage />} />
          <Route path="favorites" element={<FavoritesPage />} />
          <Route path="feedback" element={<FeedbackPage />} />
          <Route path="help" element={<HelpCenterInternal />} />
          <Route path="evaluation/:enrollmentId" element={<EvaluationPage />} />
          <Route path="constellation" element={<ConstellationPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="shop" element={<BadgeShop />} />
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
        <MainApp />
      </AuthProvider>
    </HelmetProvider>
  );
}

export default App;
