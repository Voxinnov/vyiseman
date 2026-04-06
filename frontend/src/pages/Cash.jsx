import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { LedgerService, AuthService } from '../services/api';
import { Plus, Edit, Trash2, Wallet, ArrowUpRight, ArrowDownLeft, History } from 'lucide-react';
import { Link } from 'react-router-dom';

const Cash = () => {
    const isAdmin = AuthService.getCurrentUser()?.role?.toLowerCase() === 'admin';
    const canView = AuthService.hasPerm('cash_view') || isAdmin;
    const canAdd = AuthService.hasPerm('cash_add') || isAdmin;
    const canEdit = AuthService.hasPerm('cash_edit') || isAdmin;
    const canDelete = AuthService.hasPerm('cash_delete') || isAdmin;

    const [cashLedgers, setCashLedgers] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        name: 'Cash',
        type: 'Asset',
        initialBalance: 0,
        description: ''
    });
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [editBalanceLedger, setEditBalanceLedger] = useState(null);
    const [newBalanceValue, setNewBalanceValue] = useState("");
    const [editBalanceStep, setEditBalanceStep] = useState("input");
    const [otpValue, setOtpValue] = useState("");

    useEffect(() => {
        if (canView) {
            loadCashLedgers();
        }
    }, [canView]);

    const loadCashLedgers = async () => {
        setLoading(true);
        try {
            const res = await LedgerService.getAll();
            // Filter for ledgers that are exactly "Cash"
            const filtered = res.data.filter(l => l.name.toLowerCase() === 'cash');
            setCashLedgers(filtered);
        } catch (error) {
            console.error("Error loading cash ledgers:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const permissionRequired = editingId ? canEdit : canAdd;
        if (!permissionRequired) return;

        try {
            if (editingId) {
                await LedgerService.update(editingId, { 
                    ...formData, 
                    balance: formData.initialBalance 
                });
            } else {
                await LedgerService.create({ 
                    ...formData, 
                    type: 'Asset', 
                    balance: formData.initialBalance 
                });
            }
            resetForm();
            loadCashLedgers();
        } catch (error) {
            console.error("Error saving cash ledger:", error);
            alert(error.response?.data?.message || "An error occurred");
        }
    };

    const handleDelete = async (id) => {
        if (!canDelete) return;
        if (window.confirm("Are you sure you want to delete this cash account?")) {
            try {
                await LedgerService.delete(id);
                loadCashLedgers();
            } catch (error) {
                console.error("Error deleting cash ledger:", error);
                alert(error.response?.data?.message || "An error occurred");
            }
        }
    };

    const resetForm = () => {
        setShowForm(false);
        setEditingId(null);
        setFormData({
            name: 'Cash',
            type: 'Asset',
            initialBalance: 0,
            description: ''
        });
    };

    const handleEdit = (ledger) => {
        setFormData({
            name: ledger.name,
            type: ledger.type,
            initialBalance: ledger.initialBalance,
            description: ledger.description || ''
        });
        setEditingId(ledger.id);
        setShowForm(true);
    };

    const handleOpenEditBalance = (ledger) => {
        if (!canEdit) {
            alert("You do not have permission to edit cash accounts.");
            return;
        }
        setEditBalanceLedger(ledger);
        setNewBalanceValue(ledger.initialBalance);
        setEditBalanceStep("input");
        setOtpValue("");
    };

    const handleSendBalanceOtp = async () => {
        if (Number(newBalanceValue) === Number(editBalanceLedger.initialBalance)) {
            alert("Balance is unchanged.");
            return;
        }
        try {
            await LedgerService.sendEditOtp({ ledgerId: editBalanceLedger.id });
            setEditBalanceStep("otp");
        } catch (error) {
            console.error("Error sending OTP:", error);
            alert(error.response?.data?.message || "Failed to send OTP.");
        }
    };

    const handleVerifyBalanceOtp = async () => {
        try {
            await LedgerService.update(editBalanceLedger.id, { 
                ...editBalanceLedger, 
                initialBalance: newBalanceValue, 
                balance: newBalanceValue, 
                otp: otpValue 
            });
            setEditBalanceLedger(null);
            loadCashLedgers();
        } catch (error) {
            console.error("Error verifying OTP:", error);
            alert(error.response?.data?.message || "Invalid OTP or error occurred.");
        }
    };

    const totalCash = cashLedgers.reduce((sum, l) => sum + (parseFloat(l.balance) || parseFloat(l.initialBalance) || 0), 0);

    return (
        <Layout>
            {!canView ? (
                <div style={{ padding: '40px', textAlign: 'center' }}>
                    <h2 style={{ color: '#ef4444' }}>Access Denied</h2>
                    <p>You do not have permission to view Cash Accounts.</p>
                </div>
            ) : (
                <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                        <div>
                            <h1 style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: 0 }}>
                                <Wallet size={32} color="var(--primary)" />
                                Opening Balance
                            </h1>
                            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Set the initial opening balance for physical cash.</p>
                        </div>
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <div className="glass-panel" style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Total Cash Balance</div>
                                    <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--primary)' }}>₹ {totalCash.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                                </div>
                            </div>
                            {canAdd && !showForm && (cashLedgers.length === 0 || cashLedgers.some(l => parseFloat(l.initialBalance || 0) === 0)) && (
                                <button
                                    className="btn-primary"
                                    onClick={() => {
                                        const ledgerToEdit = cashLedgers.find(l => parseFloat(l.initialBalance || 0) === 0);
                                        if (ledgerToEdit) {
                                            setEditingId(ledgerToEdit.id);
                                            setFormData({
                                                name: ledgerToEdit.name,
                                                type: ledgerToEdit.type,
                                                initialBalance: ledgerToEdit.initialBalance || 0,
                                                description: ledgerToEdit.description || ''
                                            });
                                        } else {
                                            setEditingId(null);
                                            setFormData({
                                                name: 'Cash',
                                                type: 'Asset',
                                                initialBalance: 0,
                                                description: ''
                                            });
                                        }
                                        setShowForm(true);
                                    }}
                                    style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                                >
                                    <Plus size={18} /> Add Opening Balance
                                </button>
                            )}
                        </div>
                    </div>

                    {showForm && (
                        <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px', animation: 'fadeIn 0.3s ease' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                <h3 style={{ margin: 0 }}>Opening Balance</h3>
                                <button onClick={resetForm} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>Cancel</button>
                            </div>
                            <form onSubmit={handleSubmit}>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
                                    <div className="form-group">
                                        <label>Opening Balance (₹)*</label>
                                        <input
                                            className="input-field"
                                            type="number"
                                            step="0.01"
                                            value={formData.initialBalance}
                                            onChange={e => setFormData({ ...formData, initialBalance: e.target.value })}
                                            required
                                        />
                                    </div>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
                                    <button type="button" onClick={resetForm} className="btn-secondary">Cancel</button>
                                    <button type="submit" className="btn-primary">
                                        Save
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {editBalanceLedger && (
                        <div style={{
                            position: 'fixed',
                            top: 0, left: 0, right: 0, bottom: 0,
                            background: 'rgba(0,0,0,0.5)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 1000,
                            backdropFilter: 'blur(4px)'
                        }}>
                            <div className="glass-panel" style={{ width: '400px', padding: '24px', position: 'relative' }}>
                                <h3 style={{ marginTop: 0 }}>Edit Opening Balance</h3>
                                {editBalanceStep === 'input' ? (
                                    <>
                                        <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '20px' }}>
                                            Set the new opening balance for <strong>{editBalanceLedger.name}</strong>.
                                        </p>
                                        <div className="form-group">
                                            <label>New Balance (₹)</label>
                                            <input
                                                className="input-field"
                                                type="number"
                                                step="0.01"
                                                value={newBalanceValue}
                                                onChange={e => setNewBalanceValue(e.target.value)}
                                            />
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
                                            <button type="button" onClick={() => setEditBalanceLedger(null)} className="btn-secondary">Cancel</button>
                                            <button type="button" onClick={handleSendBalanceOtp} className="btn-primary" disabled={Number(newBalanceValue) === Number(editBalanceLedger.initialBalance)}>
                                                Proceed
                                            </button>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '20px' }}>
                                            An OTP has been sent to the Admin Email. Please enter it to verify the balance change to <strong>₹{newBalanceValue}</strong>.
                                        </p>
                                        <div className="form-group">
                                            <label>Enter 6-digit OTP</label>
                                            <input
                                                className="input-field"
                                                type="text"
                                                maxLength="6"
                                                placeholder="000000"
                                                value={otpValue}
                                                onChange={e => setOtpValue(e.target.value)}
                                            />
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
                                            <button type="button" onClick={() => setEditBalanceLedger(null)} className="btn-secondary">Cancel</button>
                                            <button type="button" onClick={handleVerifyBalanceOtp} className="btn-primary" disabled={!otpValue || otpValue.length < 6}>
                                                Verify & Save
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="grid-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '20px' }}>
                        {loading ? (
                            <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Loading accounts...</div>
                        ) : cashLedgers.length === 0 ? (
                            <div className="glass-panel" style={{ gridColumn: '1/-1', padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                                <Wallet size={48} style={{ marginBottom: '16px', opacity: 0.2 }} />
                                <p>No cash balance set. Click "Add Opening Balance" to set the initial balance.</p>
                            </div>
                        ) : cashLedgers.map(ledger => (
                            <div key={ledger.id} className="glass-panel cash-card" style={{ padding: '20px', position: 'relative', overflow: 'hidden' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                                    <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(34, 197, 94, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <Wallet size={24} color="#16a34a" />
                                    </div>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        {canEdit && parseFloat(ledger.initialBalance || 0) !== 0 && (
                                            <button 
                                                onClick={() => handleOpenEditBalance(ledger)}
                                                style={{ background: 'rgba(255,255,255,0.05)', border: 'none', padding: '6px', borderRadius: '6px', cursor: 'pointer', color: '#16a34a' }}
                                                title="Edit Opening Balance"
                                            >
                                                <Edit size={16} />
                                            </button>
                                        )}
                                        <Link to={`/ledgers/${ledger.id}`} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', padding: '6px', borderRadius: '6px', cursor: 'pointer', color: 'var(--text-muted)' }} title="View Ledger History">
                                            <History size={16} />
                                        </Link>
                                    </div>
                                </div>

                                <div>
                                    <h3 style={{ margin: 0, fontSize: '18px' }}>{ledger.name}</h3>
                                    <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '4px 0 16px' }}>{ledger.description || 'No description'}</p>
                                    
                                    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                                        <div>
                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Opening Balance</div>
                                            <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px' }}>₹ {parseFloat(ledger.initialBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                                            
                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Current Balance</div>
                                            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)' }}>₹ {(parseFloat(ledger.balance) || parseFloat(ledger.initialBalance) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                                        </div>
                                        <Link 
                                            to={`/ledgers/${ledger.id}`}
                                            style={{ 
                                                fontSize: '12px', 
                                                color: 'var(--primary)', 
                                                fontWeight: 600, 
                                                textDecoration: 'none',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '4px'
                                            }}
                                        >
                                            View Details <ArrowUpRight size={14} />
                                        </Link>
                                    </div>
                                </div>

                                {/* Subtle background pattern */}
                                <div style={{ position: 'absolute', right: '-10px', bottom: '-10px', opacity: 0.05, transform: 'rotate(-15deg)' }}>
                                    <Wallet size={100} />
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}

            <style>
                {`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(-10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .form-group label {
                    display: block;
                    font-size: 13px;
                    font-weight: 500;
                    margin-bottom: 6px;
                    color: var(--text-muted);
                }
                .btn-secondary {
                    padding: 8px 16px;
                    border: 1px solid var(--border);
                    background: transparent;
                    border-radius: 8px;
                    cursor: pointer;
                    font-weight: 500;
                    transition: all 0.2s;
                    color: var(--text-main);
                }
                .btn-secondary:hover {
                    background: rgba(0,0,0,0.05);
                }
                .cash-card {
                    transition: transform 0.2s, box-shadow 0.2s;
                }
                .cash-card:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 12px 24px -10px rgba(0,0,0,0.1);
                }
                `}
            </style>
        </Layout>
    );
};

export default Cash;
