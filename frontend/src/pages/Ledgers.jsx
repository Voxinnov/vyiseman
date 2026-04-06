import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { LedgerService, AuthService } from '../services/api';
import { Plus, Eye, Edit } from 'lucide-react';
import { Link } from 'react-router-dom';

const Ledgers = () => {
    const canView = AuthService.hasPerm('accounts_ledger_view');
    const canCreate = AuthService.hasPerm('accounts_ledger_create');
    const canEdit = AuthService.hasPerm('accounts_ledger_edit');
    const canViewStatement = AuthService.hasPerm('accounts_ledger_statement');

    const [ledgers, setLedgers] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({ name: '', type: 'Asset', initialBalance: 0, description: '' });
    const [editingId, setEditingId] = useState(null);

    useEffect(() => {
        if (canView) {
            loadLedgers();
        }
    }, [canView]);

    const loadLedgers = async () => {
        try {
            const res = await LedgerService.getAll();
            setLedgers(res.data);
        } catch (error) {
            console.error(error);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                await LedgerService.update(editingId, formData);
            } else {
                await LedgerService.create(formData);
            }
            setShowForm(false);
            setEditingId(null);
            setFormData({ name: '', type: 'Asset', initialBalance: 0, description: '' });
            loadLedgers();
        } catch (error) {
            console.error(error);
        }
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

    return (
        <Layout>
            {!canView ? (
                <div style={{ padding: '40px', textAlign: 'center' }}>
                    <h2 style={{ color: '#ef4444' }}>Access Denied</h2>
                    <p>You do not have permission to view the Ledger accounts.</p>
                </div>
            ) : (
                <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1>Ledger Accounts</h1>
                {canCreate && (
                    <button
                        className="btn-primary"
                        onClick={() => { setShowForm(true); setEditingId(null); setFormData({ name: '', type: 'Asset', initialBalance: 0, description: '' }); }}
                        style={{ background: 'var(--primary)', border: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                        <Plus size={18} /> Create Ledger
                    </button>
                )}
            </div>

            {showForm && (
                <div className="glass-panel" style={{ padding: '20px', marginBottom: '20px' }}>
                    <h3>{editingId ? 'Edit Ledger' : 'New Ledger'}</h3>
                    <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px', marginTop: '15px' }}>
                        <div>
                            <label>Ledger Name</label>
                            <input
                                className="input-field"
                                placeholder="e.g. Petty Cash"
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                                required
                            />
                        </div>
                        <div>
                            <label>Account Type</label>
                            <select
                                className="input-field"
                                value={formData.type}
                                onChange={e => setFormData({ ...formData, type: e.target.value })}
                            >
                                <option value="Asset">Asset</option>
                                <option value="Liability">Liability</option>
                                <option value="Equity">Equity</option>
                                <option value="Income">Income</option>
                                <option value="Expense">Expense</option>
                            </select>
                        </div>
                        <div>
                            <label>Initial Balance</label>
                            <input
                                className="input-field"
                                type="number"
                                value={formData.initialBalance}
                                onChange={e => setFormData({ ...formData, initialBalance: e.target.value })}
                                required
                            />
                        </div>
                        <div style={{ gridColumn: 'span 3' }}>
                            <label>Description</label>
                            <input
                                className="input-field"
                                placeholder="Description (optional)"
                                value={formData.description}
                                onChange={e => setFormData({ ...formData, description: e.target.value })}
                            />
                        </div>
                        <div style={{ gridColumn: 'span 3', textAlign: 'right' }}>
                            <button type="button" onClick={() => setShowForm(false)} style={{ marginRight: 10, padding: '8px 16px', border: 'none', background: '#ccc', borderRadius: 4, cursor: 'pointer' }}>Cancel</button>
                            <button type="submit" className="btn-primary">Save Ledger</button>
                        </div>
                    </form>
                </div>
            )}

            <div className="glass-panel" style={{ padding: '0' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ background: 'rgba(0,0,0,0.05)', borderBottom: '1px solid var(--glass-border)' }}>
                            <th style={{ padding: '15px' }}>Ledger Name</th>
                            <th style={{ padding: '15px' }}>Type</th>
                            <th style={{ padding: '15px' }}>Initial Balance</th>
                            <th style={{ padding: '15px' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {ledgers.map(l => (
                            <tr key={l.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                <td style={{ padding: '15px', fontWeight: 600 }}>{l.name}</td>
                                <td style={{ padding: '15px' }}>
                                    <span style={{
                                        padding: '4px 8px',
                                        borderRadius: '4px',
                                        fontSize: '12px',
                                        background: l.type === 'Asset' ? '#dcfce7' : l.type === 'Liability' ? '#fee2e2' : '#f3f4f6',
                                        color: l.type === 'Asset' ? '#166534' : l.type === 'Liability' ? '#991b1b' : '#374151'
                                    }}>
                                        {l.type}
                                    </span>
                                </td>
                                <td style={{ padding: '15px' }}>₹ {l.initialBalance}</td>
                                <td style={{ padding: '15px', display: 'flex', gap: '10px' }}>
                                    {canViewStatement && (
                                        <Link to={`/ledgers/${l.id}`} style={{ color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}>
                                            <Eye size={16} /> View Statement
                                        </Link>
                                    )}
                                    {canEdit && (
                                        <button onClick={() => handleEdit(l)} style={{ color: '#4b5563', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <Edit size={16} /> Edit
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
                </>
            )}
        </Layout>
    );
};

export default Ledgers;
