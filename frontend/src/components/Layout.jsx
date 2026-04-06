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
    ChevronRight,
    Landmark,
    MessageSquare,
    Building2,
    BookOpen,
    CheckCircle2,
    Wallet
} from 'lucide-react';

import { AuthService, AttendanceService, OrganizationService } from '../services/api';
import { useOrganization } from '../context/OrganizationContext';


const Sidebar = ({ isMobileOpen, onClose, organization }) => {
    const location = useLocation();
    const user = AuthService.getCurrentUser();
    const [showReportsSub, setShowReportsSub] = useState(false);
    const [showAccountsSub, setShowAccountsSub] = useState(false);
    const [showAdminSub, setShowAdminSub] = useState(false);

    // Default to empty array if no user/perms
    const perms = user?.permissions || [];
    const isAdmin = user?.role?.toLowerCase() === 'admin' || (Array.isArray(perms) && perms.includes('*'));

    const isSuperAdmin = AuthService.isSuperAdmin();

    const hasPerm = (required) => {
        if (!required) return true;
        if (isSuperAdmin) return true; // Super admin has all permissions
        if (isAdmin) return true;
        return Array.isArray(perms) && perms.includes(required);
    };

    const mainItems = [
        { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} />, perm: 'dashboard_view' },
        { path: '/super-admin', label: 'Super Admin Panel', icon: <Shield size={18} />, show: isSuperAdmin },
        { path: '/leads', label: 'Leads', icon: <Users size={18} />, perm: 'leads_view' },
        { path: '/students', label: 'Students', icon: <UserCheck size={18} />, perm: 'students_view' },
        { path: '/chat', label: 'Chat', icon: <MessageSquare size={18} />, perm: 'chat_view' },
        { path: '/in-out', label: 'In-Out / Register', icon: <Briefcase size={18} />, perm: 'inout_view' },
        { path: '/attendance', label: 'Attendance', icon: <Calendar size={18} />, perm: 'attendance_view' },
    ].filter(item => {
        if (item.show !== undefined) return item.show;
        return hasPerm(item.perm);
    });

    const accountsSubMenu = [
        { path: '/accounts', label: 'Overview', perm: 'accounts_overview_view' },
        { path: '/vouchers', label: 'Vouchers', perm: 'accounts_vouchers_view' },
        { path: '/journal', label: 'Day Book', perm: 'accounts_daybook_view' },
        { path: '/ledgers', label: 'Ledger', perm: 'accounts_ledger_view' }
    ].filter(item => hasPerm(item.perm));

    const reportsSubMenu = [
        { path: '/reports', label: 'Overview', perm: 'reports_overview_view' },
        { path: '/reports/leads', label: 'Applications Report', perm: 'reports_leads_view' },
        { path: '/reports/financial', label: 'Financial Report', perm: 'reports_financial_view' },
        { path: '/reports/staff', label: 'Staff Report', perm: 'reports_staff_list' },
        { path: '/reports/attendance', label: 'Attendance Report', perm: 'reports_attendance_view' }
    ].filter(item => hasPerm(item.perm));

    const canViewSettings = hasPerm('roles_manage') ||
        hasPerm('users_view') ||
        hasPerm('users_create');

    const adminItems = [
        { path: '/cash', label: 'Cash', icon: <Wallet size={18} />, show: isAdmin || hasPerm('cash_view') },
        { path: '/banks', label: 'Banks', icon: <Landmark size={18} />, show: isAdmin || hasPerm('banks_view') },
        { path: '/courses', label: 'Courses', icon: <BookOpen size={18} />, show: isAdmin || hasPerm('courses_view') },
        { path: '/statuses', label: 'Status', icon: <CheckCircle2 size={18} />, show: canViewSettings },
        { path: '/settings', label: 'Role & Users', icon: <Shield size={18} />, show: canViewSettings },
        { path: '/organization-settings', label: 'Organization', icon: <Building2 size={18} />, show: isAdmin },
    ].filter(item => item.show);

    // Check if current path is in reports submenu
    const isReportsActive = location.pathname.startsWith('/reports');
    const isAccountsActive = ['/accounts', '/vouchers', '/journal', '/ledgers'].includes(location.pathname);
    const isAdminActive = ['/cash', '/banks', '/courses', '/statuses', '/settings', '/organization-settings'].includes(location.pathname);

    // Auto-expand if on a reports page
    useEffect(() => {
        if (isReportsActive) {
            setShowReportsSub(true);
        }
    }, [isReportsActive]);

    useEffect(() => {
        if (isAccountsActive) {
            setShowAccountsSub(true);
        }
    }, [isAccountsActive]);

    useEffect(() => {
        if (isAdminActive) {
            setShowAdminSub(true);
        }
    }, [isAdminActive]);

    return (
        <div className={`sidebar ${isMobileOpen ? 'mobile-open' : ''}`}>
            <div className="sidebar-header" style={{ justifyContent: 'center' }}>
                <div className="brand-logo" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img 
                        src={organization?.logo ? `/api${organization.logo}` : '/vyiseman-logo.png'} 
                        alt="Logo" 
                        style={{ maxWidth: '100%', maxHeight: '50px', objectFit: 'contain' }} 
                    />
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

                {/* Accounts with Submenu */}
                {accountsSubMenu.length > 0 && (
                    <>
                        <div
                            className={`nav-item ${isAccountsActive ? 'active' : ''}`}
                            onClick={() => setShowAccountsSub(!showAccountsSub)}
                            style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <span className="nav-icon"><Calculator size={18} /></span>
                                Accounts
                            </div>
                            {showAccountsSub ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                        </div>

                        {showAccountsSub && (
                            <div style={{ paddingLeft: 20 }}>
                                {accountsSubMenu.map(sub => (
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

                {/* Reports with Submenu */}
                {reportsSubMenu.length > 0 && (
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

                {/* Administration with Submenu */}
                {adminItems.length > 0 && (
                    <>
                        <div
                            className={`nav-item ${isAdminActive ? 'active' : ''}`}
                            onClick={() => setShowAdminSub(!showAdminSub)}
                            style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 20 }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <span className="nav-icon"><Settings size={18} /></span>
                                Administration
                            </div>
                            {showAdminSub ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                        </div>

                        {showAdminSub && (
                            <div style={{ paddingLeft: 20 }}>
                                {adminItems.map(sub => (
                                    <Link
                                        key={sub.path}
                                        to={sub.path}
                                        className={`nav-item ${location.pathname === sub.path ? 'active' : ''}`}
                                        style={{ fontSize: 13, padding: '8px 12px' }}
                                    >
                                        <span className="nav-icon" style={{marginRight: 8}}>{sub.icon}</span>
                                        {sub.label}
                                    </Link>
                                ))}
                            </div>
                        )}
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

const Topbar = ({ onMenuToggle, organization }) => {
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
                <div className="status-dropdown hide-mobile">
                    <div className={`status-dot ${status.toLowerCase()}`}></div>
                    <select
                        value={status}
                        onChange={handleStatusChange}
                        className="status-select"
                    >
                        <option value="Working">Working</option>
                        <option value="Lunch">Break</option>
                        <option value="Meeting">Meeting</option>
                    </select>
                </div>

                <div className="search-bar hide-mobile">
                    <Search size={18} color="var(--text-muted)" />
                    <input type="text" placeholder="Search..." className="search-input" />
                </div>

                <div className="user-actions">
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

const Footer = () => {
    return (
        <footer className="main-footer">
            <div className="footer-content">
                <span>Powered by <span className="highlight">VOXINNOV</span> & Managed By <span className="highlight">VYISE INNOVATIONS</span></span>
            </div>
        </footer>
    );
};

const Layout = ({ children }) => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { organization } = useOrganization();
    const lastActivityRef = useRef(Date.now());
    const navigate = useNavigate();

    const toggleMobileMenu = () => {
        setIsMobileMenuOpen(!isMobileMenuOpen);
    };

    const closeMobileMenu = () => {
        setIsMobileMenuOpen(false);
    };

    useEffect(() => {
        if (organization) {
            document.title = organization.name || 'VYISEMAN';
            const link = document.querySelector("link[rel~='icon']");
            if (link) {
                link.href = organization.logo ? `/api${organization.logo}` : '/vyiseman-logo.png';
            }
        }
    }, [organization]);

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

            <Sidebar isMobileOpen={isMobileMenuOpen} onClose={closeMobileMenu} organization={organization} />
            <div className="main-wrapper">
                <Topbar onMenuToggle={toggleMobileMenu} organization={organization} />
                <main className="content-area">
                    {children}
                </main>
            </div>
            <Footer />
        </div>
    );
};

export default Layout;
