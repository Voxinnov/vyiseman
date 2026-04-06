import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import EmojiPicker from '../components/EmojiPicker';
import { X, Phone, MapPin, Clock, Banknote, Printer, GraduationCap, Smile } from 'lucide-react';
import { LeadService, FollowUpService, LeadFeeService, JournalService, LedgerService, StatusService, AuthService } from '../services/api';

import { useOrganization } from '../context/OrganizationContext';


const ApplicationDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { organization } = useOrganization();
    const [selectedLead, setSelectedLead] = useState(null);
    const [loading, setLoading] = useState(true);

    const [showFollowUp, setShowFollowUp] = useState(false);
    const [followUpHistory, setFollowUpHistory] = useState([]);
    const [newFollowUp, setNewFollowUp] = useState({ title: '', remarks: '', nextFollowUpDate: '' });

    const [showFees, setShowFees] = useState(false);
    const [feeData, setFeeData] = useState({ totalFee: 0, paid: 0, balance: 0, payments: [], remarks: '' });
    const [newPayment, setNewPayment] = useState({ amount: '', mode: 'Cash', remarks: '', paymentDate: '' });

    const [showCollegeFees, setShowCollegeFees] = useState(false);
    const [collegeEntries, setCollegeEntries] = useState([]);
    const [ledgers, setLedgers] = useState([]);
    const [newCollegeEntry, setNewCollegeEntry] = useState({ amount: '', mode: 'Cash', remarks: '', date: new Date().toISOString().split('T')[0] });
    const [statuses, setStatuses] = useState([]);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);


    useEffect(() => {
        loadData();
        loadStatuses();
    }, [id]);

    const loadStatuses = async () => {
        try {
            const res = await StatusService.getAll();
            setStatuses(res.data);
        } catch (e) {
            console.error("Error loading statuses", e);
        }
    };

    const loadData = async () => {
        try {
            setLoading(true);
            const res = await LeadService.get(id);
            let lead = res.data;

            // Safe parse qualifications
            if (lead.qualificationsList && typeof lead.qualificationsList === 'string') {
                try {
                    lead.qualifications = JSON.parse(lead.qualificationsList);
                } catch (e) {
                    console.error("Failed to parse qualificationsList", e);
                    lead.qualifications = [];
                }
            } else {
                lead.qualifications = [];
            }

            setSelectedLead(lead);
        } catch (error) {
            console.error("Error loading application details:", error);
            alert("Error loading details");
            navigate('/leads');
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (newStatus) => {
        try {
            await LeadService.update(selectedLead.id, { followUpStatus: newStatus });
            setSelectedLead(prev => ({ ...prev, followUpStatus: newStatus }));
        } catch (error) {
            alert("Failed to update status");
        }
    };

    const handleAdmissionStatusUpdate = async (newStatus) => {
        try {
            await LeadService.update(selectedLead.id, { admissionStatus: newStatus });
            setSelectedLead(prev => ({ ...prev, admissionStatus: newStatus }));
        } catch (error) {
            alert("Failed to update admission status");
        }
    };

    // Follow Up
    const toggleFollowUp = async () => {
        if (!showFollowUp) {
            try {
                const res = await FollowUpService.getByLead(selectedLead.id);
                setFollowUpHistory(res.data);
            } catch (e) { console.error(e); }
        }
        setShowFollowUp(!showFollowUp);
    };

    const submitFollowUp = async (e) => {
        e.preventDefault();
        try {
            await FollowUpService.create({ ...newFollowUp, leadId: selectedLead.id });
            const res = await FollowUpService.getByLead(selectedLead.id);
            setFollowUpHistory(res.data);
            setNewFollowUp({ title: '', remarks: '', nextFollowUpDate: '' });
        } catch (e) { alert("Failed to add follow up"); }
    };

    const logCallAndRedirect = async (type, number = null) => {
        const targetNumber = number || selectedLead.phone;
        const phoneNum = targetNumber ? String(targetNumber).replace(/[^0-9]/g, '') : '';
        
        try {
            await FollowUpService.create({
                title: `${type} Call Initiated`,
                remarks: `${type} call was initiated to ${targetNumber}${number ? ' (Alternative)' : ''}.`,
                leadId: selectedLead.id
            });
            try {
                const res = await FollowUpService.getByLead(selectedLead.id);
                setFollowUpHistory(res.data);
            } catch (e) {
                console.error(e);
            }
        } catch (e) {
            console.error("Failed to log call follow up", e);
        }

        if (type === 'WhatsApp') {
            // For 10 digit numbers, assume India (+91). For others, use as is (already contains country code if stored with +)
            const waNumber = phoneNum.length === 10 ? `91${phoneNum}` : phoneNum;
            window.open(`https://wa.me/${waNumber}`, '_blank');
        } else {
            // For tel links, prepend + if it looks like it has a country code, or just use the number
            const telNumber = phoneNum.length > 10 ? `+${phoneNum}` : phoneNum;
            window.location.href = `tel:${telNumber}`;
        }
    };

    // Fees
    const toggleFees = async () => {
        if (!showFees) {
            setShowFollowUp(false); // Close follow up if open to avoid clutter?
            loadFees();
        }
        setShowFees(!showFees);
    };

    const loadFees = async () => {
        try {
            const res = await LeadFeeService.getDetails(selectedLead.id);
            const data = res.data;
            const paid = data.payments ? data.payments.reduce((acc, p) => acc + parseFloat(p.amount), 0) : 0;
            const balance = parseFloat(data.totalFee || 0) - paid;
            setFeeData({ ...data, paid, balance, payments: data.payments || [] });
        } catch (e) { console.error(e); }
    };

    const handleUpdateFee = async () => {
        try {
            await LeadFeeService.updateTotalFee(selectedLead.id, { totalFee: feeData.totalFee, remarks: feeData.remarks });
            loadFees();
            alert("Fee Structure Updated");
        } catch (e) { alert("Error updating fee"); }
    };

    const handleAddPayment = async (e) => {
        e.preventDefault();
        try {
            await LeadFeeService.addPayment(selectedLead.id, newPayment);
            setNewPayment({ amount: '', mode: 'Cash', remarks: '', paymentDate: '' });
            loadFees();
            alert("Payment Added");
        } catch (e) { alert("Error adding payment"); }
    };

    const deletePayment = async (pid) => {
        if (window.confirm("Delete this payment?")) {
            try {
                await LeadFeeService.deletePayment(pid);
                loadFees();
            } catch (e) { alert("Error deleting payment"); }
        }
    };

    // College Fees (Journal Entries)
    const toggleCollegeFees = async () => {
        if (!showCollegeFees) {
            setShowFees(false);
            setShowFollowUp(false);
            loadCollegeFees();
            loadLedgers();
        }
        setShowCollegeFees(!showCollegeFees);
    };

    const loadLedgers = async () => {
        try {
            const res = await LedgerService.getAll();
            setLedgers(res.data);
        } catch (e) { console.error(e); }
    };

    const loadCollegeFees = async () => {
        try {
            // Fetch all journal entries for this student by category (student name)
            const res = await JournalService.getAll();
            const entries = res.data.filter(e => e.category === selectedLead.name);
            setCollegeEntries(entries);
        } catch (e) { console.error(e); }
    };

    const handleAddCollegeEntry = async (e) => {
        e.preventDefault();
        try {
            const cashLedger = ledgers.find(l => l.name.toLowerCase() === 'cash');
            const bankLedger = ledgers.find(l => l.name.toLowerCase() === 'bank');

            let creditLedgerId;
            if (newCollegeEntry.mode === 'Cash') {
                creditLedgerId = cashLedger?.id || 1;
            } else {
                creditLedgerId = bankLedger?.id || 2;
            }

            // For receipt, we debit Cash/Bank and credit some Income/Student ledger.
            // But here we'll follow minimal logic to match what Journal.jsx does.
            const nextVoucher = await JournalService.getNextVoucher();

            await JournalService.create({
                date: newCollegeEntry.date,
                voucherNo: nextVoucher.data.voucherNo,
                voucherType: newCollegeEntry.mode === 'Cash' ? 'Cash' : 'Bank',
                amount: newCollegeEntry.amount,
                narration: newCollegeEntry.remarks || `College Fees - ${selectedLead.name}`,
                category: selectedLead.name,
                debitLedgerId: creditLedgerId, // Recipient ledger
                creditLedgerId: 2, // Dummy credit ledger for now, or maybe a dedicated "College Fees" ledger if it exists
                bankDetails: newCollegeEntry.mode !== 'Cash' ? newCollegeEntry.mode : ''
            });

            setNewCollegeEntry({ amount: '', mode: 'Cash', remarks: '', date: new Date().toISOString().split('T')[0] });
            loadCollegeFees();
            alert("College Fee Entry Added");
        } catch (e) { alert("Error adding college fee: " + e.message); }
    };

    const deleteCollegeEntry = async (id) => {
        if (window.confirm("Delete this journal entry?")) {
            try {
                await JournalService.delete(id);
                loadCollegeFees();
            } catch (e) { alert("Error deleting entry"); }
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

    const printReceipt = (payment) => {
        const win = window.open('', '', 'width=800,height=900');
        const orgInfo = organization || {};
        win.document.write(`
            <html>
                <head>
                <title>Receipt Fee #${payment.id}</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body { font-family: Arial, sans-serif; padding: 40px; color: #000; line-height: 1.4; }
                    
                    .header-container { text-align: center; margin-bottom: 20px; position: relative; min-height: 120px; }
                    .org-logo { position: absolute; left: 0; top: 0; width: 120px; height: 60px; object-fit: contain; }
                    .org-name { font-size: 18px; font-weight: bold; margin-bottom: 2px; text-transform: uppercase; }
                    .org-details { font-size: 14px; line-height: 1.2; }
                    .computer-gen { font-size: 12px; margin: 5px 0; }
                    
                    .receipt-title { text-align: center; font-size: 18px; font-weight: bold; margin: 20px 0; }
                    
                    .tracking-row { display: flex; justify-content: space-between; margin-bottom: 15px; font-size: 16px; }
                    .bold-val { font-weight: bold; }

                    .main-table { width: 100%; border-collapse: collapse; border: 1.5px solid #000; }
                    .main-table th { border: 1px solid #000; padding: 8px; text-align: center; font-size: 16px; font-weight: normal; }
                    .main-table td { border-left: 1px solid #000; border-right: 1px solid #000; padding: 10px; vertical-align: top; min-height: 350px; }
                    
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
                            ${orgInfo.address || 'Organization Address Line 1'}<br/>
                            ${orgInfo.city || 'Location Details'}<br/>
                            ${orgInfo.contactNumber ? 'MOB: ' + orgInfo.contactNumber : ''}<br/>
                            <div class="computer-gen">THIS IS A COMPUTER GENERATED DOCUMENT</div>
                            ${orgInfo.gstNumber ? 'CIN/GST: ' + orgInfo.gstNumber : ''}<br/>
                            E-Mail : ${orgInfo.email || 'support@vyiseman.mail'}
                        </div>
                    </div>

                    <div class="receipt-title">Receipt Voucher</div>

                    <div class="tracking-row">
                         <div>No. : <span class="bold-val">REC/${payment.id}/${new Date().getFullYear()}</span></div>
                         <div>Dated : <span class="bold-val">${new Date(payment.paymentDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' }).replace(/ /g, '-')}</span></div>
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
                                            <span class="detail-val">${selectedLead.name}</span>
                                        </div>
                                    </div>

                                    <div>
                                        <div class="detail-row">
                                            <span class="detail-label">Through :</span>
                                            <span class="detail-val" style="font-size: 14px;">${payment.mode || '—'}</span>
                                        </div>
                                        <div class="detail-row">
                                            <span class="detail-label">On Account of :</span>
                                            <span class="detail-val" style="font-size: 14px;">${payment.remarks || 'Course Admission Fee (' + (selectedLead.preferredCourse || '-') + ')'}</span>
                                        </div>
                                        <div class="amount-in-words">
                                            <span class="detail-label" style="padding-left: 0;">Amount (in words) :</span>
                                            <span>${numberToWords(parseFloat(payment.amount))}</span>
                                        </div>
                                    </div>
                                </td>
                                <td style="text-align: right; position: relative;">
                                    <div style="font-weight: bold; font-size: 18px; position: absolute; top: 10px; right: 10px;">
                                        ${parseFloat(payment.amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </div>
                                    
                                    <div class="total-box" style="position: absolute; bottom: 0; right: 0; left: 0; background: #fff;">
                                        ₹ ${parseFloat(payment.amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
        win.document.close();
    };


    if (loading || !selectedLead) {
        return <Layout><div style={{ padding: 40 }}>Loading Details...</div></Layout>;
    }

    return (
        <Layout>
            <div style={{ maxWidth: '1000px', margin: '0 auto', background: 'white', minHeight: '80vh', padding: 40, borderRadius: 12, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', position: 'relative' }}>

                {/* COLLEGE FEES Side Panel */}
                {showCollegeFees && (
                    <div style={{
                        position: 'absolute', top: 0, right: 0, bottom: 0, width: 400, background: 'white',
                        boxShadow: '-5px 0 15px rgba(0,0,0,0.1)', zIndex: 20, padding: 20, borderLeft: '1px solid #eee',
                        display: 'flex', flexDirection: 'column'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                            <h3 style={{ margin: 0, fontSize: 16 }}>College Fees Management</h3>
                            <button onClick={() => setShowCollegeFees(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
                        </div>

                        <div style={{ marginBottom: 20, background: '#f8fafc', padding: 15, borderRadius: 8 }}>
                            <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Total Paid (College Fees)</div>
                            <div style={{ fontWeight: 700, color: 'var(--primary)', fontSize: 24, marginTop: 5 }}>
                                ₹ {collegeEntries.reduce((acc, e) => acc + parseFloat(e.amount), 0).toFixed(2)}
                            </div>
                        </div>

                        <div style={{ marginBottom: 20, paddingTop: 15, borderTop: '1px solid #eee' }}>
                            <h4 style={{ fontSize: 13, marginBottom: 10 }}>Add College Fee Entry</h4>
                            <form onSubmit={handleAddCollegeEntry}>
                                <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                                    <input type="number" className="input-field" placeholder="Amount" value={newCollegeEntry.amount} onChange={e => setNewCollegeEntry({ ...newCollegeEntry, amount: e.target.value })} required style={{ flex: 1 }} />
                                    <select className="input-field" value={newCollegeEntry.mode} onChange={e => setNewCollegeEntry({ ...newCollegeEntry, mode: e.target.value })} style={{ width: 100 }}>
                                        <option value="Cash">Cash</option>
                                        <option value="UPI">UPI</option>
                                        <option value="Bank">Bank</option>
                                    </select>
                                </div>
                                <input type="date" className="input-field" value={newCollegeEntry.date} onChange={e => setNewCollegeEntry({ ...newCollegeEntry, date: e.target.value })} style={{ marginBottom: 10 }} />
                                <input className="input-field" placeholder="Remarks (Narration)" value={newCollegeEntry.remarks} onChange={e => setNewCollegeEntry({ ...newCollegeEntry, remarks: e.target.value })} style={{ marginBottom: 10 }} />
                                <button type="submit" className="btn-primary" style={{ width: '100%', background: 'var(--primary)' }}>Record College Fee</button>
                            </form>
                        </div>

                        <h4 style={{ fontSize: 13, marginBottom: 10, borderTop: '1px solid #eee', paddingTop: 15 }}>Recent Entries (Journal)</h4>
                        <div style={{ flex: 1, overflowY: 'auto', marginBottom: 20 }}>
                            {collegeEntries.map(item => (
                                <div key={item.id} style={{ marginBottom: 10, padding: 10, border: '1px solid #eee', borderRadius: 6, fontSize: 13 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ fontWeight: 700 }}>₹ {item.amount}</span>
                                        <span style={{ fontSize: 11, color: '#666' }}>{item.date}</span>
                                    </div>
                                    <div style={{ color: '#666', fontSize: 12, margin: '4px 0' }}>{item.narration} ({item.voucherType})</div>
                                    <div style={{ display: 'flex', gap: 10, marginTop: 5 }}>
                                        <button onClick={() => deleteCollegeEntry(item.id)} style={{ color: 'red', border: 'none', background: 'none', fontSize: 11, cursor: 'pointer' }}>Delete</button>
                                    </div>
                                </div>
                            ))}
                            {collegeEntries.length === 0 && <div style={{ textAlign: 'center', color: '#999', fontSize: 13 }}>No college fees recorded yet.</div>}
                        </div>
                    </div>
                )}

                <button onClick={() => navigate('/leads')} style={{ marginBottom: 20, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, color: '#666' }}>
                    ← Back to Applications
                </button>

                <div style={{ position: 'absolute', top: 40, right: 40, display: 'flex', gap: 15, alignItems: 'center' }}>
                    {(['completed', 'converted'].includes(String(selectedLead.followUpStatus || '').toLowerCase()) || ['completed', 'converted'].includes(String(selectedLead.status || '').toLowerCase())) && (
                        <button onClick={toggleCollegeFees} style={{ background: 'none', border: 'none', cursor: 'pointer', color: showCollegeFees ? 'var(--primary)' : '#666', padding: '5px' }} title="College Fees Management">
                            <GraduationCap size={24} />
                        </button>
                    )}
                    <button onClick={toggleFees} style={{ background: 'none', border: 'none', cursor: 'pointer', color: showFees ? 'var(--primary)' : '#666' }} title="Fees Management">
                        <Banknote size={24} />
                    </button>
                    <button onClick={toggleFollowUp} style={{ background: 'none', border: 'none', cursor: 'pointer', color: showFollowUp ? 'var(--primary)' : '#666' }} title="Follow Up History">
                        <Clock size={24} />
                    </button>
                    <button onClick={() => logCallAndRedirect('WhatsApp')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#25D366' }} title="WhatsApp Call">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" width="24" height="24" fill="currentColor">
                            <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157.1zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/>
                        </svg>
                    </button>
                    <button onClick={() => logCallAndRedirect('Normal')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary)' }} title="Normal Call">
                        <Phone size={24} />
                    </button>
                </div>

                {/* FEES Side Panel (Absolute within relative container) */}
                {showFees && (
                    <div style={{
                        position: 'absolute', top: 0, right: 0, bottom: 0, width: 400, background: 'white',
                        boxShadow: '-5px 0 15px rgba(0,0,0,0.1)', zIndex: 20, padding: 20, borderLeft: '1px solid #eee',
                        display: 'flex', flexDirection: 'column'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                            <h3 style={{ margin: 0, fontSize: 16 }}>Fees Management</h3>
                            <button onClick={() => setShowFees(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
                        </div>

                        <div style={{ marginBottom: 20, background: '#f8fafc', padding: 15, borderRadius: 8 }}>
                            <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Total Fee (Agreed)</label>
                            <div style={{ display: 'flex', gap: 10, marginTop: 5 }}>
                                <input type="number" className="input-field" value={feeData.totalFee} onChange={(e) => setFeeData({ ...feeData, totalFee: e.target.value })} />
                                <button onClick={handleUpdateFee} style={{ background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 4, padding: '0 15px', cursor: 'pointer' }}>Save</button>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 15 }}>
                                <div style={{ background: '#dcfce7', padding: 10, borderRadius: 6 }}>
                                    <div style={{ fontSize: 11, color: '#166534' }}>Paid</div>
                                    <div style={{ fontWeight: 700, color: '#166534' }}>₹ {feeData.paid.toFixed(2)}</div>
                                </div>
                                <div style={{ background: '#fee2e2', padding: 10, borderRadius: 6 }}>
                                    <div style={{ fontSize: 11, color: '#991b1b' }}>Balance</div>
                                    <div style={{ fontWeight: 700, color: '#991b1b' }}>₹ {feeData.balance.toFixed(2)}</div>
                                </div>
                            </div>
                        </div>

                        <div style={{ marginBottom: 20, paddingTop: 15, borderTop: '1px solid #eee' }}>
                            <h4 style={{ fontSize: 13, marginBottom: 10 }}>Add Payment</h4>
                            <form onSubmit={handleAddPayment}>
                                <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                                    <input type="number" className="input-field" placeholder="Amount" value={newPayment.amount} onChange={e => setNewPayment({ ...newPayment, amount: e.target.value })} required style={{ flex: 1 }} />
                                    <select className="input-field" value={newPayment.mode} onChange={e => setNewPayment({ ...newPayment, mode: e.target.value })} style={{ width: 100 }}>
                                        <option value="Cash">Cash</option>
                                        <option value="UPI">UPI</option>
                                        <option value="Bank">Bank</option>
                                        <option value="Cheque">Cheque</option>
                                    </select>
                                </div>
                                <input type="date" className="input-field" value={newPayment.paymentDate} onChange={e => setNewPayment({ ...newPayment, paymentDate: e.target.value })} style={{ marginBottom: 10 }} />
                                <input className="input-field" placeholder="Remarks" value={newPayment.remarks} onChange={e => setNewPayment({ ...newPayment, remarks: e.target.value })} style={{ marginBottom: 10 }} />
                                <button type="submit" className="btn-primary" style={{ width: '100%' }}>Record Payment</button>
                            </form>
                        </div>

                        <h4 style={{ fontSize: 13, marginBottom: 10, borderTop: '1px solid #eee', paddingTop: 15 }}>Payment History</h4>
                        <div style={{ flex: 1, overflowY: 'auto', marginBottom: 20 }}>
                            {feeData.payments.map(item => (
                                <div key={item.id} style={{ marginBottom: 10, padding: 10, border: '1px solid #eee', borderRadius: 6, fontSize: 13 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ fontWeight: 700 }}>₹ {item.amount}</span>
                                        <span style={{ fontSize: 11, color: '#666' }}>{item.paymentDate}</span>
                                    </div>
                                    <div style={{ color: '#666', fontSize: 12, margin: '4px 0' }}>{item.remarks || 'No remarks'} ({item.mode})</div>
                                    <div style={{ display: 'flex', gap: 10, marginTop: 5 }}>
                                        <button 
                                            onClick={() => printReceipt(item)} 
                                            title="Print Receipt"
                                            style={{ color: '#3b82f6', background: 'none', border: 'none', cursor: 'pointer', marginRight: 10 }}
                                        >
                                            <Printer size={18} />
                                        </button>
                                        <button onClick={() => deletePayment(item.id)} style={{ color: 'red', border: 'none', background: 'none', fontSize: 11, cursor: 'pointer' }}>Delete</button>
                                    </div>
                                </div>
                            ))}
                            {feeData.payments.length === 0 && <div style={{ textAlign: 'center', color: '#999', fontSize: 13 }}>No payments recorded.</div>}
                        </div>
                    </div>
                )}

                {/* Follow Up Side Panel */}
                {showFollowUp && (
                    <div style={{
                        position: 'absolute', top: 0, right: 0, bottom: 0, width: 350, background: 'white',
                        boxShadow: '-5px 0 15px rgba(0,0,0,0.1)', zIndex: 20, padding: 20, borderLeft: '1px solid #eee',
                        display: 'flex', flexDirection: 'column'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                            <h3 style={{ margin: 0, fontSize: 16 }}>Follow Up History</h3>
                            <button onClick={() => setShowFollowUp(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
                        </div>

                        <div style={{ marginBottom: 20 }}>
                            <h4 style={{ fontSize: 13, marginBottom: 10 }}>Add Follow Up</h4>
                            <form onSubmit={submitFollowUp}>
                                <input className="input-field" placeholder="Title" value={newFollowUp.title} onChange={e => setNewFollowUp({ ...newFollowUp, title: e.target.value })} required style={{ marginBottom: 10 }} />
                                <div style={{ position: 'relative', marginBottom: 10 }}>
                                    <textarea 
                                        className="input-field" 
                                        placeholder="Remarks" 
                                        value={newFollowUp.remarks} 
                                        onChange={e => setNewFollowUp({ ...newFollowUp, remarks: e.target.value })} 
                                        style={{ minHeight: 80, paddingRight: '40px' }} 
                                    />
                                    <button 
                                        type="button" 
                                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                        style={{
                                            position: 'absolute',
                                            right: '10px',
                                            top: '10px',
                                            background: 'none',
                                            border: 'none',
                                            cursor: 'pointer',
                                            color: '#64748b'
                                        }}
                                    >
                                        <Smile size={18} />
                                    </button>
                                    {showEmojiPicker && (
                                        <EmojiPicker 
                                            onEmojiSelect={(emoji) => setNewFollowUp({ ...newFollowUp, remarks: newFollowUp.remarks + emoji })}
                                            onClose={() => setShowEmojiPicker(false)}
                                        />
                                    )}
                                </div>

                                <label style={{ fontSize: 11, display: 'block', marginBottom: 2 }}>Next Follow Up</label>
                                <input type="date" className="input-field" value={newFollowUp.nextFollowUpDate} onChange={e => setNewFollowUp({ ...newFollowUp, nextFollowUpDate: e.target.value })} style={{ marginBottom: 10 }} />
                                <button type="submit" className="btn-primary" style={{ width: '100%' }}>Add Follow Up</button>
                            </form>
                        </div>

                        <div style={{ borderTop: '1px solid #eee', paddingTop: 15, flex: 1, overflowY: 'auto', paddingRight: 5 }}>
                            <h4 style={{ fontSize: 13, marginBottom: 10 }}>Follow Up History</h4>
                            {followUpHistory.map(item => (
                                <div key={item.id} style={{ marginBottom: 15, padding: 10, background: '#f8fafc', borderRadius: 6, fontSize: 13 }}>
                                    <div style={{ fontWeight: 600, color: '#333' }}>{item.title}</div>
                                    <div style={{ color: '#666', margin: '4px 0' }}>{item.remarks}</div>
                                    <div style={{ fontSize: 11, color: '#94a3b8', display: 'flex', justifyContent: 'space-between', marginTop: 5 }}>
                                        <span>By: {item.submittedBy?.name || 'Unknown'}</span>
                                        <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                                    </div>
                                    {item.nextFollowUpDate && (
                                        <div style={{ fontSize: 11, color: 'var(--primary)', marginTop: 2, fontWeight: 500 }}>
                                            Next: {new Date(item.nextFollowUpDate).toLocaleDateString()}
                                        </div>
                                    )}
                                </div>
                            ))}
                            {followUpHistory.length === 0 && <div style={{ textAlign: 'center', color: '#999', fontSize: 13 }}>No history yet.</div>}
                        </div>
                    </div>
                )}

                <div style={{ borderBottom: '1px solid #eee', paddingBottom: 20, marginBottom: 30 }}>
                    <div style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 600, textTransform: 'uppercase' }}>Application Details</div>
                    <h2 style={{ margin: '5px 0', fontSize: 32 }}>{selectedLead.name}</h2>
                    <div style={{ display: 'flex', gap: 15, fontSize: 14, color: '#666' }}>
                        <span>ID: APP-{selectedLead.id}</span>
                        <span>•</span>
                        <span style={{ color: '#333', fontWeight: 500 }}>Created: {selectedLead.createdAt ? new Date(selectedLead.createdAt).toLocaleString() : 'N/A'}</span>
                        <span>•</span>
                        <span style={{ color: 'var(--primary)', fontWeight: 600 }}>{selectedLead.status}</span>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 40 }}>
                    {/* Left Details */}
                    <div>
                        <div style={{ marginBottom: 30 }}>
                            <div style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 5 }}>Course Preference</div>
                            <div style={{ fontSize: 24, fontWeight: 600, color: '#0f172a' }}>{selectedLead.preferredCourse || 'Not Selected'}</div>
                            <div style={{ fontSize: 14, color: '#64748b', marginTop: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
                                Source: {selectedLead.source || 'Direct'} • Assigned: <span style={{ fontWeight: 600, color: '#333' }}>{selectedLead.assignee?.name || 'Unassigned'}</span>
                            </div>
                            {AuthService.hasPerm('leads_telecaller_incentive') && (
                                <div style={{ marginTop: 15, padding: '10px 15px', background: '#f0f9ff', borderRadius: 8, border: '1px solid #bae6fd', display: 'inline-block' }}>
                                    <span style={{ fontSize: 13, color: '#0369a1', fontWeight: 600 }}>Telecaller Incentive:</span>
                                    <span style={{ fontSize: 16, fontWeight: 700, color: '#0c4a6e', marginLeft: 8 }}>₹ {parseFloat(selectedLead.telecallerIncentive || 0).toFixed(2)}</span>
                                </div>
                            )}
                            <div style={{ marginTop: 15 }}>
                                <span style={{ marginRight: 10, fontSize: 14, color: '#666' }}>Status:</span>
                                <select
                                    value={selectedLead.followUpStatus || 'Pending'}
                                    onChange={(e) => handleStatusUpdate(e.target.value)}
                                    style={{
                                        padding: '6px 12px',
                                        borderRadius: 6,
                                        border: '1px solid #ddd',
                                        fontSize: 14,
                                        fontWeight: 600,
                                        color: 'var(--primary)',
                                        cursor: 'pointer',
                                        background: 'white'
                                    }}
                                >
                                    {statuses.map(s => (
                                        <option key={s.id} value={s.name}>{s.name}</option>
                                    ))}
                                </select>
                            </div>
                            {(['completed', 'converted'].includes(String(selectedLead.followUpStatus || '').toLowerCase()) || ['completed', 'converted'].includes(String(selectedLead.status || '').toLowerCase())) && (
                                <div style={{ marginTop: 15 }}>
                                    <span style={{ marginRight: 10, fontSize: 14, color: '#666' }}>Admission Status:</span>
                                    <select
                                        value={selectedLead.admissionStatus || 'Pending'}
                                        onChange={(e) => handleAdmissionStatusUpdate(e.target.value)}
                                        style={{
                                            padding: '6px 12px',
                                            borderRadius: 6,
                                            border: '1px solid #ddd',
                                            fontSize: 14,
                                            fontWeight: 600,
                                            color: '#b45309',
                                            cursor: 'pointer',
                                            background: '#fef3c7'
                                        }}
                                    >
                                        <option value="Pending">Pending</option>
                                        <option value="Admission in Process">Admission in Process</option>
                                        <option value="Admission Done">Admission Done</option>
                                        <option value="Documents Collected">Documents Collected</option>
                                        <option value="Admission Cancelled">Admission Cancelled</option>
                                    </select>
                                </div>
                            )}
                        </div>

                        <h3 style={{ fontSize: 18, borderBottom: '2px solid #f3f4f6', paddingBottom: 10, marginBottom: 20 }}>Academic Qualifications</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 15, marginBottom: 30 }}>
                            {selectedLead.qualifications && selectedLead.qualifications.length > 0 ? (
                                selectedLead.qualifications.map((q, i) => (
                                    <div key={i} style={{ background: '#f9fafb', padding: 20, borderRadius: 12, border: '1px solid #e5e7eb' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                                            <span style={{ fontWeight: 700, fontSize: 16 }}>{q.level}</span>
                                            <span style={{ background: '#e5e7eb', padding: '2px 8px', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>{q.year || 'Year N/A'}</span>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 14, color: '#555' }}>
                                            <div>Board: <span style={{ color: '#000' }}>{q.board || '-'}</span></div>
                                            <div>Mode: <span style={{ color: '#000' }}>{q.mode || '-'}</span></div>
                                        </div>
                                    </div>
                                ))
                            ) : <div style={{ color: '#999', fontStyle: 'italic' }}>No academic details added.</div>}
                        </div>

                        {selectedLead.lastQualificationBoard && (
                            <div style={{ marginBottom: 20 }}>
                                <div style={{ fontSize: 13, color: '#999' }}>Last Institute/Board</div>
                                <div style={{ fontWeight: 500 }}>{selectedLead.lastQualificationBoard}</div>
                            </div>
                        )}
                    </div>
                    {/* Right Details */}
                    <div style={{ background: '#f8fafc', padding: 30, borderRadius: 12, height: 'fit-content' }}>
                        <h4 style={{ marginTop: 0, marginBottom: 20, color: '#334155' }}>Personal & Contact</h4>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                            {/* Contact */}
                            <div style={{ display: 'flex', gap: 15 }}>
                                <Phone size={20} color="var(--primary)" style={{ marginTop: 2 }} />
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div style={{ fontWeight: 600, color: '#1e293b', fontSize: 16 }}>{selectedLead.phone}</div>
                                        <div style={{ display: 'flex', gap: 8 }}>
                                            <button onClick={() => logCallAndRedirect('WhatsApp')} style={{ border: 'none', background: 'none', color: '#25D366', cursor: 'pointer' }} title="WhatsApp Primary">
                                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" width="16" height="16" fill="currentColor">
                                                    <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157.1zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/>
                                                </svg>
                                            </button>
                                            <button onClick={() => logCallAndRedirect('Normal')} style={{ border: 'none', background: 'none', color: 'var(--primary)', cursor: 'pointer' }} title="Call Primary">
                                                <Phone size={16} />
                                            </button>
                                        </div>
                                    </div>
                                    {selectedLead.alternativePhone && (
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, paddingTop: 8, borderTop: '1px solid #eee' }}>
                                            <div style={{ fontSize: 14, color: '#64748b' }}>Alt: {selectedLead.alternativePhone}</div>
                                            <div style={{ display: 'flex', gap: 8 }}>
                                                <button onClick={() => logCallAndRedirect('WhatsApp', selectedLead.alternativePhone)} style={{ border: 'none', background: 'none', color: '#25D366', cursor: 'pointer' }} title="WhatsApp Alternative">
                                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" width="14" height="14" fill="currentColor">
                                                        <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157.1zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/>
                                                    </svg>
                                                </button>
                                                <button onClick={() => logCallAndRedirect('Normal', selectedLead.alternativePhone)} style={{ border: 'none', background: 'none', color: 'var(--primary)', cursor: 'pointer' }} title="Call Alternative">
                                                    <Phone size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: 15 }}>
                                <MapPin size={20} color="var(--primary)" style={{ marginTop: 2 }} />
                                <div>
                                    <div style={{ fontSize: 15, color: '#334155' }}>{selectedLead.address || 'No Address'}</div>
                                    <div style={{ display: 'flex', gap: 15, fontSize: 13, marginTop: 4, alignItems: 'center' }}>
                                        {selectedLead.state && (
                                            <span style={{ 
                                                background: '#eff6ff', 
                                                color: '#1d4ed8', 
                                                padding: '2px 8px', 
                                                borderRadius: '4px', 
                                                fontWeight: 700,
                                                fontSize: '11px',
                                                border: '1px solid #3b82f6'
                                            }}>
                                                STATE: {selectedLead.state.toUpperCase()}
                                            </span>
                                        )}
                                        {selectedLead.pincode && <div style={{ color: '#64748b' }}>Pin: {selectedLead.pincode}</div>}
                                    </div>
                                </div>
                            </div>

                            <div style={{ borderTop: '1px solid #e2e8f0' }}></div>

                            {/* Family */}
                            <div>
                                <div style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 8, letterSpacing: 0.5 }}>FAMILY</div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8 }}>
                                    {selectedLead.fathersName && <div style={{ fontSize: 15 }}><span style={{ color: '#64748b' }}>Father:</span> {selectedLead.fathersName}</div>}
                                    {selectedLead.mothersName && <div style={{ fontSize: 15 }}><span style={{ color: '#64748b' }}>Mother:</span> {selectedLead.mothersName}</div>}
                                </div>
                            </div>

                            <div style={{ borderTop: '1px solid #e2e8f0' }}></div>

                            {/* Personal Stats */}
                            <div>
                                <div style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 10, letterSpacing: 0.5 }}>DEMOGRAPHICS</div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15, fontSize: 14 }}>
                                    <div><span style={{ color: '#64748b' }}>DOB:</span><br />{selectedLead.dob || '-'}</div>
                                    <div><span style={{ color: '#64748b' }}>Gender:</span><br />{selectedLead.gender || '-'}</div>
                                    <div><span style={{ color: '#64748b' }}>Marital:</span><br />{selectedLead.maritalStatus || '-'}</div>
                                    <div><span style={{ color: '#64748b' }}>Religion:</span><br />{selectedLead.religion || '-'}</div>
                                    <div><span style={{ color: '#64748b' }}>Caste:</span><br />{selectedLead.caste || '-'}</div>
                                    <div><span style={{ color: '#64748b' }}>Blood:</span><br />{selectedLead.bloodGroup || '-'}</div>
                                    <div><span style={{ color: '#64748b' }}>Econ. Backward:</span><br />{selectedLead.economicallyBackward || 'No'}</div>
                                </div>
                            </div>

                            <div style={{ borderTop: '1px solid #e2e8f0' }}></div>

                            {/* ID Proofs */}
                            <div style={{ background: '#fff', padding: 15, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 8, letterSpacing: 0.5 }}>Identity Proofs</div>
                                <div style={{ marginBottom: 8 }}>
                                    <div style={{ fontSize: 12, color: '#94a3b8' }}>Aadhar Number</div>
                                    <div style={{ fontFamily: 'monospace', fontSize: 14, fontWeight: 600 }}>{selectedLead.aadharNumber || '-'}</div>
                                </div>
                                <div>
                                    <div style={{ fontSize: 12, color: '#94a3b8' }}>Linked Phone</div>
                                    <div style={{ fontFamily: 'monospace', fontSize: 14 }}>{selectedLead.aadharLinkedPhone || '-'}</div>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default ApplicationDetails;
