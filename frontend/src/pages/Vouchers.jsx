import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Layout from '../components/Layout';
import { JournalService, LedgerService, BankService, LeadService, AuthService } from '../services/api';
import { Plus, Trash2, Calendar, Printer } from 'lucide-react';
import { useOrganization } from '../context/OrganizationContext';

const TRANSACTION_MODES = ['Cash', 'IMPS', 'NEFT', 'RTGS', 'UPI', 'Cheque', 'Demand Draft', 'Other'];

const emptyForm = () => ({
    date: new Date().toISOString().split('T')[0],
    voucherNo: '',
    voucherType: 'Cash',
    transactionType: 'Payment',
    transactionMode: 'Cash',
    bankName: '',
    bankId: null,
    openingBalance: 0,
    toWhom: '',
    amount: '',
    narration: '',
    gstNumber: '',
    closingBalance: 0,
});

const Vouchers = () => {
    const location = useLocation();
    const canView = AuthService.hasPerm('accounts_vouchers_view');
    const canCreate = AuthService.hasPerm('accounts_vouchers_create');
    const canDelete = AuthService.hasPerm('accounts_vouchers_delete');
    const canPrint = AuthService.hasPerm('accounts_print');
    const canExport = AuthService.hasPerm('accounts_export');
    
    const { organization } = useOrganization();
    const [cashAccounts, setCashAccounts] = useState([]);
    const [ledgers, setLedgers] = useState([]);
    const [banks, setBanks] = useState([]);
    const [leads, setLeads] = useState([]);
    const [entries, setEntries] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [fromDate, setFromDate] = useState(new Date().toISOString().split('T')[0]);
    const [toDate, setToDate] = useState(new Date().toISOString().split('T')[0]);
    const [formData, setFormData] = useState({ ...emptyForm(), cashLedgerId: '' });

    useEffect(() => {
        if (canView) {
            loadLedgers();
            loadBanks();
            loadLeads();
            loadEntries();
        }
    }, [fromDate, toDate, canView]);

    useEffect(() => {
        if (ledgers.length > 0) {
            const filtered = ledgers.filter(l => l.name.toLowerCase() === 'cash');
            setCashAccounts(filtered);
            
            // Default select first cash account if current type is Cash
            if (formData.voucherType === 'Cash' && !formData.cashLedgerId && filtered.length > 0) {
                const mainCash = filtered.find(c => c.name.toLowerCase() === 'cash') || filtered[0];
                setFormData(prev => ({ 
                    ...prev, 
                    cashLedgerId: mainCash.id,
                    openingBalance: parseFloat(mainCash.balance) || parseFloat(mainCash.initialBalance) || 0
                }));
            }
        }
    }, [ledgers]);

    // Check for incoming transactionType from navigation state
    useEffect(() => {
        if (canView && location.state && location.state.category && leads.length > 0) {
            handleNewEntryWithCategory(location.state.category);
        }
    }, [location.state, leads, canView]);

    // Recalculate closing balance whenever amount or openingBalance or transactionType changes
    useEffect(() => {
        const amount = parseFloat(formData.amount || 0);
        const opening = parseFloat(formData.openingBalance || 0);
        const closing = formData.transactionType === 'Receipt'
            ? opening + amount
            : opening - amount;
        setFormData(prev => ({ ...prev, closingBalance: isNaN(closing) ? 0 : closing }));
    }, [formData.amount, formData.openingBalance, formData.transactionType]);

    const fetchVoucherNo = async (type) => {
        try {
            const res = await JournalService.getNextVoucher(type);
            return res.data.voucherNo;
        } catch (error) {
            console.error("Failed to fetch next voucher", error);
            return `JV/001`; // Fallback
        }
    };

    const handleNewEntryWithCategory = async (catName) => {
        if (!canCreate) return;
        const vNo = await fetchVoucherNo('Payment');
        const firstCash = cashAccounts[0];
        const fresh = { 
            ...emptyForm(), 
            date: new Date().toISOString().split('T')[0], 
            voucherNo: vNo, 
            toWhom: catName,
            voucherType: 'Cash',
            cashLedgerId: firstCash?.id || '',
            openingBalance: firstCash ? parseFloat(firstCash.balance || firstCash.initialBalance || 0) : 0
        };
        setFormData(fresh);
        setShowForm(true);
    };

    const loadLeads = async () => {
        try {
            const res = await LeadService.getAll();
            setLeads(res.data);
        } catch (error) {
            console.error(error);
        }
    };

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
            // Indian numbering system (2,2,3)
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

                    .main-table { width: 100%; border-collapse: collapse; border: 1.5px solid #000; margin-bottom: 0px; }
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
                        <div class="org-name">${orgInfo.name || 'ADMAR VENTURE (OPC) PVT LTD / EDGUIDE'}</div>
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
                                            <span class="detail-val" style="font-size: 14px;">${e.transactionMode} ${e.bankDetails ? '(' + e.bankDetails + ')' : ''}</span>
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

    const loadLedgers = async () => {
        try {
            const res = await LedgerService.getAll();
            setLedgers(res.data);
        } catch (error) {
            console.error(error);
        }
    };

    const loadBanks = async () => {
        try {
            const res = await BankService.getAll();
            const activeBanks = res.data.filter(b => b.status === 'Active');
            setBanks(activeBanks);
        } catch (error) {
            console.error(error);
        }
    };

    const handleVoucherTypeChange = (type) => {
        let opening = 0;
        let ledgerId = '';
        if (type === 'Cash' && cashAccounts.length > 0) {
            const mainCash = cashAccounts.find(c => c.name.toLowerCase() === 'cash') || cashAccounts[0];
            ledgerId = mainCash.id;
            opening = parseFloat(mainCash.balance) || parseFloat(mainCash.initialBalance) || 0;
        } else if (type === 'Bank' && banks.length > 0) {
            opening = parseFloat(banks[0].balance || 0);
        }
        
        const transactionMode = type === 'Cash' ? 'Cash' : 'NEFT';
        setFormData(prev => ({ 
            ...prev, 
            voucherType: type, 
            openingBalance: opening, 
            bankName: '', 
            bankId: null, 
            cashLedgerId: ledgerId,
            transactionMode 
        }));
    };

    const handleCashAccountChange = (ledgerId) => {
        const selected = cashAccounts.find(c => c.id === parseInt(ledgerId));
        setFormData(prev => ({
            ...prev,
            cashLedgerId: ledgerId,
            openingBalance: selected ? (parseFloat(selected.balance) || parseFloat(selected.initialBalance) || 0) : 0
        }));
    };

    const handleBankChange = (bankId) => {
        const selectedBank = banks.find(b => b.id === parseInt(bankId));
        setFormData(prev => ({
            ...prev,
            bankId: bankId,
            bankName: selectedBank ? selectedBank.bankName : '',
            openingBalance: selectedBank ? parseFloat(selectedBank.balance || 0) : 0
        }));
    };

    const handleField = async (field, value) => {
        if (field === 'transactionType') {
            const vNo = await fetchVoucherNo(value);
            setFormData(prev => ({ ...prev, [field]: value, voucherNo: vNo }));
        } else {
            setFormData(prev => ({ ...prev, [field]: value }));
        }
    };

    const loadEntries = async () => {
        try {
            const res = await JournalService.getDayBook(fromDate, toDate);
            setEntries(res.data);
        } catch (error) {
            console.error(error);
        }
    };

    const handleNewEntry = async () => {
        if (!canCreate) {
            alert("You do not have permission to create vouchers.");
            return;
        }
        const vNo = await fetchVoucherNo('Payment');
        
        let opening = 0;
        if (cashAccounts.length > 0) {
            const mainCash = cashAccounts.find(c => c.name.toLowerCase() === 'cash') || cashAccounts[0];
            opening = parseFloat(mainCash.balance) || parseFloat(mainCash.initialBalance) || 0;
            setFormData({ ...emptyForm(), date: new Date().toISOString().split('T')[0], voucherNo: vNo, openingBalance: opening, cashLedgerId: mainCash.id });
        } else {
            setFormData({ ...emptyForm(), date: new Date().toISOString().split('T')[0], voucherNo: vNo, openingBalance: opening });
        }
        setShowForm(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!canCreate) {
            alert("You do not have permission to post entries.");
            return;
        }
        try {
            const mainBankLedger = ledgers.find(l => l.name.toLowerCase() === 'bank');
            const mainCashLedger = ledgers.find(l => l.name.toLowerCase() === 'cash');

            let debitLedgerId, creditLedgerId;
            
            // Current simplified logic: if it's a "Cash" voucher, the other side is "Bank" ledger
            // and vice-versa. This behaves like a Contra entry.
            // TODO: In future, allow selecting the 'Other Side' ledger (Income/Expense/etc)
            
            const selectedLedgerId = formData.voucherType === 'Cash' 
                ? (formData.cashLedgerId || mainCashLedger?.id)
                : mainBankLedger?.id;

            const otherSideLedgerId = formData.voucherType === 'Cash'
                ? mainBankLedger?.id
                : (formData.cashLedgerId || mainCashLedger?.id);

            if (formData.transactionType === 'Receipt') {
                // Receipt: Selected account is Debited (+), Other side is Credited (-)
                debitLedgerId = selectedLedgerId;
                creditLedgerId = otherSideLedgerId;
            } else {
                // Payment: Selected account is Credited (-), Other side is Debited (+)
                debitLedgerId = otherSideLedgerId;
                creditLedgerId = selectedLedgerId;
            }

            await JournalService.create({
                ...formData,
                debitLedgerId,
                creditLedgerId,
                category: formData.transactionType, // backward compat
            });

            setShowForm(false);
            setFormData({ ...emptyForm(), cashLedgerId: cashAccounts[0]?.id || '' });
            loadEntries();
            loadBanks();
            loadLedgers();
        } catch (error) {
            console.error(error);
            alert("Failed to post entry: " + (error.response?.data?.message || error.message));
        }
    };

    const handleDelete = async (id) => {
        if (!canDelete) {
            alert("You do not have permission to delete vouchers.");
            return;
        }
        if (window.confirm("Are you sure you want to delete this voucher entry?")) {
            try {
                await JournalService.delete(id);
                loadEntries();
            } catch (error) {
                console.error(error);
            }
        }
    };

    const fmt = (n) => parseFloat(n || 0).toFixed(2);

    return (
        <Layout>
            {!canView ? (
                <div style={{ padding: '40px', textAlign: 'center' }}>
                    <h2 style={{ color: '#ef4444' }}>Access Denied</h2>
                    <p>You do not have permission to view the Vouchers Management page.</p>
                </div>
            ) : (
                <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1>Vouchers</h1>
                <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Calendar size={18} color="#666" />
                        <input
                            type="date"
                            className="input-field"
                            style={{ width: '130px' }}
                            value={fromDate}
                            onChange={e => setFromDate(e.target.value)}
                        />
                        <span style={{ color: '#666', fontSize: '14px', fontWeight: 500 }}>to</span>
                        <input
                            type="date"
                            className="input-field"
                            style={{ width: '130px' }}
                            value={toDate}
                            onChange={e => setToDate(e.target.value)}
                        />
                    </div>
                    {canCreate && (
                        <button
                            className="btn-primary"
                            onClick={handleNewEntry}
                            style={{ background: 'var(--primary)', border: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}
                        >
                            <Plus size={18} /> New Entry
                        </button>
                    )}
                </div>
            </div>

            {showForm && (
                <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px' }}>
                    <h3 style={{ marginBottom: '20px', fontSize: '16px', fontWeight: 700 }}>Add Voucher Entry</h3>
                    <form onSubmit={handleSubmit}>
                        {/* Row 1: Date | Voucher No | Voucher Type | Bank Select */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                            <div>
                                <label style={labelStyle}>1. Date</label>
                                <input
                                    className="input-field"
                                    type="date"
                                    value={formData.date}
                                    onChange={e => handleField('date', e.target.value)}
                                    required
                                />
                            </div>
                            <div>
                                <label style={labelStyle}>2. Voucher No <span style={{ color: '#10b981', fontSize: 11 }}>(Auto)</span></label>
                                <input
                                    className="input-field"
                                    value={formData.voucherNo}
                                    onChange={e => handleField('voucherNo', e.target.value)}
                                    placeholder="JV/001"
                                    required
                                    style={{ background: '#f9fafb' }}
                                />
                            </div>
                            <div>
                                <label style={labelStyle}>3. Voucher Type</label>
                                <select
                                    className="input-field"
                                    value={formData.voucherType}
                                    onChange={e => handleVoucherTypeChange(e.target.value)}
                                >
                                    <option value="Cash">Cash</option>
                                    <option value="Bank">Bank</option>
                                </select>
                            </div>
                            {formData.voucherType !== 'Cash' && (
                                <div>
                                    <label style={labelStyle}>4. Bank Account</label>
                                    <select
                                        className="input-field"
                                        value={formData.bankId || ''}
                                        onChange={e => handleBankChange(e.target.value)}
                                        required
                                    >
                                        <option value="">Select Bank</option>
                                        {banks.map(b => (
                                            <option key={b.id} value={b.id}>{b.bankName} — {b.accountName}</option>
                                        ))}
                                    </select>
                                </div>
                            )}
                        </div>

                        {/* Row 2: Opening Balance | Transaction Type | Transaction Mode | To Whom */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                            <div>
                                <label style={labelStyle}>5. Opening Balance (₹)</label>
                                <input
                                    className="input-field"
                                    type="number"
                                    value={formData.openingBalance}
                                    readOnly
                                    style={{ background: '#f3f4f6', fontWeight: 600, color: '#374151' }}
                                />
                            </div>
                            <div>
                                <label style={labelStyle}>6. Transaction Type</label>
                                <select
                                    className="input-field"
                                    value={formData.transactionType}
                                    onChange={e => handleField('transactionType', e.target.value)}
                                >
                                    <option value="Payment">Payment</option>
                                    <option value="Receipt">Receipt</option>
                                </select>
                            </div>
                            <div>
                                <label style={labelStyle}>7. Transaction Mode</label>
                                <select
                                    className="input-field"
                                    value={formData.transactionMode}
                                    onChange={e => handleField('transactionMode', e.target.value)}
                                >
                                    {TRANSACTION_MODES.map(m => (
                                        <option key={m} value={m}>{m}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label style={labelStyle}>8. To Whom</label>
                                <input
                                    className="input-field"
                                    placeholder="Payee / Received from..."
                                    value={formData.toWhom}
                                    onChange={e => handleField('toWhom', e.target.value)}
                                />
                            </div>
                        </div>

                        {/* Row 3: Amount | Narration | Closing Balance */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 2fr 1fr', gap: '15px', marginBottom: '20px' }}>
                            <div>
                                <label style={labelStyle}>9. Amount (₹)</label>
                                <input
                                    className="input-field"
                                    type="number"
                                    placeholder="0.00"
                                    value={formData.amount}
                                    onChange={e => handleField('amount', e.target.value)}
                                    required
                                    min="0.01"
                                    step="0.01"
                                />
                            </div>
                            <div>
                                <label style={labelStyle}>10. GST Number <span style={{ color: '#94a3b8', fontSize: 11 }}>(Optional)</span></label>
                                <input
                                    className="input-field"
                                    placeholder="22AAAAA0000A1Z5"
                                    value={formData.gstNumber || ''}
                                    onChange={e => handleField('gstNumber', e.target.value)}
                                />
                            </div>
                            <div style={{ gridColumn: 'span 1' }}>
                                <label style={labelStyle}>11. Narration / Description</label>
                                <input
                                    className="input-field"
                                    placeholder="Enter narration..."
                                    value={formData.narration}
                                    onChange={e => handleField('narration', e.target.value)}
                                />
                            </div>
                            <div>
                                <label style={labelStyle}>12. Closing Balance (₹)</label>
                                <input
                                    className="input-field"
                                    type="number"
                                    value={fmt(formData.closingBalance)}
                                    readOnly
                                    style={{
                                        background: '#f3f4f6',
                                        fontWeight: 700,
                                        color: formData.closingBalance < 0 ? '#dc2626' : '#166534'
                                    }}
                                />
                            </div>
                        </div>

                        {/* Actions */}
                        <div style={{ textAlign: 'right', borderTop: '1px solid var(--glass-border)', paddingTop: '16px' }}>
                            <button
                                type="button"
                                onClick={() => { setShowForm(false); setFormData(emptyForm()); }}
                                style={{ marginRight: 10, padding: '8px 20px', border: 'none', background: '#e5e7eb', borderRadius: 6, cursor: 'pointer', fontWeight: 500 }}
                            >
                                Cancel
                            </button>
                            <button type="submit" className="btn-primary" style={{ padding: '8px 24px' }}>
                                Post Entry
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Table */}
            <div className="glass-panel" style={{ padding: '0', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '900px' }}>
                    <thead>
                        <tr style={{ background: 'rgba(0,0,0,0.05)', borderBottom: '1px solid var(--glass-border)' }}>
                            <th style={th}>Date</th>
                            <th style={th}>Voucher No</th>
                            <th style={th}>Type</th>
                            <th style={th}>Mode</th>
                            <th style={th}>To Whom</th>
                            <th style={th}>GST No</th>
                            <th style={th}>Opening (₹)</th>
                            <th style={th}>Amount (₹)</th>
                            <th style={th}>Closing (₹)</th>
                            <th style={{ ...th, textAlign: 'right' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {entries.length > 0 ? entries.map(e => (
                            <tr key={e.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                <td style={td}>{e.date}</td>
                                <td style={{ ...td, fontWeight: 600 }}>{e.voucherNo}</td>
                                <td style={td}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                        <span style={{
                                            padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700,
                                            background: e.voucherType === 'Bank' ? '#dbeafe' : '#fef9c3',
                                            color: e.voucherType === 'Bank' ? '#1e40af' : '#92400e'
                                        }}>
                                            {e.voucherType === 'Cash' 
                                                ? (e.transactionType === 'Receipt' ? e.debitLedger?.name : e.creditLedger?.name) || 'Cash'
                                                : e.bankName || e.voucherType}
                                        </span>
                                        <span style={{
                                            padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700,
                                            background: (e.transactionType || e.category) === 'Receipt' ? '#dcfce7' : '#fee2e2',
                                            color: (e.transactionType || e.category) === 'Receipt' ? '#166534' : '#991b1b'
                                        }}>{e.transactionType || e.category}</span>
                                    </div>
                                    {e.narration && (
                                        <div style={{ fontSize: '11px', color: '#666', fontStyle: 'italic', marginTop: 4 }}>{e.narration}</div>
                                    )}
                                </td>
                                <td style={td}>
                                    <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11, background: '#f3f4f6', fontWeight: 600 }}>
                                        {e.transactionMode || '—'}
                                    </span>
                                    {e.bankDetails && (
                                        <div style={{ fontSize: 11, color: '#0369a1', marginTop: 4 }}>{e.bankDetails}</div>
                                    )}
                                </td>
                                <td style={td}>{e.toWhom || '—'}</td>
                                <td style={{ ...td, fontSize: 11, color: '#475569' }}>{e.gstNumber || '—'}</td>
                                <td style={{ ...td, color: '#374151', fontWeight: 500 }}>₹ {fmt(e.openingBalance)}</td>
                                <td style={{ ...td, fontWeight: 700, color: (e.transactionType || e.category) === 'Receipt' ? '#166534' : '#991b1b' }}>
                                    {(e.transactionType || e.category) === 'Receipt' ? '+' : '-'} ₹ {fmt(e.amount)}
                                </td>
                                <td style={{ ...td, fontWeight: 700, color: parseFloat(e.closingBalance) < 0 ? '#dc2626' : '#166534' }}>
                                    ₹ {fmt(e.closingBalance)}
                                </td>
                                <td style={{ ...td, textAlign: 'right', whiteSpace: 'nowrap' }}>
                                    {canPrint && (
                                        <button 
                                            onClick={() => handlePrint(e)} 
                                            title="Print Receipt"
                                            style={{ color: '#3b82f6', background: 'none', border: 'none', cursor: 'pointer', marginRight: 10 }}
                                        >
                                            <Printer size={18} />
                                        </button>
                                    )}
                                    <button onClick={() => handleDelete(e.id)} style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer' }}>
                                        <Trash2 size={18} />
                                    </button>
                                </td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan="11" style={{ padding: '30px', textAlign: 'center', color: '#666' }}>
                                    No voucher entries found for this date
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
                </>
            )}
        </Layout>
    );
};

const labelStyle = { display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 5 };
const th = { padding: '12px 15px', fontWeight: 600, fontSize: 13 };
const td = { padding: '12px 15px', fontSize: 13 };

export default Vouchers;
