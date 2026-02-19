import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    Users,
    User,
    UserCheck,
    Calculator,
    LogOut,
    Search,
    Bell,
    HelpCircle,
    Menu,
    X,
    Briefcase,
    FileText,
    Settings,
    Shield,
    Calendar,
    BarChart,
    ChevronDown,
    ChevronRight
} from 'lucide-react';

import { AuthService, AttendanceService } from '../services/api';

const Sidebar = ({ isMobileOpen, onClose }) => {
    const location = useLocation();
    const user = AuthService.getCurrentUser();
    const [showReportsSub, setShowReportsSub] = useState(false);

    // Default to empty array if no user/perms
    const perms = user?.permissions || [];
    const isAdmin = user?.role === 'admin' || (Array.isArray(perms) && perms.includes('*'));

    const hasPerm = (required) => {
        if (!required) return true;
        if (isAdmin) return true;
        return Array.isArray(perms) && perms.includes(required);
    };

    const mainItems = [
        { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} />, perm: 'dashboard_view' },
        { path: '/leads', label: 'CRM / Leads', icon: <Users size={18} />, perm: 'leads_view' },

        { path: '/in-out', label: 'In-Out / Register', icon: <Briefcase size={18} />, perm: 'attendance_view' },
        { path: '/attendance', label: 'Attendance', icon: <Calendar size={18} />, perm: 'attendance_view' },
        { path: '/accounts', label: 'Finance / Accounts', icon: <Calculator size={18} />, perm: 'accounts_view' },
    ].filter(item => hasPerm(item.perm));

    const reportsSubMenu = [
        { path: '/reports', label: 'Overview' },
        { path: '/reports/leads', label: 'Applications Report' },
        { path: '/reports/financial', label: 'Financial Report' },
        { path: '/reports/staff', label: 'Staff Report' },
        { path: '/reports/attendance', label: 'Attendance Report' }
    ];

    const canViewSettings = hasPerm('roles_manage') ||
        hasPerm('users_view') ||
        hasPerm('users_create') ||
        hasPerm('users_edit') ||
        hasPerm('users_delete') ||
        hasPerm('users_manage'); // Legacy support

    const adminItems = [
        { path: '/settings', label: 'Role & Users', icon: <Shield size={18} />, show: canViewSettings },
    ].filter(item => item.show);

    // Check if current path is in reports submenu
    const isReportsActive = location.pathname.startsWith('/reports');

    // Auto-expand if on a reports page
    useEffect(() => {
        if (isReportsActive) {
            setShowReportsSub(true);
        }
    }, [isReportsActive]);

    return (
        <div className={`sidebar ${isMobileOpen ? 'mobile-open' : ''}`}>
            <div className="sidebar-header">
                <div className="brand-logo">
                    <div style={{ width: 32, height: 32, background: 'var(--primary)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>V</div>
                    <span>VYISEMAN</span>
                </div>
            </div>

            <div style={{ padding: '16px 16px 0' }}>
                <div className="search-bar" style={{ width: '100%', marginBottom: 10 }}>
                    <Search size={16} color="var(--text-muted)" />
                    <input type="text" placeholder="Search" className="search-input" />
                </div>
            </div>

            <nav className="sidebar-nav">
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, paddingLeft: 12 }}>MAIN MENU</div>
                {mainItems.map((item) => (
                    <Link
                        key={item.path}
                        to={item.path}
                        className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
                    >
                        <span className="nav-icon">{item.icon}</span>
                        {item.label}
                    </Link>
                ))}

                {/* Reports with Submenu */}
                {hasPerm('dashboard_view') && (
                    <>
                        <div
                            className={`nav-item ${isReportsActive ? 'active' : ''}`}
                            onClick={() => setShowReportsSub(!showReportsSub)}
                            style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <span className="nav-icon"><BarChart size={18} /></span>
                                Reports
                            </div>
                            {showReportsSub ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                        </div>

                        {showReportsSub && (
                            <div style={{ paddingLeft: 20 }}>
                                {reportsSubMenu.map(sub => (
                                    <Link
                                        key={sub.path}
                                        to={sub.path}
                                        className={`nav-item ${location.pathname === sub.path ? 'active' : ''}`}
                                        style={{ fontSize: 13, padding: '8px 12px' }}
                                    >
                                        {sub.label}
                                    </Link>
                                ))}
                            </div>
                        )}
                    </>
                )}

                {adminItems.length > 0 && (
                    <>
                        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, paddingLeft: 12, marginTop: 20 }}>ADMINISTRATION</div>
                        {adminItems.map((item) => (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
                            >
                                <span className="nav-icon">{item.icon}</span>
                                {item.label}
                            </Link>
                        ))}
                    </>
                )}
            </nav>

            <div style={{ padding: 16, borderTop: '1px solid var(--border)' }}>
                <Link to="/profile" className={`nav-item ${location.pathname === '/profile' ? 'active' : ''}`} style={{ marginBottom: 5 }}>
                    <span className="nav-icon"><User size={18} /></span>
                    My Profile
                </Link>
                <div className="nav-item" style={{ cursor: 'pointer', color: 'var(--color-danger)' }} onClick={() => { AuthService.logout(); window.location.href = '/login'; }}>
                    <span className="nav-icon"><LogOut size={18} /></span>
                    Logout
                </div>
            </div>
        </div>
    );
};

