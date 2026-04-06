import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { BankService, AuthService } from '../services/api';
import { Plus, Edit, Trash2, Landmark, CreditCard, Building, Wallet } from 'lucide-react';

const Banks = () => {
    const canView = AuthService.hasPerm('banks_view');
    const canAdd = AuthService.hasPerm('banks_add');
    const canEdit = AuthService.hasPerm('banks_edit');
    const canDelete = AuthService.hasPerm('banks_delete');
    const [banks, setBanks] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        accountName: '',
        bankName: '',
        accountNumber: '',
        ifscCode: '',
        branch: '',
        balance: 0,
        status: 'Active'
    });
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [editBalanceBank, setEditBalanceBank] = useState(null);
    const [newBalanceValue, setNewBalanceValue] = useState("");
    const [editBalanceStep, setEditBalanceStep] = useState("input");
    const [otpValue, setOtpValue] = useState("");

    useEffect(() => {
        if (canView) {
            loadBanks();
        }
    }, [canView]);

    const loadBanks = async () => {
        setLoading(true);
        try {
            const res = await BankService.getAll();
            setBanks(res.data);
        } catch (error) {
            console.error("Error loading banks:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const permissionRequired = editingId ? canEdit : canAdd;
        if (!permissionRequired) {
            alert(`You do not have permission to ${editingId ? 'edit' : 'add'} bank accounts.`);
            return;
        }

        try {
            if (editingId) {
                await BankService.update(editingId, formData);
            } else {
                await BankService.create(formData);
            }
            resetForm();
            loadBanks();
        } catch (error) {
            console.error("Error saving bank:", error);
            alert(error.response?.data?.message || "An error occurred");
        }
    };

    const resetForm = () => {
        setShowForm(false);
        setEditingId(null);
        setEditBalanceBank(null);
        setOtpValue('');
        setFormData({
            accountName: '',
            bankName: '',
            accountNumber: '',
            ifscCode: '',
            branch: '',
            balance: 0,
            status: 'Active'
        });
    };

    const handleEdit = (bank) => {
        if (!canEdit) {
            alert("You do not have permission to edit bank accounts.");
            return;
        }
        setFormData({
            accountName: bank.accountName,
            bankName: bank.bankName,
            accountNumber: bank.accountNumber,
            ifscCode: bank.ifscCode || '',
            branch: bank.branch || '',
            balance: bank.balance,
            status: bank.status
        });
        setEditingId(bank.id);
        setShowForm(true);
    };

    const handleOpenEditBalance = (bank) => {
        if (!canEdit) {
            alert("You do not have permission to edit bank accounts.");
            return;
        }
        setEditBalanceBank(bank);
        setNewBalanceValue(bank.balance);
        setEditBalanceStep("input");
        setOtpValue("");
    };

    const handleSendBalanceOtp = async () => {
        if (Number(newBalanceValue) === Number(editBalanceBank.balance)) {
            alert("Balance is unchanged.");
            return;
        }
        try {
            await BankService.sendEditOtp({ bankId: editBalanceBank.id });
            setEditBalanceStep("otp");
        } catch (error) {
            console.error("Error sending OTP:", error);
            alert(error.response?.data?.message || "Failed to send OTP.");
        }
    };

    const handleVerifyBalanceOtp = async () => {
        try {
            await BankService.update(editBalanceBank.id, { ...editBalanceBank, balance: newBalanceValue, otp: otpValue });
            setEditBalanceBank(null);
            loadBanks();
        } catch (error) {
            console.error("Error verifying OTP:", error);
            alert(error.response?.data?.message || "Invalid OTP or error occurred.");
        }
    };

    const handleDelete = async (id) => {
        if (!canDelete) {
            alert("You do not have permission to delete bank accounts.");
            return;
        }
        if (window.confirm("Are you sure you want to delete this bank account?")) {
            try {
                await BankService.delete(id);
                loadBanks();
            } catch (error) {
                console.error("Error deleting bank:", error);
            }
        }
    };

    const totalBalance = banks.reduce((sum, b) => sum + (parseFloat(b.balance) || 0), 0);

    return (
        <Layout>
            {!canView ? (
                <div style={{ padding: '40px', textAlign: 'center' }}>
                    <h2 style={{ color: '#ef4444' }}>Access Denied</h2>
                    <p>You do not have permission to view Bank Accounts.</p>
                </div>
            ) : (
                <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                    <h1 style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <Landmark size={32} color="var(--primary)" />
                        Bank Accounts
                    </h1>
                    <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Manage your organization's bank accounts and balances.</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <div className="glass-panel" style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Total Balance</div>
                            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--primary)' }}>₹ {totalBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                        </div>
                    </div>
                    {!showForm && canAdd && (
                        <button
                            className="btn-primary"
                            onClick={() => { setShowForm(true); setEditingId(null); }}
                            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                        >
                            <Plus size={18} /> Add Bank Account
                        </button>
                    )}
                </div>
            </div>

            {showForm && (
                <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px', animation: 'fadeIn 0.3s ease' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h3 style={{ margin: 0 }}>{editingId ? 'Edit Bank Account' : 'New Bank Account'}</h3>
                        <button onClick={resetForm} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>Cancel</button>
                    </div>
                    <form onSubmit={handleSubmit}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
                            <div className="form-group">
                                <label>Account Holder Name*</label>
                                <input
                                    className="input-field"
                                    placeholder="e.g. Vyiseman Innovations"
                                    value={formData.accountName}
                                    onChange={e => setFormData({ ...formData, accountName: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Bank Name*</label>
                                <input
                                    className="input-field"
                                    placeholder="e.g. HDFC Bank"
                                    value={formData.bankName}
                                    onChange={e => setFormData({ ...formData, bankName: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Account Number*</label>
                                <input
                                    className="input-field"
                                    placeholder="Enter account number"
                                    value={formData.accountNumber}
                                    onChange={e => setFormData({ ...formData, accountNumber: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>IFSC Code</label>
                                <input
                                    className="input-field"
                                    placeholder="e.g. HDFC0001234"
                                    value={formData.ifscCode}
                                    onChange={e => setFormData({ ...formData, ifscCode: e.target.value })}
                                />
                            </div>
                            <div className="form-group">
                                <label>Branch</label>
                                <input
                                    className="input-field"
                                    placeholder="Branch name"
                                    value={formData.branch}
                                    onChange={e => setFormData({ ...formData, branch: e.target.value })}
                                />
                            </div>
                            <div className="form-group">
                                <label>Current Balance (₹){!editingId ? '*' : ''}</label>
                                <input
                                    className="input-field"
                                    type="number"
                                    step="0.01"
                                    value={formData.balance}
                                    onChange={e => setFormData({ ...formData, balance: e.target.value })}
                                    required={!editingId}
                                    readOnly={!!editingId}
                                    style={editingId ? { backgroundColor: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)' } : {}}
                                />
                            </div>
                            <div className="form-group">
                                <label>Status</label>
                                <select
                                    className="input-field"
                                    value={formData.status}
                                    onChange={e => setFormData({ ...formData, status: e.target.value })}
                                >
                                    <option value="Active">Active</option>
                                    <option value="Inactive">Inactive</option>
                                </select>
                            </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
                            <button type="button" onClick={resetForm} className="btn-secondary">Cancel</button>
                            <button type="submit" className="btn-primary">
                                {editingId ? 'Update Account' : 'Save Account'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {editBalanceBank && (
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
                        <h3 style={{ marginTop: 0 }}>Edit Current Balance</h3>
                        {editBalanceStep === 'input' ? (
                            <>
                                <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '20px' }}>
                                    Set the new balance for <strong>{editBalanceBank.bankName}</strong>.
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
                                    <button type="button" onClick={() => setEditBalanceBank(null)} className="btn-secondary">Cancel</button>
                                    <button type="button" onClick={handleSendBalanceOtp} className="btn-primary" disabled={Number(newBalanceValue) === Number(editBalanceBank.balance)}>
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
                                    <button type="button" onClick={() => setEditBalanceBank(null)} className="btn-secondary">Cancel</button>
                                    <button type="button" onClick={handleVerifyBalanceOtp} className="btn-primary" disabled={!otpValue || otpValue.length < 6}>
                                        Verify & Save
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            <div className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ background: 'rgba(255, 255, 255, 0.05)', borderBottom: '1px solid var(--glass-border)' }}>
                                <th style={{ padding: '16px 20px' }}>Bank & Info</th>
                                <th style={{ padding: '16px 20px' }}>Account Details</th>
                                <th style={{ padding: '16px 20px' }}>Balance</th>
                                <th style={{ padding: '16px 20px' }}>Status</th>
                                <th style={{ padding: '16px 20px', textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="5" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading accounts...</td>
                                </tr>
                            ) : banks.length === 0 ? (
                                <tr>
                                    <td colSpan="5" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>No bank accounts found. Click "Add Bank Account" to create one.</td>
                                </tr>
                            ) : banks.map(bank => (
                                <tr key={bank.id} style={{ borderBottom: '1px solid var(--glass-border)', transition: 'background 0.2s' }}>
                                    <td style={{ padding: '16px 20px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(37, 99, 235, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                <Building size={20} color="var(--primary)" />
                                            </div>
                                            <div>
                                                <div style={{ fontWeight: 600 }}>{bank.bankName}</div>
                                                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{bank.branch || 'N/A'} Branch</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ padding: '16px 20px' }}>
                                        <div style={{ fontWeight: 500 }}>{bank.accountName}</div>
                                        <div style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <CreditCard size={14} /> {bank.accountNumber}
                                            {bank.ifscCode && <span style={{ marginLeft: '8px' }}>IFSC: {bank.ifscCode}</span>}
                                        </div>
                                    </td>
                                    <td style={{ padding: '16px 20px' }}>
                                        <div style={{ fontWeight: 700, fontSize: '16px' }}>₹ {parseFloat(bank.balance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                                    </td>
                                    <td style={{ padding: '16px 20px' }}>
                                        <span style={{
                                            padding: '4px 10px',
                                            borderRadius: '20px',
                                            fontSize: '11px',
                                            fontWeight: 600,
                                            textTransform: 'uppercase',
                                            background: bank.status === 'Active' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                            color: bank.status === 'Active' ? '#16a34a' : '#dc2626'
                                        }}>
                                            {bank.status}
                                        </span>
                                    </td>
                                    <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                                        {(canEdit || canDelete) && (
                                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                                                <button
                                                    onClick={() => handleOpenEditBalance(bank)}
                                                    style={{ background: 'none', border: 'none', color: '#16a34a', cursor: 'pointer', padding: '6px', borderRadius: '6px' }}
                                                    title="Edit Balance"
                                                >
                                                    <Wallet size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleEdit(bank)}
                                                    style={{ background: 'none', border: 'none', color: '#4b5563', cursor: 'pointer', padding: '6px', borderRadius: '6px' }}
                                                    title="Edit Account Details"
                                                >
                                                    <Edit size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(bank.id)}
                                                    style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', padding: '6px', borderRadius: '6px' }}
                                                    title="Delete"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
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
                }
                .btn-secondary:hover {
                    background: rgba(0,0,0,0.05);
                }
                table tr:hover {
                    background: rgba(255, 255, 255, 0.02);
                }
                `}
            </style>
        </Layout>
    );
};

export default Banks;
