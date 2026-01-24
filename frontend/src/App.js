import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import PendingApproval from './pages/PendingApproval';
import ChooseCourse from './pages/ChooseCourse';
import Dashboard from './pages/Dashboard';
import MyCourses from './pages/MyCourses';
import CourseOverview from './pages/CourseOverview';
import ModuleDetail from './pages/ModuleDetail';
import StepDetail from './pages/StepDetail';
import CourseTypes from './pages/CourseTypes';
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
import DashboardLayout from './components/DashboardLayout';
import OrganizationRegister from './pages/organization/OrganizationRegister';
import OrganizationLogin from './pages/organization/OrganizationLogin';
import OrganizationLayout from './components/OrganizationLayout';
import OrganizationDashboard from './pages/organization/OrganizationDashboard';
import OrganizationStudents from './pages/organization/OrganizationStudents';
import OrganizationProfile from './pages/organization/OrganizationProfile';

// Route protégée
const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" />;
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

    // Écouter les changements de préférence système pour le mode auto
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
    <AuthProvider>
      <Router>
        <Routes>
          {/* Page d'accueil publique */}
          <Route path="/" element={<LandingPage />} />
          
          {/* Routes publiques */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/pending-approval" element={<PendingApproval />} />
          <Route path="/choose-course" element={<ChooseCourse />} />
          
          {/* Pages Solutions */}
          <Route path="/vision" element={<Vision />} />
          <Route path="/mission" element={<Mission />} />
          <Route path="/values" element={<Values />} />
          <Route path="/team" element={<Team />} />
          
          {/* Pages Info */}
          <Route path="/about" element={<About />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/help-center" element={<HelpCenter />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/status" element={<Status />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          
          {/* Organization Routes */}
          <Route path="/organization/register" element={<OrganizationRegister />} />
          <Route path="/organization/login" element={<OrganizationLogin />} />
          <Route path="/organization/pending-approval" element={<PendingApproval />} />
          <Route path="/organization" element={<OrganizationLayout />}>
            <Route path="dashboard" element={<OrganizationDashboard />} />
            <Route path="students" element={<OrganizationStudents />} />
            <Route path="profile" element={<OrganizationProfile />} />
          </Route>
          
          {/* Certificate Page (Protected) */}
          <Route 
            path="/certificate/:enrollmentId" 
            element={
              <ProtectedRoute>
                <Certificate />
              </ProtectedRoute>
            } 
          />

          {/* Routes protégées avec layout */}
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
            <Route path="course-types" element={<CourseTypes />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
