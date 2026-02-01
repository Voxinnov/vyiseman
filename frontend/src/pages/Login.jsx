import React, { useState } from 'react';
import { AuthService, AttendanceService } from '../services/api';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            await AuthService.login(email, password);
            try {
                await AttendanceService.action({ action: 'CHECK_IN', status: 'Working' });
            } catch (e) { console.error("Auto Check-in failed", e); }
            window.location.href = '/dashboard';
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
                    <div style={{ width: 48, height: 48, background: '#3B82F6', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 24, margin: '0 auto 16px' }}>V</div>
                    <h2 style={{ margin: 0, fontSize: 24, color: '#111827' }}>VYISEMAN</h2>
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
                            placeholder="admin@vyiseman.com"
                            className="input-field"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: 8, fontSize: 14, fontWeight: 500, color: '#374151' }}>Password</label>
                        <input
                            type="password"
                            placeholder="••••••••"
                            className="input-field"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button type="submit" className="btn-primary" style={{ width: '100%', padding: '12px' }} disabled={loading}>
                        {loading ? 'Signing in...' : 'Sign In'}
                    </button>
                </form>

                <div style={{ marginTop: 20, textAlign: 'center', fontSize: 13, color: '#6B7280' }}>
                    <p>Default Admin: <strong>admin@vyiseman.com</strong> / <strong>admin123</strong></p>
                    <p>(Run <code>node seed.js</code> in backend if failing)</p>
                </div>
            </div>
        </div>
    );
};

export default Login;
