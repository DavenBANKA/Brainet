import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    Building2,
    TrendingUp,
    BarChart3,
    LogOut,
    Search,
    ChevronRight,
    Users,
    Share2,
    GraduationCap,
    ShieldAlert,
    UserCog,
    Bell,
    Activity,
    MonitorPlay
} from 'lucide-react';
import './Layout.css';

const Layout = () => {
    const navigate = useNavigate();
    const admin = JSON.parse(localStorage.getItem('admin') || '{}');

    const handleLogout = () => {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin');
        navigate('/login');
    };

    const menuItems = [
        { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
        { path: '/organizations', icon: Building2, label: 'Institutions' },
        { path: '/revenue', icon: TrendingUp, label: 'Finance' },
        { path: '/analytics/users', icon: Users, label: 'Audience' },
        { path: '/analytics/social', icon: Share2, label: 'Social' },
        { path: '/analytics/courses', icon: GraduationCap, label: 'Académie' },
        { path: '/moderation', icon: ShieldAlert, label: 'Sécurité' },
        { path: '/team', icon: UserCog, label: 'Équipe' },
        { path: '/announcements', icon: Bell, label: 'Annonces' },
        { path: '/flux', icon: Activity, label: 'Flux Live' },
        { path: '/live', icon: MonitorPlay, label: 'Compteur', external: true }
    ];

    const getInitials = (name) => {
        if (!name) return 'A';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
    };

    return (
        <div className="admin-layout-wrapper">
            <header className="fb-top-nav">
                <div className="nav-container-elite">
                    <div className="nav-left">
                        <div className="nav-logo" onClick={() => navigate('/')}>
                            <img
                                src={`${import.meta.env.BASE_URL}blo.png`}
                                alt="Brainet"
                                className="nav-logo-img"
                                decoding="async"
                            />
                        </div>
                    </div>

                    <nav className="nav-center">
                        {menuItems.map((item) => (
                            item.external ? (
                                <a
                                    key={item.path}
                                    href={`${import.meta.env.BASE_URL}live`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="nav-link-elite"
                                    title="Ouvrir le compteur public dans un nouvel onglet"
                                >
                                    <div className="nav-icon-wrapper">
                                        <item.icon size={24} />
                                    </div>
                                    <span className="nav-label">{item.label}</span>
                                    <div className="active-indicator"></div>
                                </a>
                            ) : (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    className={({ isActive }) => `nav-link-elite ${isActive ? 'active' : ''}`}
                                    end={item.path === '/'}
                                >
                                    <div className="nav-icon-wrapper">
                                        <item.icon size={24} />
                                    </div>
                                    <span className="nav-label">{item.label}</span>
                                    <div className="active-indicator"></div>
                                </NavLink>
                            )
                        ))}
                    </nav>

                    <div className="nav-right">
                        <div className="nav-profile-trigger" onClick={() => navigate('/settings')}>
                            <div className="nav-avatar-mini">
                                {getInitials(admin.name)}
                            </div>
                            <div className="nav-profile-meta">
                                <span style={{ fontSize: '0.72rem', fontWeight: 700 }}>Admin</span>
                                <ChevronRight size={12} />
                            </div>
                        </div>
                        <div style={{ width: '1px', height: '32px', background: 'var(--border-pro)', margin: '0 8px' }}></div>
                        <button className="nav-logout-minimal" onClick={handleLogout} title="Déconnexion">
                            <LogOut size={20} />
                        </button>
                    </div>
                </div>
            </header>

            <main className="admin-main">
                <div className="page-content-wrapper">
                    <Outlet />
                </div>
            </main>
        </div>
    );
};

export default Layout;
