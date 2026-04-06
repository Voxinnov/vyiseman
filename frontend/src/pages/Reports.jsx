import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { ReportService, AuthService } from '../services/api';
import { PieChart, BarChart, TrendingUp, Users, IndianRupee, Wallet, FileText, Download, ArrowRight } from 'lucide-react';

const Reports = () => {
    const canView = AuthService.hasPerm('reports_overview_view');
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (canView) {
            loadData();
        }
    }, [canView]);

    const loadData = async () => {
        try {
            const res = await ReportService.getSummary();
            setData(res.data);
            setLoading(false);
        } catch (error) {
            console.error("Error loading reports", error);
            setError(error.response?.data?.message || error.message);
            setLoading(false);
        }
    };

    if (loading) return <Layout><div style={{ padding: 40 }}>Loading Reports...</div></Layout>;
    if (error) return (
        <Layout>
            <div style={{ padding: 40 }}>
                <h3 style={{ color: 'red' }}>Error Loading Reports</h3>
                <pre>{JSON.stringify(error, null, 2)}</pre>
                <button onClick={loadData} style={{ marginTop: 20 }}>Retry</button>
            </div>
        </Layout>
    );
    if (!data) return <Layout><div style={{ padding: 40 }}>No data available (Empty Response)</div></Layout>;

    // Helpers for calculating percentages
    const getMaxCount = (arr) => Math.max(...arr.map(i => parseInt(i.count)), 1);

    const quickAccessReports = [
        { perm: 'reports_leads_view', path: '/reports/leads', title: 'Applications Report', desc: `${data.leads.total} total applications`, icon: <Users size={24} color="#2563eb" />, color: '#eff6ff' },
        { perm: 'reports_financial_view', path: '/reports/financial', title: 'Financial Report', desc: `₹${data.finance.income.toLocaleString()} total revenue`, icon: <Wallet size={24} color="#16a34a" />, color: '#f0fdf4' },
        { perm: 'reports_staff_view', path: '/reports/staff', title: 'Staff Report', desc: `${data.staff.total} staff members`, icon: <Users size={24} color="#9333ea" />, color: '#faf5ff' },
        { perm: 'reports_attendance_view', path: '/reports/attendance', title: 'Attendance Report', desc: `${data.staff.presentToday} present today`, icon: <BarChart size={24} color="#ea580c" />, color: '#fff7ed' }
    ].filter(r => AuthService.hasPerm(r.perm));

    return (
        <Layout>
            {!canView ? (
                <div style={{ padding: '40px', textAlign: 'center' }}>
                    <h2 style={{ color: '#ef4444' }}>Access Denied</h2>
                    <p>You do not have permission to view the Reports Overview.</p>
                </div>
            ) : (
                <>
            <div style={{ maxWidth: 1200, margin: '0 auto', paddingBottom: 50 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 }}>
                    <div>
                        <h1 style={{ margin: 0, fontSize: 24 }}>Reports Overview</h1>
                        <p style={{ margin: '5px 0 0', color: '#64748b' }}>Comprehensive analytics and insights</p>
                    </div>
                    <button onClick={() => window.print()} style={{ display: 'flex', gap: 8, alignItems: 'center', background: 'white', border: '1px solid #e2e8f0', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontWeight: 600 }}>
                        <Download size={16} /> Print Report
                    </button>
                </div>

                {/* Quick Access Cards */}
                <div style={{ marginBottom: 40 }}>
                    <h3 style={{ fontSize: 16, marginBottom: 15, color: '#334155' }}>Detailed Reports</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
                        {quickAccessReports.map(report => (
                            <Link key={report.path} to={report.path} style={{ textDecoration: 'none' }}>
                                <div className="report-access-card">
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 15 }}>
                                        <div style={{ width: 48, height: 48, borderRadius: 10, background: report.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            {report.icon}
                                        </div>
                                        <ArrowRight size={20} color="#94a3b8" />
                                    </div>
                                    <h4 style={{ margin: 0, fontSize: 16, color: '#1e293b', marginBottom: 5 }}>{report.title}</h4>
                                    <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>{report.desc}</p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* KEY METRICS */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 20, marginBottom: 30 }}>
                    <div className="report-card">
                        <div className="icon-box blue"><Users size={24} color="#2563eb" /></div>
                        <div>
                            <div className="stat-label">Total Applications</div>
                            <div className="stat-value">{data.leads.total}</div>
                        </div>
                    </div>
                    <div className="report-card">
                        <div className="icon-box green"><Wallet size={24} color="#16a34a" /></div>
                        <div>
                            <div className="stat-label">Total Revenue</div>
                            <div className="stat-value">₹ {data.finance.income.toLocaleString()}</div>
                        </div>
                    </div>
                    <div className="report-card">
                        <div className="icon-box orange"><IndianRupee size={24} color="#ea580c" /></div>
                        <div>
                            <div className="stat-label">Pending Fees</div>
                            <div className="stat-value" style={{ color: '#ea580c' }}>₹ {data.finance.pendingFees.toLocaleString()}</div>
                        </div>
                    </div>
                    <div className="report-card">
                        <div className="icon-box purple"><TrendingUp size={24} color="#9333ea" /></div>
                        <div>
                            <div className="stat-label">Staff Presence</div>
                            <div className="stat-value">{data.staff.presentToday} <span style={{ fontSize: 14, color: '#94a3b8', fontWeight: 400 }}>/ {data.staff.total}</span></div>
                        </div>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 30, marginBottom: 30 }}>
                    {/* LEADS BY COURSE */}
                    <div className="chart-panel">
                        <h3>Applications by Course</h3>
                        <div className="chart-list">
                            {data.leads.byCourse.map((item, idx) => (
                                <div key={idx} style={{ marginBottom: 15 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 13, fontWeight: 500 }}>
                                        <span>{item.preferredCourse || 'Unknown'}</span>
                                        <span>{item.count}</span>
                                    </div>
                                    <div className="progress-bg">
                                        <div className="progress-fill blue-fill" style={{ width: `${(item.count / data.leads.total) * 100}% ` }}></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* LEADS BY STATUS */}
                    <div className="chart-panel">
                        <h3>Application Status</h3>
                        <div className="chart-list">
                            {data.leads.byStatus.map((item, idx) => (
                                <div key={idx} style={{ marginBottom: 15 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 13, fontWeight: 500 }}>
                                        <span>{item.status || 'Unknown'}</span>
                                        <span>{item.count}</span>
                                    </div>
                                    <div className="progress-bg">
                                        <div className="progress-fill green-fill" style={{ width: `${(item.count / data.leads.total) * 100}% ` }}></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 30 }}>
                    {/* FINANCIAL OVERVIEW */}
                    <div className="chart-panel">
                        <h3>Financial Overview</h3>
                        <div style={{ display: 'flex', gap: 40, marginTop: 20 }}>
                            <div style={{ flex: 1 }}>
                                <div style={{ marginBottom: 5, color: '#64748b', fontSize: 13 }}>Total Agreed Fees</div>
                                <div style={{ fontSize: 24, fontWeight: 700 }}>₹ {data.finance.totalAgreedFees.toLocaleString()}</div>
                                <div style={{ marginTop: 20 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
                                        <span style={{ color: '#16a34a' }}>Collected ({(data.finance.collectedFees / data.finance.totalAgreedFees * 100).toFixed(1)}%)</span>
                                        <span style={{ color: '#ea580c' }}>Pending</span>
                                    </div>
                                    <div style={{ height: 12, background: '#fee2e2', borderRadius: 6, overflow: 'hidden', display: 'flex' }}>
                                        <div style={{ width: `${(data.finance.collectedFees / data.finance.totalAgreedFees * 100)}% `, background: '#16a34a' }}></div>
                                    </div>
                                </div>
                            </div>
                            <div style={{ flex: 1, borderLeft: '1px solid #eee', paddingLeft: 40 }}>
                                <div style={{ marginBottom: 5, color: '#64748b', fontSize: 13 }}>Operational Expenses</div>
                                <div style={{ fontSize: 24, fontWeight: 700, color: '#ef4444' }}>₹ {data.finance.expense.toLocaleString()}</div>
                                <div style={{ fontSize: 13, color: '#64748b', marginTop: 5 }}>
                                    Net Cash Flow: <span style={{ fontWeight: 600, color: (data.finance.income - data.finance.expense) > 0 ? '#16a34a' : '#ef4444' }}>
                                        ₹ {(data.finance.income - data.finance.expense).toLocaleString()}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* SOURCE BREAKDOWN */}
                    <div className="chart-panel">
                        <h3>Leads Source</h3>
                        <div style={{ marginTop: 10 }}>
                            {data.leads.bySource.length > 0 ? (
                                <table style={{ width: '100%', fontSize: 13 }}>
                                    <tbody>
                                        {data.leads.bySource.map((item, idx) => (
                                            <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                <td style={{ padding: '10px 0', color: '#334155' }}>{item.source || 'Direct'}</td>
                                                <td style={{ padding: '10px 0', fontWeight: 600, textAlign: 'right' }}>{item.count}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : <div style={{ color: '#999', fontStyle: 'italic', padding: 20 }}>No data available</div>}
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                .report-card { background: white; padding: 20px; border-radius: 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.03); display: flex; align-items: center; gap: 15px; border: 1px solid #f1f5f9; }
                .icon-box { width: 48px; height: 48px; border-radius: 10px; display: flex; align-items: center; justify-content: center; }
                .blue { background: #eff6ff; } .green { background: #f0fdf4; } .orange { background: #fff7ed; } .purple { background: #faf5ff; }
                .stat-label { font-size: 13px; color: #64748b; font-weight: 500; }
                .stat-value { font-size: 24px; font-weight: 700; color: #1e293b; line-height: 1.2; margin-top: 4px; }
                
                .chart-panel { background: white; padding: 24px; border-radius: 12px; border: 1px solid #f1f5f9; box-shadow: 0 2px 10px rgba(0,0,0,0.03); }
                .chart-panel h3 { margin: 0 0 20px 0; font-size: 16px; color: #334155; }
                
                .progress-bg { height: 8px; background: #f1f5f9; border-radius: 4px; overflow: hidden; }
                .progress-fill { height: 100%; border-radius: 4px; }
                .blue-fill { background: #3b82f6; }
                .green-fill { background: #10b981; }
                
                .report-access-card { 
                    background: white; 
                    padding: 20px; 
                    border-radius: 12px; 
                    border: 1px solid #e2e8f0; 
                    box-shadow: 0 2px 8px rgba(0,0,0,0.04); 
                    transition: all 0.2s ease;
                    cursor: pointer;
                }
                .report-access-card:hover { 
                    border-color: var(--primary); 
                    box-shadow: 0 4px 16px rgba(0,0,0,0.1); 
                    transform: translateY(-2px);
                }
                
                @media print {
                    .sidebar, .topbar button { display: none !important; }
                    .main-wrapper { margin: 0; padding: 0; }
                    .content-area { padding: 0; }
                    body { background: white; }
                }
            `}</style>
                </>
            )}
        </Layout>
    );
};

export default Reports;
