import React from 'react';
import { ShieldAlert, PhoneCall } from 'lucide-react';

const SubscriptionNotice = () => {
    const query = new URLSearchParams(window.location.search);
    const message = query.get('message') || "Your subscription has expired or your account is suspended.";

    const handleLogout = () => {
        localStorage.removeItem("user");
        window.location.href = "/login";
    };

    return (
        <div style={{ 
            height: '100vh', width: '100vw', display: 'flex', 
            alignItems: 'center', justifyContent: 'center', 
            background: '#F9FAFB', padding: '20px' 
        }}>
            <div style={{ 
                maxWidth: '500px', width: '100%', background: 'white', 
                borderRadius: '16px', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
                padding: '40px', textAlign: 'center'
            }}>
                <div style={{ 
                    width: '80px', height: '80px', borderRadius: '50%', background: '#FEF2F2',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 24px'
                }}>
                    <ShieldAlert size={42} color="#DC2626" />
                </div>
                
                <h2 style={{ fontSize: 24, fontWeight: 700, color: '#111827', marginBottom: '16px' }}>
                    Access Restricted
                </h2>
                
                <p style={{ color: '#6B7280', fontSize: 16, lineHeight: 1.6, marginBottom: '32px' }}>
                    {message}
                </p>
                
                <div style={{ 
                    background: '#F3F4F6', borderRadius: '12px', padding: '20px', 
                    marginBottom: '32px', display: 'flex', alignItems: 'center', gap: '16px'
                }}>
                    <div style={{ 
                        width: '40px', height: '40px', borderRadius: '50%', background: 'white',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        <PhoneCall size={20} color="#374151" />
                    </div>
                    <div style={{ textAlign: 'left' }}>
                        <div style={{ fontSize: 13, color: '#6B7280' }}>Support Contact</div>
                        <div style={{ fontSize: 15, fontWeight: 600, color: '#111827' }}>Contact Administration for Renewal</div>
                    </div>
                </div>
                
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button 
                        onClick={() => window.location.reload()}
                        className="btn-primary" 
                        style={{ flex: 1, padding: '12px' }}
                    >
                        Retry Access
                    </button>
                    <button 
                        onClick={handleLogout}
                        className="btn-secondary" 
                        style={{ flex: 1, padding: '12px' }}
                    >
                        Sign Out
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SubscriptionNotice;
