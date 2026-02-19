import React, { useState } from 'react';
import Layout from '../components/Layout';
import { AuthService } from '../services/api';

const Profile = () => {
    const user = AuthService.getCurrentUser();
    const [passwordForm, setPasswordForm] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [message, setMessage] = useState({ type: '', text: '' });
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setPasswordForm({ ...passwordForm, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage({ type: '', text: '' });

        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            setMessage({ type: 'error', text: "New passwords don't match" });
            return;
        }

        if (passwordForm.newPassword.length < 6) {
            setMessage({ type: 'error', text: "Password must be at least 6 characters" });
            return;
        }

        setLoading(true);
        try {
            await AuthService.changePassword({
                currentPassword: passwordForm.currentPassword,
                newPassword: passwordForm.newPassword
            });
            setMessage({ type: 'success', text: "Password changed successfully!" });
            setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (error) {
            setMessage({ type: 'error', text: error.response?.data?.message || "Failed to change password" });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Layout>
            <div style={{ padding: '20px', maxWidth: 600, margin: '0 auto' }}>
                <h2 style={{ marginBottom: 20 }}>My Profile</h2>

                <div className="glass-panel" style={{ padding: 25, marginBottom: 20 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 20 }}>
                        <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 'bold' }}>
                            {user?.name?.charAt(0) || 'U'}
                        </div>
                        <div>
                            <h3 style={{ margin: 0 }}>{user?.name}</h3>
                            <p style={{ margin: 0, color: 'var(--text-muted)' }}>{user?.email}</p>
                            <span style={{ display: 'inline-block', marginTop: 5, background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: 4, fontSize: 12 }}>
                                {user?.role}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="glass-panel" style={{ padding: 25 }}>
                    <h3 style={{ marginBottom: 20 }}>Change Password</h3>

                    {message.text && (
                        <div style={{
                            padding: '10px 15px',
                            borderRadius: 6,
                            marginBottom: 20,
                            background: message.type === 'error' ? '#fee2e2' : '#dcfce7',
                            color: message.type === 'error' ? '#991b1b' : '#166534',
                            border: `1px solid ${message.type === 'error' ? '#fecaca' : '#bbf7d0'}`
                        }}>
                            {message.text}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div style={{ marginBottom: 15 }}>
                            <label style={{ display: 'block', fontSize: 14, marginBottom: 5, fontWeight: 500 }}>Current Password</label>
                            <input
                                type="password"
                                name="currentPassword"
                                className="input-field"
                                value={passwordForm.currentPassword}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div style={{ marginBottom: 15 }}>
                            <label style={{ display: 'block', fontSize: 14, marginBottom: 5, fontWeight: 500 }}>New Password</label>
                            <input
                                type="password"
                                name="newPassword"
                                className="input-field"
                                value={passwordForm.newPassword}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div style={{ marginBottom: 20 }}>
                            <label style={{ display: 'block', fontSize: 14, marginBottom: 5, fontWeight: 500 }}>Confirm New Password</label>
                            <input
                                type="password"
                                name="confirmPassword"
                                className="input-field"
                                value={passwordForm.confirmPassword}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <button type="submit" className="btn-primary" disabled={loading}>
                                {loading ? 'Updating...' : 'Update Password'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </Layout>
    );
};

export default Profile;
