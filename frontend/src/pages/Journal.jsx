import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { JournalService, AuthService } from '../services/api';
import { TrendingUp, TrendingDown, DollarSign, Calendar, Printer } from 'lucide-react';
import { useOrganization } from '../context/OrganizationContext';

const Journal = () => {
    const canView = AuthService.hasPerm('accounts_daybook_view');
    const canFilter = AuthService.hasPerm('accounts_daybook_filter');
    const [entries, setEntries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterFrom, setFilterFrom] = useState('');
    const [filterTo, setFilterTo] = useState('');
    const [filterType, setFilterType] = useState('All'); // All | Payment | Receipt

    useEffect(() => {
        if (canView) {
            loadAllEntries();
        }
    }, [canView]);

    const loadAllEntries = async () => {
        setLoading(true);
        try {
            const res = await JournalService.getAllWithFees(filterFrom || undefined, filterTo || undefined);
            setEntries(res.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    // Re-load when date filters change
    useEffect(() => { loadAllEntries(); }, [filterFrom, filterTo]);

    // Client-side type filter on top of server-filtered date results
    const filtered = entries.filter(e => {
        const txType = e.transactionType || e.category || '';
        return filterType === 'All' || txType === filterType;
    });

    const totalReceipt = filtered
        .filter(e => (e.transactionType || e.category) === 'Receipt')
        .reduce((s, e) => s + parseFloat(e.amount || 0), 0);

    const totalPayment = filtered
        .filter(e => (e.transactionType || e.category) === 'Payment')
        .reduce((s, e) => s + parseFloat(e.amount || 0), 0);

    const net = totalReceipt - totalPayment;
    const { organization } = useOrganization();

    const numberToWords = (num) => {
        const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
        const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
        const g = ['', 'Thousand', 'Lakh', 'Crore'];
        if (num === 0) return 'Zero';
        const makeGroup = ([ones, tens, huns]) => {
            return [
                num > 99 ? (a[huns] + ' Hundred') : '',
                +(tens + ones) < 20 ? a[+(tens + ones)] : b[tens] + (ones ? ' ' + a[ones] : '')
            ].join(' ');
        };
        const split = (n) => {
            let res = [];
            let s = n.toString();
            if (s.length > 3) {
                res.push(s.slice(-3));
                let rest = s.slice(0, -3);
                while (rest.length > 0) {
                    res.push(rest.slice(-2));
                    rest = rest.slice(0, -2);
                }
                return res.map(x => x.split('').reverse().map(Number));
            }
            return [s.split('').reverse().map(Number)];
        };
        const parts = split(Math.floor(num));
        let words = parts.map((p, i) => {
            let grp = makeGroup(p);
            return grp.trim() ? grp + ' ' + g[i] : '';
        }).reverse().filter(x => x).join(' ');
        return 'INR ' + words + ' Only';
    };

    const handlePrint = (e) => {
        const isReceipt = (e.transactionType || e.category) === 'Receipt';
        const orgInfo = organization || {};
        const printWindow = window.open('', '_blank');
        
        printWindow.document.write(`
            <html>
                <head>
                <title>${isReceipt ? 'Receipt' : 'Payment'} Voucher - ${e.voucherNo}</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body { font-family: Arial, sans-serif; padding: 40px; color: #000; line-height: 1.4; }
                    
                    .header-container { text-align: center; margin-bottom: 20px; position: relative; min-height: 120px; }
                    .org-logo { position: absolute; left: 0; top: 0; width: 120px; height: 60px; object-fit: contain; }
                    .org-name { font-size: 18px; font-weight: bold; margin-bottom: 2px; text-transform: uppercase; }
                    .org-details { font-size: 14px; line-height: 1.2; }
                    .computer-gen { font-size: 12px; margin: 5px 0; }
                    
                    .receipt-title { text-align: center; font-size: 18px; font-weight: bold; margin: 20px 0; }
                    
                    .tracking-row { display: flex; justify-content: space-between; margin-bottom: 15px; font-size: 16px; border-bottom: none; }
                    .bold-val { font-weight: bold; }

                    .main-table { width: 100%; border-collapse: collapse; border: 1.5px solid #000; margin-bottom: 0; }
                    .main-table th { border: 1px solid #000; padding: 8px; text-align: center; font-size: 16px; font-weight: normal; }
                    .main-table td { border-left: 1px solid #000; border-right: 1px solid #000; padding: 10px; vertical-align: top; min-height: 250px; }
                    
                    .particulars-area { min-height: 380px; display: flex; flex-direction: column; justify-content: space-between; }
                    .account-section { margin-bottom: 150px; }
                    .detail-row { margin-bottom: 8px; font-size: 15px; }
                    .detail-label { display: block; font-size: 14px; font-weight: 500; }
                    .detail-val { padding-left: 30px; font-weight: bold; font-size: 16px; text-transform: uppercase; }
                    
                    .amount-in-words { margin-top: 10px; font-size: 14px; }
                    .amount-in-words span { display: block; padding-left: 30px; font-weight: 500; }

                    .total-box { border-top: 2.5px double #000; border-bottom: 2.5px double #000; padding: 10px; font-weight: bold; font-size: 18px; text-align: right; }
                    
                    .footer-sig { margin-top: 80px; text-align: right; font-size: 16px; padding-right: 20px; }
                </style>
                </head>
                <body>
                    <div class="header-container">
                        ${orgInfo.logo ? `<img src="/api${orgInfo.logo}" class="org-logo" />` : ''}
                        <div class="org-name">${orgInfo.name || 'Official Receipt'}</div>
                        <div class="org-details">
                            ${orgInfo.address || 'ROOM NO 27/242/A, KUTHIRAVATTOM ROAD'}<br/>
                            ${orgInfo.city || 'PUTHIYARA PO, CALICUT'}<br/>
                            ${orgInfo.contactNumber ? 'MOB: ' + orgInfo.contactNumber : ''}<br/>
                            <div class="computer-gen">THIS IS A COMPUTER GENERATED DOCUMENT</div>
                            ${orgInfo.gstNumber ? 'CIN/GST: ' + orgInfo.gstNumber : ''}<br/>
                            E-Mail : ${orgInfo.email || 'info.edguide@gmail.com'}
                        </div>
                    </div>

                    <div class="receipt-title">${isReceipt ? 'Receipt' : 'Payment'} Voucher</div>

                    <div class="tracking-row">
                         <div>No. : <span class="bold-val">${e.voucherNo}</span></div>
                         <div>Dated : <span class="bold-val">${new Date(e.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' }).replace(/ /g, '-')}</span></div>
                    </div>

                    <table class="main-table">
                        <thead>
                            <tr>
                                <th style="width: 75%">Particulars</th>
                                <th>Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td class="particulars-area">
                                    <div class="account-section">
                                        <div class="detail-row">
                                            <span class="detail-label">Account :</span>
                                            <span class="detail-val">${e.toWhom || '—'}</span>
                                        </div>
                                    </div>

                                    <div>
                                        <div class="detail-row">
                                            <span class="detail-label">Through :</span>
                                            <span class="detail-val" style="font-size: 14px;">${e.transactionMode || '—'}</span>
                                        </div>
                                        <div class="detail-row">
                                            <span class="detail-label">On Account of :</span>
                                            <span class="detail-val" style="font-size: 14px;">${e.narration || '—'}</span>
                                        </div>
                                        <div class="amount-in-words">
                                            <span class="detail-label" style="padding-left: 0;">Amount (in words) :</span>
                                            <span>${numberToWords(parseFloat(e.amount))}</span>
                                        </div>
                                    </div>
                                </td>
                                <td style="text-align: right; position: relative;">
                                    <div style="font-weight: bold; font-size: 18px; position: absolute; top: 10px; right: 10px;">
                                        ${new Date(e.date).toLocaleDateString() === 'Invalid Date' ? '' : parseFloat(e.amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </div>
                                    
                                    <div class="total-box" style="position: absolute; bottom: 0; right: 0; left: 0; background: #fff;">
                                        ₹ ${parseFloat(e.amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    <div class="footer-sig">
                        Authorised Signatory
                    </div>

                    <script>
                        setTimeout(() => { window.print(); window.close(); }, 500);
                    </script>
                </body>
            </html>
        `);
        printWindow.document.close();
    };

    const fmt = (n) => parseFloat(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const badgeStyle = (type) => ({
        padding: '3px 10px',
        borderRadius: 12,
        fontSize: 11,
        fontWeight: 700,
        background: type === 'Receipt' ? '#dcfce7' : '#fee2e2',
        color: type === 'Receipt' ? '#166534' : '#991b1b',
    });

    const modeBadge = {
        padding: '2px 8px',
        borderRadius: 4,
        fontSize: 11,
        fontWeight: 600,
        background: '#f3f4f6',
        color: '#374151',
    };

    return (
        <Layout>
            {!canView ? (
                <div style={{ padding: '40px', textAlign: 'center' }}>
                    <h2 style={{ color: '#ef4444' }}>Access Denied</h2>
                    <p>You do not have permission to view the Day Book.</p>
                </div>
            ) : (
                <>
            {/* Page header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h1 style={{ margin: 0 }}>Day Book</h1>
                <span style={{ fontSize: 13, color: '#666' }}>
                    {filtered.length} transaction{filtered.length !== 1 ? 's' : ''}
                </span>
            </div>

            {/* Summary Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 24 }}>
                <div className="glass-panel" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 10, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <TrendingUp size={20} color="#16a34a" />
                    </div>
                    <div>
                        <div style={{ fontSize: 11, color: '#666', fontWeight: 600, marginBottom: 2 }}>TOTAL INCOME (RECEIPT)</div>
                        <div style={{ fontSize: 20, fontWeight: 800, color: '#166534' }}>₹ {fmt(totalReceipt)}</div>
                    </div>
                </div>
                <div className="glass-panel" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 10, background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <TrendingDown size={20} color="#dc2626" />
                    </div>
                    <div>
                        <div style={{ fontSize: 11, color: '#666', fontWeight: 600, marginBottom: 2 }}>TOTAL EXPENSES (PAYMENT)</div>
                        <div style={{ fontSize: 20, fontWeight: 800, color: '#991b1b' }}>₹ {fmt(totalPayment)}</div>
                    </div>
                </div>
                <div className="glass-panel" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 10, background: net >= 0 ? '#dbeafe' : '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <DollarSign size={20} color={net >= 0 ? '#1e40af' : '#92400e'} />
                    </div>
                    <div>
                        <div style={{ fontSize: 11, color: '#666', fontWeight: 600, marginBottom: 2 }}>NET BALANCE</div>
                        <div style={{ fontSize: 20, fontWeight: 800, color: net >= 0 ? '#1e40af' : '#92400e' }}>
                            {net >= 0 ? '+' : ''}₹ {fmt(net)}
                        </div>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="glass-panel" style={{ padding: '14px 20px', marginBottom: 16, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Calendar size={16} color="#666" />
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#555' }}>From:</span>
                    <input
                        type="date"
                        className="input-field"
                        style={{ width: 145, padding: '6px 10px', fontSize: 13 }}
                        value={filterFrom}
                        onChange={e => setFilterFrom(e.target.value)}
                        disabled={!canFilter}
                    />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#555' }}>To:</span>
                    <input
                        type="date"
                        className="input-field"
                        style={{ width: 145, padding: '6px 10px', fontSize: 13 }}
                        value={filterTo}
                        onChange={e => setFilterTo(e.target.value)}
                        disabled={!canFilter}
                    />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                    {['All', 'Payment', 'Receipt'].map(t => (
                        <button
                            key={t}
                            onClick={() => setFilterType(t)}
                            disabled={!canFilter}
                            style={{
                                padding: '6px 16px',
                                borderRadius: 6,
                                border: filterType === t ? 'none' : '1px solid #d1d5db',
                                background: filterType === t
                                    ? t === 'Receipt' ? '#16a34a' : t === 'Payment' ? '#dc2626' : 'var(--primary)'
                                    : 'white',
                                color: filterType === t ? 'white' : '#374151',
                                fontWeight: 600,
                                fontSize: 13,
                                cursor: canFilter ? 'pointer' : 'not-allowed',
                                opacity: canFilter ? 1 : 0.7
                            }}
                        >
                            {t === 'All' ? 'All Entries' : t === 'Payment' ? '💸 Payments' : '💰 Receipts'}
                        </button>
                    ))}
                </div>
                {canFilter && (filterFrom || filterTo || filterType !== 'All') && (
                    <button
                        onClick={() => { setFilterFrom(''); setFilterTo(''); setFilterType('All'); }}
                        style={{ marginLeft: 'auto', fontSize: 12, color: '#6b7280', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
                    >
                        Clear Filters
                    </button>
                )}
            </div>

            {/* Table */}
            <div className="glass-panel" style={{ padding: 0, overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 900 }}>
                    <thead>
                        <tr style={{ background: 'rgba(0,0,0,0.05)', borderBottom: '2px solid var(--glass-border)' }}>
                            <th style={th}>#</th>
                            <th style={th}>Source</th>
                            <th style={th}>Date</th>
                            <th style={th}>Ref No.</th>
                            <th style={th}>Type</th>
                            <th style={th}>Transaction</th>
                            <th style={th}>Mode</th>
                            <th style={th}>Name / To Whom</th>
                            <th style={th}>Narration</th>
                            <th style={{ ...th, textAlign: 'right' }}>Amount (₹)</th>
                            <th style={{ ...th, textAlign: 'center' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="10" style={{ padding: '40px', textAlign: 'center', color: '#999' }}>Loading entries…</td>
                            </tr>
                        ) : filtered.length === 0 ? (
                            <tr>
                                <td colSpan="10" style={{ padding: '40px', textAlign: 'center', color: '#999' }}>
                                    No entries found{filterType !== 'All' ? ` for "${filterType}"` : ''}.
                                </td>
                            </tr>
                        ) : (
                            filtered.map((e, idx) => {
                                const txType = e.transactionType || e.category || '—';
                                return (
                                    <tr
                                        key={e.id}
                                        style={{
                                            borderBottom: '1px solid var(--glass-border)',
                                            background: idx % 2 === 0 ? 'transparent' : 'rgba(0,0,0,0.015)',
                                        }}
                                    >
                                        <td style={{ ...td, color: '#9ca3af', fontWeight: 500 }}>{idx + 1}</td>
                                        <td style={td}>
                                            {e.source === 'fee' ? (
                                                <span style={{ padding: '3px 10px', borderRadius: 12, fontSize: 11, fontWeight: 700, background: '#ede9fe', color: '#6d28d9', whiteSpace: 'nowrap' }}>🎓 Student Fee</span>
                                            ) : (
                                                <span style={{ padding: '3px 10px', borderRadius: 12, fontSize: 11, fontWeight: 700, background: '#dbeafe', color: '#1e40af', whiteSpace: 'nowrap' }}>🧾 Voucher</span>
                                            )}
                                        </td>
                                        <td style={td}>{e.date}</td>
                                        <td style={{ ...td, fontWeight: 700, color: 'var(--primary)' }}>{e.voucherNo}</td>
                                        <td style={td}>
                                            <span style={{
                                                padding: '3px 10px', borderRadius: 4, fontSize: 11, fontWeight: 700,
                                                background: e.voucherType === 'Bank' ? '#dbeafe' : '#fef9c3',
                                                color: e.voucherType === 'Bank' ? '#1e40af' : '#92400e'
                                            }}>
                                                {e.voucherType}
                                            </span>
                                        </td>
                                        <td style={td}>
                                            <span style={badgeStyle(txType)}>{txType}</span>
                                        </td>
                                        <td style={td}>
                                            <span style={modeBadge}>{e.transactionMode || '—'}</span>
                                        </td>
                                        <td style={{ ...td, fontWeight: 600 }}>{e.toWhom || '—'}</td>
                                        <td style={{ ...td, color: '#6b7280', fontSize: 12, fontStyle: 'italic' }}>{e.narration || '—'}</td>
                                        <td style={{
                                            ...td,
                                            textAlign: 'right',
                                            fontWeight: 700,
                                            color: txType === 'Receipt' ? '#166534' : '#991b1b',
                                            fontSize: 14
                                        }}>
                                            {txType === 'Receipt' ? '+' : '-'} ₹ {fmt(e.amount)}
                                        </td>
                                        <td style={{ ...td, textAlign: 'center' }}>
                                            <button 
                                                onClick={() => handlePrint(e)} 
                                                title="Print Receipt"
                                                style={{ color: '#3b82f6', background: 'none', border: 'none', cursor: 'pointer' }}
                                            >
                                                <Printer size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                    {filtered.length > 0 && (
                        <tfoot>
                            <tr style={{ background: 'rgba(0,0,0,0.04)', borderTop: '2px solid var(--glass-border)' }}>
                                <td colSpan="10" style={{ ...td, fontWeight: 700, textAlign: 'right', color: '#374151' }}>
                                    Total ({filtered.length} entries)
                                </td>
                                <td style={{ ...td, textAlign: 'right', fontWeight: 800, fontSize: 15, color: net >= 0 ? '#166534' : '#991b1b' }}>
                                    {net >= 0 ? '+' : ''}₹ {fmt(net)}
                                </td>
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>
                </>
            )}
        </Layout>
    );
};

const th = { padding: '12px 16px', fontWeight: 700, fontSize: 12, color: '#374151', textAlign: 'left' };
const td = { padding: '11px 16px', fontSize: 13 };

export default Journal;
