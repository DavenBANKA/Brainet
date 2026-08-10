import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Organizations from './pages/Organizations';
import Revenue from './pages/Revenue';
import UsersAnalytics from './pages/UsersAnalytics';
import SocialAnalytics from './pages/SocialAnalytics';
import CoursesAnalytics from './pages/CoursesAnalytics';
import Moderation from './pages/Moderation';
import Team from './pages/Team';
import Settings from './pages/Settings';
import Announcements from './pages/Announcements';
import RealTimeFlux from './pages/RealTimeFlux';
import LiveCounter from './pages/LiveCounter';
import Login from './pages/Login';

// Configure Axios
axios.defaults.baseURL = '/api';
axios.interceptors.request.use(config => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('admin_token');
  if (!token) return <Navigate to="/login" replace />;
  return children;
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* Compteur public d'inscriptions (ex-app « following ») — plein écran, sans authentification */}
        <Route path="/live" element={<LiveCounter />} />

        <Route path="/" element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route index element={<Dashboard />} />
          <Route path="organizations" element={<Organizations />} />
          <Route path="revenue" element={<Revenue />} />
          <Route path="analytics/users" element={<UsersAnalytics />} />
          <Route path="analytics/social" element={<SocialAnalytics />} />
          <Route path="analytics/courses" element={<CoursesAnalytics />} />
          <Route path="moderation" element={<Moderation />} />
          <Route path="team" element={<Team />} />
          <Route path="announcements" element={<Announcements />} />
          <Route path="flux" element={<RealTimeFlux />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
