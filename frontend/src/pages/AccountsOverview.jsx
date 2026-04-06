import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { ReportService } from '../services/api';
import { 
    Wallet, 
    Landmark, 
    TrendingUp, 
    TrendingDown, 
    BarChart3, 
    PieChart,
    ArrowUpRight,
    ArrowDownRight,
    Calculator
} from 'lucide-react';

const AccountsOverview = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            const res = await ReportService.getAccountsOverview();
            setData(res.data);
        } catch (error) {
            console.error("Error loading overview data:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <Layout>
                <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    Loading financial overview...
                </div>
            </Layout>
        );
    }

    if (!data) return null;

    const formatCurrency = (val) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 2
        }).format(val);
    };

    const ProfitCard = ({ title, amount, icon: Icon, color }) => (
        <div className="glass-panel" style={{ padding: '24px', flex: 1, minWidth: '200px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
                <div style={{ 
                    padding: '8px', 
                    borderRadius: '10px', 
                    background: `${color}15`, 
                    color: color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }}>
                    <Icon size={20} />
                </div>
                <div style={{ 
                    fontSize: '11px', 
                    fontWeight: 700, 
                    color: amount >= 0 ? '#10b981' : '#ef4444',
                    background: amount >= 0 ? '#10b98115' : '#ef444415',
                    padding: '2px 8px',
                    borderRadius: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                }}>
                    {amount >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                    {amount >= 0 ? 'Profit' : 'Loss'}
                </div>
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>{title}</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-main)' }}>
                {formatCurrency(amount)}
            </div>
        </div>
    );

    return (
        <Layout>
            <div style={{ marginBottom: '32px' }}>
                <h1 style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: 0 }}>
                    <Calculator size={32} color="var(--primary)" />
                    Accounts Overview
                </h1>
                <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Summary of all your financial accounts and performance metrics.</p>
            </div>

            {/* Top Row: Opening Balances */}
            <div style={{ marginBottom: '32px' }}>
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Opening Balances
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
                    {/* Total Opening Balance Highlight */}
                    <div className="glass-panel" style={{ 
                        padding: '32px', 
                        background: 'linear-gradient(135deg, var(--primary) 0%, #4f46e5 100%)',
                        color: 'white',
                        border: 'none',
                        position: 'relative',
                        overflow: 'hidden'
                    }}>
                        <div style={{ position: 'relative', zIndex: 1 }}>
                            <div style={{ fontSize: '14px', opacity: 0.8, marginBottom: '8px' }}>Total Opening Balance</div>
                            <div style={{ fontSize: '36px', fontWeight: 800 }}>{formatCurrency(data.openingBalances.total)}</div>
                        </div>
                        <BarChart3 size={120} style={{ position: 'absolute', right: '-20px', bottom: '-20px', opacity: 0.1, color: 'white' }} />
                    </div>

                    {/* Cash Box */}
                    <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
                        <div style={{ width: '56px', height: '56px', borderRadius: '14px', background: '#10b98115', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Wallet size={28} />
                        </div>
                        <div>
                            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Cash Opening Balance</div>
                            <div style={{ fontSize: '24px', fontWeight: 700 }}>{formatCurrency(data.openingBalances.cash)}</div>
                        </div>
                    </div>

                    {/* Total Bank Balance Box */}
                    <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
                        <div style={{ width: '56px', height: '56px', borderRadius: '14px', background: 'rgba(79, 70, 229, 0.1)', color: '#4f46e5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <PieChart size={28} />
                        </div>
                        <div>
                            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Total Bank Balance</div>
                            <div style={{ fontSize: '24px', fontWeight: 700 }}>{formatCurrency(data.openingBalances.totalBank)}</div>
                        </div>
                    </div>

                    {/* Individual Bank Boxes */}
                    {data.openingBalances.banks.map((bank, idx) => (
                        <div key={idx} className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
                            <div style={{ width: '56px', height: '56px', borderRadius: '14px', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Landmark size={28} />
                            </div>
                            <div>
                                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{bank.name}</div>
                                <div style={{ fontSize: '24px', fontWeight: 700 }}>{formatCurrency(bank.balance)}</div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Bottom Row: Profits */}
            <div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Profit Metrics
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px' }}>
                    <ProfitCard title="Overall Profit" amount={data.profits.overall} icon={PieChart} color="#6366f1" />
                    <ProfitCard title="This Year" amount={data.profits.year} icon={TrendingUp} color="#8b5cf6" />
                    <ProfitCard title="This Month" amount={data.profits.month} icon={TrendingUp} color="#ec4899" />
                    <ProfitCard title="This Week" amount={data.profits.week} icon={TrendingUp} color="#f59e0b" />
                    <ProfitCard title="Today" amount={data.profits.day} icon={TrendingUp} color="#10b981" />
                </div>
            </div>
        </Layout>
    );
};

export default AccountsOverview;