const Topbar = ({ onMenuToggle }) => {
    const [status, setStatus] = useState('Offline');
    const navigate = useNavigate();

    useEffect(() => {
        AttendanceService.getToday().then(res => {
            if (res.data) setStatus(res.data.currentStatus || 'Offline');
        }).catch(() => { });
    }, []);

    const handleStatusChange = async (e) => {
        const newStatus = e.target.value;
        try {
            await AttendanceService.action({ action: 'STATUS_CHANGE', status: newStatus });
            setStatus(newStatus);
        } catch (error) {
            console.error("Status change failed", error);
        }
    };

    return (
        <div className="topbar">
            {/* Left Section: Menu Toggle + Title */}
            <div className="topbar-left">
                <button className="mobile-menu-btn" onClick={onMenuToggle}>
                    <Menu size={24} />
                </button>
            </div>

            {/* Right Section: Actions */}
            <div className="topbar-right">
                {/* Status Dropdown - Compact on mobile */}
                <div className="status-dropdown">
                    <div className={`status-dot ${status.toLowerCase()}`}></div>
                    <select
                        value={status}
                        onChange={handleStatusChange}
                        className="status-select"
                    >
                        <option value="Working">Working</option>
                        <option value="Lunch">Lunch Break</option>
                        <option value="Meeting">Meeting</option>
                    </select>
                </div>

                <div className="search-bar">
                    <Search size={18} color="var(--text-muted)" />
                    <input type="text" placeholder="Search..." className="search-input" />
                </div>

                <div className="user-actions">
                    <div className="divider-vertical hide-mobile"></div>
                    <span className="brand-text hide-mobile">VYISE INNOVATIONS</span>
                    <button className="whats-new-btn hide-mobile">What's New</button>

                    <div className="icon-btn hide-mobile">
                        <HelpCircle size={20} color="var(--text-muted)" />
                    </div>

                    <div className="icon-btn">
                        <Bell size={20} color="var(--text-muted)" />
                        <span className="notification-dot"></span>
                    </div>

                    <div className="user-avatar">
                        A
                    </div>
                </div>
            </div>
        </div>
    );
};

const Layout = ({ children }) => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const lastActivityRef = useRef(Date.now());
    const navigate = useNavigate();

    const toggleMobileMenu = () => {
        setIsMobileMenuOpen(!isMobileMenuOpen);
    };

    const closeMobileMenu = () => {
        setIsMobileMenuOpen(false);
    };

    useEffect(() => {
        const handleActivity = () => {
            lastActivityRef.current = Date.now();
        };

        window.addEventListener('mousemove', handleActivity);
        window.addEventListener('keypress', handleActivity);
        window.addEventListener('click', handleActivity);

        const interval = setInterval(() => {
            // 3 minutes = 3 * 60 * 1000 = 180000
            if (Date.now() - lastActivityRef.current > 180000) {
                console.log("User Idle - Logging out");
                AttendanceService.action({ action: 'CHECK_OUT' }).finally(() => {
                    AuthService.logout();
                    navigate('/login');
                });
            }
        }, 10000); // Check every 10s

        return () => {
            window.removeEventListener('mousemove', handleActivity);
            window.removeEventListener('keypress', handleActivity);
            window.removeEventListener('click', handleActivity);
            clearInterval(interval);
        };
    }, [navigate]);

    return (
        <div className="app-container">
            {/* Mobile Overlay */}
            <div
                className={`mobile-overlay ${isMobileMenuOpen ? 'active' : ''}`}
                onClick={closeMobileMenu}
            ></div>

            <Sidebar isMobileOpen={isMobileMenuOpen} onClose={closeMobileMenu} />
            <div className="main-wrapper">
                <Topbar onMenuToggle={toggleMobileMenu} />
                <main className="content-area">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default Layout;
