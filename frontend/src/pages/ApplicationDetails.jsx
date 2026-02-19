import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { LeadService, FollowUpService, LeadFeeService } from '../services/api';
import { X, Phone, MapPin, Clock, Banknote, Printer } from 'lucide-react';

const ApplicationDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [selectedLead, setSelectedLead] = useState(null);
    const [loading, setLoading] = useState(true);

    const [showFollowUp, setShowFollowUp] = useState(false);
    const [followUpHistory, setFollowUpHistory] = useState([]);
    const [newFollowUp, setNewFollowUp] = useState({ title: '', remarks: '', nextFollowUpDate: '' });

    const [showFees, setShowFees] = useState(false);
    const [feeData, setFeeData] = useState({ totalFee: 0, paid: 0, balance: 0, payments: [], remarks: '' });
    const [newPayment, setNewPayment] = useState({ amount: '', mode: 'Cash', remarks: '', paymentDate: '' });

    useEffect(() => {
        loadData();
    }, [id]);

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

    const printReceipt = (payment) => {
        const win = window.open('', '', 'width=800,height=600');
        win.document.write(`
            <html>
                <head><title>Receipt #${payment.id}</title>
                <style>
                    body { font-family: 'Helvetica Neue', Arial, sans-serif; padding: 40px; color: #333; }
                    .header { text-align: center; margin-bottom: 40px; border-bottom: 2px solid #333; padding-bottom: 20px; }
                    .row { display: flex; justify-content: space-between; margin-bottom: 15px; border-bottom: 1px solid #eee; padding-bottom: 5px; }
                    .label { font-weight: bold; color: #555; }
                    .amount { font-size: 24px; font-weight: bold; margin-top: 30px; background: #f0f0f0; padding: 10px; text-align: center; }
                    .footer { margin-top: 80px; text-align: right; }
                </style>
                </head>
                <body>
                    <div class="header">
                        <h1>VYISEMAN INSTITUTE</h1>
                        <p>Official Fee Receipt</p>
                    </div>
                    <div class="content">
                        <div class="row"><span class="label">Date:</span> <span>${new Date(payment.paymentDate).toLocaleDateString()}</span></div>
                        <div class="row"><span class="label">Receipt No:</span> <span>#${payment.id}</span></div>
                        <div class="row"><span class="label">Student Name:</span> <span>${selectedLead.name}</span></div>
                        <div class="row"><span class="label">Course:</span> <span>${selectedLead.preferredCourse}</span></div>
                        <div class="row"><span class="label">Payment Mode:</span> <span>${payment.mode}</span></div>
                        <div class="row"><span class="label">Remarks:</span> <span>${payment.remarks || '-'}</span></div>
                        <div class="amount">RECEIVED: ₹ ${parseFloat(payment.amount).toFixed(2)}</div>
                    </div>
                    <div class="footer">
                        <p>__________________________</p>
                        <p>Authorized Signature</p>
                    </div>
                    <script>window.print();</script>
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

                <button onClick={() => navigate('/leads')} style={{ marginBottom: 20, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, color: '#666' }}>
                    ← Back to Applications
                </button>

                <div style={{ position: 'absolute', top: 40, right: 40, display: 'flex', gap: 15 }}>
                    <button onClick={toggleFees} style={{ background: 'none', border: 'none', cursor: 'pointer', color: showFees ? 'var(--primary)' : '#666' }} title="Fees Management">
                        <Banknote size={24} />
                    </button>
                    <button onClick={toggleFollowUp} style={{ background: 'none', border: 'none', cursor: 'pointer', color: showFollowUp ? 'var(--primary)' : '#666' }} title="Follow Up History">
                        <Clock size={24} />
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
                                        <button onClick={() => printReceipt(item)} style={{ display: 'flex', alignItems: 'center', gap: 5, border: 'none', background: '#e0f2fe', color: '#0369a1', fontSize: 11, padding: '2px 8px', borderRadius: 4, cursor: 'pointer' }}>
                                            <Printer size={12} /> Receipt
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
                                <textarea className="input-field" placeholder="Remarks" value={newFollowUp.remarks} onChange={e => setNewFollowUp({ ...newFollowUp, remarks: e.target.value })} style={{ marginBottom: 10, minHeight: 60 }} />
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
                                    <option value="Pending">Pending</option>
                                    <option value="Hold">Hold</option>
                                    <option value="In-Progress">In-Progress</option>
                                    <option value="Cancelled">Cancelled</option>
                                    <option value="Completed">Completed</option>
                                </select>
                            </div>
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
                                <div>
                                    <div style={{ fontWeight: 600, color: '#1e293b', fontSize: 16 }}>{selectedLead.phone}</div>
                                    {selectedLead.alternativePhone && <div style={{ fontSize: 14, color: '#64748b' }}>Alt: {selectedLead.alternativePhone}</div>}
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: 15 }}>
                                <MapPin size={20} color="var(--primary)" style={{ marginTop: 2 }} />
                                <div>
                                    <div style={{ fontSize: 15, color: '#334155' }}>{selectedLead.address || 'No Address'}</div>
                                    {selectedLead.pincode && <div style={{ fontSize: 14, color: '#64748b' }}>Pin: {selectedLead.pincode}</div>}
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
