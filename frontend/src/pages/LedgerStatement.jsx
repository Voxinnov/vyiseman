import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { LedgerService } from '../services/api';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Printer, Download } from 'lucide-react';

const LedgerStatement = () => {
    const { id } = useParams();
    const [statement, setStatement] = useState({ ledger: {}, entries: [], initialBalance: 0, closingBalance: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadStatement();
    }, [id]);

    const loadStatement = async () => {
        setLoading(true);
        try {
            const res = await LedgerService.getStatement(id);
            setStatement(res.data);
        } catch (error) {
            console.error(error);
        }
        setLoading(false);
    };

    if (loading) return <Layout><div>Loading...</div></Layout>;

    return (
        <Layout>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                    <Link to="/ledgers" style={{ color: '#4b5563' }}><ArrowLeft size={24} /></Link>
                    <div>
                        <h1 style={{ margin: 0 }}>Statement of Account</h1>
                        <h3 style={{ margin: 0, color: 'var(--primary)', fontWeight: 600 }}>{statement.ledger.name} ({statement.ledger.type})</h3>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button className="btn-secondary" onClick={() => window.print()} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', padding: '8px 16px', background: '#f3f4f6', border: '1px solid #d1d5db', borderRadius: '6px' }}>
                        <Printer size={18} /> Print
                    </button>
                    <button className="btn-secondary" onClick={() => alert('Download PDF - Placeholder')} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', padding: '8px 16px', background: '#f3f4f6', border: '1px solid #d1d5db', borderRadius: '6px' }}>
                        <Download size={18} /> Export
                    </button>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '20px', marginBottom: '30px' }}>
                <div className="glass-panel" style={{ padding: '20px', flex: 1, textAlign: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: '14px', color: '#666' }}>Initial Balance</h3>
                    <h1 style={{ color: 'black', margin: '10px 0 0' }}>₹ {statement.initialBalance}</h1>
                </div>
                <div className="glass-panel" style={{ padding: '20px', flex: 1, textAlign: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: '14px', color: '#666' }}>Closing Balance</h3>
                    <h1 style={{ color: 'var(--primary)', margin: '10px 0 0' }}>₹ {statement.closingBalance}</h1>
                </div>
            </div>

            <div className="glass-panel" style={{ padding: '0' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ background: 'rgba(0,0,0,0.05)', borderBottom: '1px solid var(--glass-border)' }}>
                            <th style={{ padding: '15px' }}>Date</th>
                            <th style={{ padding: '15px' }}>Voucher No / Type</th>
                            <th style={{ padding: '15px' }}>Particulars</th>
                            <th style={{ padding: '15px', textAlign: 'right' }}>Debit (Dr.)</th>
                            <th style={{ padding: '15px', textAlign: 'right' }}>Credit (Cr.)</th>
                            <th style={{ padding: '15px', textAlign: 'right' }}>Running Balance</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr style={{ borderBottom: '1px solid var(--glass-border)', background: '#f9fafb' }}>
                            <td style={{ padding: '15px' }}>-</td>
                            <td style={{ padding: '15px' }}>-</td>
                            <td style={{ padding: '15px', fontWeight: 600 }}>Opening Balance</td>
                            <td style={{ padding: '15px', textAlign: 'right' }}>-</td>
                            <td style={{ padding: '15px', textAlign: 'right' }}>-</td>
                            <td style={{ padding: '15px', textAlign: 'right', fontWeight: 'bold' }}>₹ {statement.initialBalance}</td>
                        </tr>
                        {statement.entries.length > 0 ? statement.entries.map(e => (
                            <tr key={e.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                <td style={{ padding: '15px' }}>{e.date}</td>
                                <td style={{ padding: '15px' }}>
                                    <div style={{ fontWeight: 600 }}>{e.voucherNo}</div>
                                    <div style={{ fontSize: '12px', color: '#666' }}>{e.voucherType}</div>
                                </td>
                                <td style={{ padding: '15px' }}>
                                    <div style={{ fontWeight: 600 }}>{e.particulars}</div>
                                    <div style={{ fontSize: '11px', color: '#666', fontStyle: 'italic' }}>{e.narration}</div>
                                </td>
                                <td style={{ padding: '15px', textAlign: 'right', color: '#166534' }}>{e.debit ? `₹ ${e.debit}` : '-'}</td>
                                <td style={{ padding: '15px', textAlign: 'right', color: '#991b1b' }}>{e.credit ? `₹ ${e.credit}` : '-'}</td>
                                <td style={{ padding: '15px', textAlign: 'right', fontWeight: 600 }}>₹ {e.balance}</td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan="6" style={{ padding: '30px', textAlign: 'center', color: '#666' }}>No transactions recorded for this ledger</td>
                            </tr>
                        )}
                    </tbody>
                    <tfoot>
                        <tr style={{ background: '#f3f4f6', fontWeight: 'bold' }}>
                            <td colSpan="5" style={{ padding: '15px', textAlign: 'right' }}>Final Balance</td>
                            <td style={{ padding: '15px', textAlign: 'right' }}>₹ {statement.closingBalance}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </Layout>
    );
};

export default LedgerStatement;
