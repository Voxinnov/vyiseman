import React, { useState, useEffect } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { AuthService, AttendanceService, OrganizationService } from '../services/api';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [organization, setOrganization] = useState(null);

    useEffect(() => {
        OrganizationService.getPublic().then(res => {
            setOrganization(res.data);
        }).catch(() => { });
    }, []);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            await AuthService.login(email, password);
            try {
                await AttendanceService.action({ action: 'CHECK_IN', status: 'Working' });
            } catch (e) { console.error("Auto Check-in failed", e); }

            // Smart Redirect: Find first permitted page
            const user = AuthService.getCurrentUser();
            const perms = user?.permissions || [];
            const isAdmin = user?.role?.toLowerCase() === 'admin' || perms.includes('*');

            let targetPath = '/profile'; // Absolute fallback

            if (isAdmin || perms.includes('dashboard_view')) {
                targetPath = '/dashboard';
            } else if (perms.includes('leads_view')) {
                targetPath = '/leads';
            } else if (perms.includes('students_view')) {
                targetPath = '/students';
            } else if (perms.includes('chat_view')) {
                targetPath = '/chat';
            } else if (perms.includes('attendance_view')) {
                targetPath = '/attendance';
            }

            window.location.href = targetPath;
        } catch (err) {
            console.error("Login failed", err);
            if (err.response && err.response.status === 401) {
                setError("Invalid password or email.");
            } else if (err.response && err.response.status === 404) {
                setError("User not found.");
            } else if (err.code === "ERR_NETWORK") {
                setError("Cannot connect to server. Is backend running?");
            } else {
                setError("Login failed. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', width: '100%', background: '#F3F4F6' }}>
            <div className="card" style={{ padding: '40px', width: '400px', background: 'white' }}>
                <div style={{ textAlign: 'center', marginBottom: 30 }}>
                    <img 
                        src="/vyiseman-logo.png" 
                        alt="VYISEMAN Logo" 
                        style={{ maxWidth: '240px', maxHeight: '100px', marginBottom: 16, objectFit: 'contain' }} 
                    />
                    <p style={{ color: '#6B7280', marginTop: 8 }}>Sign in to your account</p>
                </div>

                {error && (
                    <div style={{ background: '#FEE2E2', color: '#B91C1C', padding: '10px', borderRadius: '6px', marginBottom: '20px', fontSize: '14px' }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: 8, fontSize: 14, fontWeight: 500, color: '#374151' }}>Email Address</label>
                        <input
                            type="email"
                            placeholder="your@email.com"
                            className="input-field"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: 8, fontSize: 14, fontWeight: 500, color: '#374151' }}>Password</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder="••••••••"
                                className="input-field"
                                style={{ width: '100%', paddingRight: '45px' }}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                style={{
                                    position: 'absolute',
                                    right: '12px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: '#6B7280',
                                    display: 'flex',
                                    alignItems: 'center',
                                    padding: '4px'
                                }}
                            >
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                    </div>

                    <button type="submit" className="btn-primary" style={{ width: '100%', padding: '12px' }} disabled={loading}>
                        {loading ? 'Signing in...' : 'Sign In'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Login;
