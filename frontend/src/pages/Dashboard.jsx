import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { ReportService, AuthService } from '../services/api';
import { MoreVertical, Calculator, ShieldAlert, Calendar } from 'lucide-react';
import { useOrganization } from '../context/OrganizationContext';

const SummaryCard = ({ value, label, subLabel, color }) => (
    <div className="card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '15px', flexWrap: 'wrap' }}>
        <div style={{ fontSize: '2.5rem', fontWeight: 300, color: color, textAlign: 'center', minWidth: '60px' }}>{value}</div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#111827' }}>{label}</span>
            <span style={{ fontSize: 13, color: '#6B7280' }}>{subLabel}</span>
        </div>
    </div>
);

const TaskRow = ({ title, count, color }) => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #F3F4F6' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: color || '#E5E7EB' }}></div>
            <span style={{ fontSize: 14, color: '#4B5563' }}>{title}</span>
        </div>
        <span style={{ fontSize: 14, fontWeight: 600 }}>{count}</span>
    </div>
);

const Dashboard = () => {
    const hasDashboardPerm = AuthService.hasPerm('dashboard_view');
    const { organization } = useOrganization();
    
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            const res = await ReportService.getSummary();
            setStats(res.data);
        } catch (error) {
            console.error("Error loading dashboard stats", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <Layout>
                <div style={{ padding: 40, textAlign: 'center' }}>Loading {organization?.name || ''} Dashboard...</div>
            </Layout>
        );
    }

    if (!hasDashboardPerm) {
        return (
            <Layout>
                <div style={{ padding: '80px 20px', textAlign: 'center' }}>
                    <div style={{ 
                        width: '80px', height: '80px', borderRadius: '50%', background: '#fee2e2', 
                        display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', color: '#ef4444' 
                    }}>
                        <ShieldAlert size={40} />
                    </div>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, color: '#111827', marginBottom: '12px' }}>Access Denied</h2>
                    <p style={{ color: '#6b7280', maxWidth: '400px', margin: '0 auto 24px' }}>
                        You do not have permission to view the analytic dashboard. Please contact your administrator if you believe this is an error.
                    </p>
                    <button 
                        onClick={() => window.location.href = '/leads'}
                        className="btn-primary" 
                        style={{ padding: '10px 24px' }}
                    >
                        Go to Leads
                    </button>
                </div>
            </Layout>
        );
    }

    const { leads = {}, finance = {}, staff = {}, followUps = [] } = stats || {};
    const activeLeadsCount = leads.byStatus?.filter(s => ['New', 'Interested', 'Follow-up', 'Pending'].includes(s.status)).reduce((acc, s) => acc + s.count, 0) || 0;
    const convertedLeadsCount = leads.byStatus?.find(s => s.status === 'Converted')?.count || 0;

    return (
        <Layout>
            <div style={{ 
                background: 'white', 
                padding: '24px', 
                borderRadius: '12px', 
                marginBottom: '24px', 
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center' 
            }}>
                <div>
                    <h2 style={{ fontSize: 24, fontWeight: 700, margin: 0, color: '#111827' }}>
                        {organization?.name || 'Company'} Dashboard
                    </h2>
                    <p style={{ margin: '4px 0 0', color: '#6B7280', fontSize: 13 }}>Viewing unified metrics for {organization?.name || 'your organization'}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#374151' }}>
                        {AuthService.getCurrentUser()?.name || 'User'}
                    </div>
                    <div style={{ fontSize: '12px', color: '#9CA3AF' }}>{AuthService.getCurrentUser()?.role || ''}</div>
                </div>
            </div>

            {/* Top Summary Cards */}
            <div className="summary-cards">
                <SummaryCard value={leads.total || 0} label="Total Leads" subLabel="All time" color="#F59E0B" />
                <SummaryCard value={activeLeadsCount} label="Active" subLabel="Currently open" color="#3B82F6" />
                <SummaryCard value={staff.total || 0} label="Staff" subLabel="Active users" color="#10B981" />
                <SummaryCard value={(finance.income - finance.expense).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })} label="Balance" subLabel="Current funds" color="#EF4444" />
            </div>

            <div className="dashboard-grid">
                {/* Left Column: Follow-ups */}
                <div className="card" style={{ height: 'fit-content' }}>
                    <div className="card-header">
                        <span className="card-title">Pending Follow-ups (CRM)</span>
                        <button style={{ background: 'transparent', border: 'none', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer' }}>+</button>
                    </div>

                    <div style={{ display: 'flex', borderBottom: '1px solid #E5E7EB', marginBottom: 16 }}>
                        <div style={{ padding: '8px 16px', borderBottom: '2px solid var(--primary)', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer' }}>All Pending</div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {followUps.length > 0 ? followUps.map(f => (
                            <div key={f.id} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '8px 0', borderBottom: '1px solid #F9FAFB' }}>
                                <div style={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid #3B82F6', flexShrink: 0, marginTop: 2 }}></div>
                                <div>
                                    <div style={{ fontSize: 14, fontWeight: 500 }}>{f.title}</div>
                                    <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                                        <Calendar size={12} /> {f.date || 'TBD'} • <strong>{f.leadName}</strong>
                                    </div>
                                </div>
                            </div>
                        )) : (
                            <div style={{ padding: '20px', textAlign: 'center', color: '#9CA3AF', fontSize: 14 }}>
                                No pending follow-ups found.
                            </div>
                        )}
                    </div>

                    {/* Blue Banner */}
                    <div style={{ marginTop: 32, background: 'linear-gradient(135deg, #3B82F6, #2563EB)', borderRadius: 12, padding: 24, color: 'white', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                        <div>
                            <div style={{ fontSize: 14, opacity: 0.9 }}>Financial Health</div>
                            <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 4 }}>
                                {(finance.income - finance.expense).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                            </div>
                            <div style={{ fontSize: 12, opacity: 0.8, marginTop: 4 }}>Current Balance</div>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.2)', padding: 12, borderRadius: 8 }}>
                            <Calculator size={24} color="white" />
                        </div>
                    </div>
                </div>

                {/* Right Column: Tasks Summary */}
                <div className="card" style={{ height: 'fit-content' }}>
                    <div className="card-header">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span className="card-title">Lead Status Summary</span>
                            <MoreVertical size={16} color="#9CA3AF" />
                        </div>
                        <div style={{ background: '#F3F4F6', padding: '4px 8px', borderRadius: 4, fontSize: 12 }}>All Time</div>
                    </div>

                    <div className="grid-container" style={{ display: 'grid', gap: 32 }}>
                        <div>
                            <TaskRow title="Active Leads" count={activeLeadsCount} color="#3B82F6" />
                            <TaskRow title="Converted" count={convertedLeadsCount} color="#10B981" />
                            <TaskRow title="Others" count={(leads.total || 0) - activeLeadsCount - convertedLeadsCount} color="#E5E7EB" />
                        </div>

                        {/* CSS Donut Chart */}
                        <div style={{ width: 140, height: 140, position: 'relative', margin: '0 auto' }}>
                            <div style={{
                                width: '100%',
                                height: '100%',
                                borderRadius: '50%',
                                background: `conic-gradient(#3B82F6 0% ${leads.total > 0 ? (activeLeadsCount / leads.total) * 100 : 0}%, #10B981 ${leads.total > 0 ? (activeLeadsCount / leads.total) * 100 : 0}% ${leads.total > 0 ? ((activeLeadsCount + convertedLeadsCount) / leads.total) * 100 : 0}%, #F3F4F6 ${leads.total > 0 ? ((activeLeadsCount + convertedLeadsCount) / leads.total) * 100 : 0}% 100%)`,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}>
                                <div style={{ width: '85%', height: '85%', background: 'white', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                                    <span style={{ fontSize: 12, color: '#6B7280' }}>Total</span>
                                    <span style={{ fontSize: 24, fontWeight: 700 }}>{leads.total || 0}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div style={{ marginTop: 24, background: '#EFF6FF', padding: 16, borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#1E40AF', fontSize: 14, fontWeight: 500 }}>Staff Present Today</span>
                        <span style={{ fontSize: 20, fontWeight: 700, color: '#1E40AF' }}>{staff.presentToday || 0}</span>
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default Dashboard;
