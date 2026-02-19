import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { LeadService, AccountService, StaffService } from '../services/api';
import { MoreVertical, Calculator } from 'lucide-react';

const SummaryCard = ({ value, label, subLabel, color }) => (
    <div className="card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
        <div style={{ fontSize: '3rem', fontWeight: 300, color: color }}>{value}</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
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
    const [stats, setStats] = useState({
        totalLeads: 0,
        activeLeads: 0,
        staffCount: 0,
        balance: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            const leadsRes = await LeadService.getAll().catch(err => ({ data: [] }));
            const accountsRes = await AccountService.getSummary().catch(err => ({ data: { income: 0, expense: 0, balance: 0 } }));
            const staffRes = await StaffService.getAll().catch(err => ({ data: [] }));

            const leads = leadsRes && leadsRes.data ? leadsRes.data : [];
            const activeLeads = Array.isArray(leads) ? leads.filter(l => l && (l.status === 'New' || l.status === 'Interested' || l.status === 'Follow-up')).length : 0;
            const staffCount = staffRes && staffRes.data ? staffRes.data.length : 0;
            const balance = accountsRes && accountsRes.data ? accountsRes.data.balance : 0;

            setStats({
                totalLeads: leads.length || 0,
                activeLeads: activeLeads,
                staffCount: staffCount,
                balance: balance
            });
        } catch (error) {
            console.error("Error loading dashboard stats", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <Layout>
                <div style={{ padding: 40, textAlign: 'center' }}>Loading Dashboard...</div>
            </Layout>
        );
    }

    return (
        <Layout>
            <h2 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 24px 0', color: '#111827' }}>Dashboard</h2>

            {/* Top Summary Cards */}
            <div className="summary-cards">
                <SummaryCard value={stats.totalLeads} label="Total Leads" subLabel="All time" color="#F59E0B" />
                <SummaryCard value={stats.activeLeads} label="Active" subLabel="Currently open" color="#3B82F6" />
                <SummaryCard value={stats.staffCount} label="Staff" subLabel="Active users" color="#10B981" />
                <SummaryCard value={stats.balance} label="Balance" subLabel="Current funds" color="#EF4444" />
            </div>

            <div className="dashboard-grid">
                {/* Left Column: To-Do / Recent */}
                <div className="card" style={{ height: 'fit-content' }}>
                    <div className="card-header">
                        <span className="card-title">Pending Follow-ups (CRM)</span>
                        <button style={{ background: 'transparent', border: 'none', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer' }}>+</button>
                    </div>

                    <div style={{ display: 'flex', borderBottom: '1px solid #E5E7EB', marginBottom: 16 }}>
                        <div style={{ padding: '8px 16px', borderBottom: '2px solid var(--primary)', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer' }}>Today</div>
                        <div style={{ padding: '8px 16px', color: '#6B7280', cursor: 'pointer' }}>Upcoming</div>
                        <div style={{ padding: '8px 16px', color: '#6B7280', cursor: 'pointer' }}>Completed</div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {/* Placeholder Items */}
                        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                            <div style={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid #D1D5DB', flexShrink: 0, marginTop: 2 }}></div>
                            <div>
                                <div style={{ fontSize: 14, fontWeight: 500 }}>Call John Doe regarding new inquiry</div>
                                <div style={{ fontSize: 12, color: '#9CA3AF', marginTop: 4 }}>Assigned to: You</div>
                            </div>
                        </div>
                    </div>

                    {/* Blue Banner */}
                    <div style={{ marginTop: 32, background: 'linear-gradient(135deg, #3B82F6, #2563EB)', borderRadius: 12, padding: 24, color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <div style={{ fontSize: 14, opacity: 0.9 }}>Need to review finances</div>
                            <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>₹{stats.balance}</div>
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
                            <span className="card-title">Task Summary</span>
                            <MoreVertical size={16} color="#9CA3AF" />
                        </div>
                        <div style={{ background: '#F3F4F6', padding: '4px 8px', borderRadius: 4, fontSize: 12 }}>All Time</div>
                    </div>

                    <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
                        <span style={{ padding: '6px 16px', borderRadius: 20, background: '#F3F4F6', fontSize: 12, fontWeight: 600, color: '#374151' }}>Pending</span>
                        <span style={{ padding: '6px 16px', borderRadius: 20, background: 'transparent', fontSize: 12, color: '#6B7280' }}>Hold</span>
                        <span style={{ padding: '6px 16px', borderRadius: 20, background: 'transparent', fontSize: 12, color: '#6B7280' }}>In-Progress</span>
                    </div>

                    <div style={{ display: 'flex', gap: 32 }}>
                        <div style={{ flex: 1 }}>
                            <TaskRow title="Pending Leads" count={stats.totalLeads > 0 ? stats.totalLeads - 1 : 0} color="#FBBF24" />
                            <TaskRow title="On Hold" count="0" color="#E5E7EB" />
                            <TaskRow title="In-Progress" count="1" color="#3B82F6" />
                            <TaskRow title="Converted" count="1" color="#10B981" />
                        </div>

                        {/* CSS Donut Chart */}
                        <div style={{ width: 140, height: 140, position: 'relative' }}>
                            <div style={{
                                width: '100%',
                                height: '100%',
                                borderRadius: '50%',
                                background: `conic-gradient(#FBBF24 0% 70%, #F3F4F6 70% 100%)`,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}>
                                <div style={{ width: '85%', height: '85%', background: 'white', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                                    <span style={{ fontSize: 12, color: '#6B7280' }}>Total</span>
                                    <span style={{ fontSize: 24, fontWeight: 700 }}>{stats.totalLeads}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div style={{ marginTop: 24, background: '#EFF6FF', padding: 16, borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#1E40AF', fontSize: 14, fontWeight: 500 }}>Tasks to complete</span>
                        <span style={{ fontSize: 20, fontWeight: 700, color: '#1E40AF' }}>6</span>
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default Dashboard;
