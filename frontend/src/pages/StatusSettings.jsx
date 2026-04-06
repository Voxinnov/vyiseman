import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { StatusService, AuthService } from '../services/api';
import { Settings, Plus, Edit, Trash2, CheckCircle2 } from 'lucide-react';

const StatusSettings = () => {
    const [statuses, setStatuses] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({ name: '', color: '#3b82f6' });
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(false);

    const isAdmin = AuthService.hasPerm('*');

    useEffect(() => {
        loadStatuses();
    }, []);

    const loadStatuses = async () => {
        setLoading(true);
        try {
            const res = await StatusService.getAll();
            setStatuses(res.data);
        } catch (error) {
            console.error("Error loading statuses:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                await StatusService.update(editingId, formData);
            } else {
                await StatusService.create(formData);
            }
            resetForm();
            loadStatuses();
        } catch (error) {
            alert(error.response?.data?.message || "An error occurred");
        }
    };

    const resetForm = () => {
        setShowForm(false);
        setEditingId(null);
        setFormData({ name: '', color: '#3b82f6' });
    };

    const handleEdit = (status) => {
        setFormData({ name: status.name, color: status.color || '#3b82f6' });
        setEditingId(status.id);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm("Are you sure you want to delete this status?")) {
            try {
                await StatusService.delete(id);
                loadStatuses();
            } catch (error) {
                console.error("Error deleting status:", error);
            }
        }
    };

    return (
        <Layout>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                    <h1 style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <CheckCircle2 size={32} color="var(--primary)" />
                        Lead Status Management
                    </h1>
                    <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Customize statuses for your lead management workflow.</p>
                </div>
                {!showForm && isAdmin && (
                    <button
                        className="btn-primary"
                        onClick={() => { setShowForm(true); setEditingId(null); }}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                        <Plus size={18} /> Add New Status
                    </button>
                )}
            </div>

            {showForm && (
                <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px', animation: 'fadeIn 0.3s ease' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h3 style={{ margin: 0 }}>{editingId ? 'Edit Status' : 'New Status'}</h3>
                        <button onClick={resetForm} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>Cancel</button>
                    </div>
                    <form onSubmit={handleSubmit}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                            <div className="form-group">
                                <label>Status Name*</label>
                                <input
                                    className="input-field"
                                    placeholder="Enter status name (e.g. Interested)"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Badge Color</label>
                                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                    <input
                                        type="color"
                                        className="input-field"
                                        style={{ width: '50px', padding: '2px', height: '40px' }}
                                        value={formData.color}
                                        onChange={e => setFormData({ ...formData, color: e.target.value })}
                                    />
                                    <span style={{ fontSize: '12px', fontFamily: 'monospace' }}>{formData.color}</span>
                                </div>
                            </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
                            <button type="button" onClick={resetForm} className="btn-secondary" style={{ padding: '8px 16px', border: '1px solid var(--border)', background: 'transparent', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
                            <button type="submit" className="btn-primary">
                                {editingId ? 'Update Status' : 'Save Status'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ background: 'rgba(255, 255, 255, 0.05)', borderBottom: '1px solid var(--glass-border)' }}>
                                <th style={{ padding: '16px 20px' }}>Status Name</th>
                                <th style={{ padding: '16px 20px' }}>Preview</th>
                                <th style={{ padding: '16px 20px', textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="3" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading statuses...</td>
                                </tr>
                            ) : statuses.length === 0 ? (
                                <tr>
                                    <td colSpan="3" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>No statuses found.</td>
                                </tr>
                            ) : statuses.map(status => (
                                <tr key={status.id} style={{ borderBottom: '1px solid var(--glass-border)', transition: 'background 0.2s' }}>
                                    <td style={{ padding: '16px 20px' }}>
                                        <div style={{ fontWeight: 600 }}>{status.name}</div>
                                    </td>
                                    <td style={{ padding: '16px 20px' }}>
                                        <span style={{
                                            background: status.color + '20', // Add transparency
                                            color: status.color,
                                            padding: '4px 12px',
                                            borderRadius: '20px',
                                            fontSize: '12px',
                                            fontWeight: 600,
                                            border: `1px solid ${status.color}40`
                                        }}>
                                            {status.name}
                                        </span>
                                    </td>
                                    <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                                        {isAdmin && (
                                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                                                <button
                                                    onClick={() => handleEdit(status)}
                                                    style={{ background: 'none', border: 'none', color: '#4b5563', cursor: 'pointer', padding: '6px' }}
                                                    title="Edit"
                                                >
                                                    <Edit size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(status.id)}
                                                    style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', padding: '6px' }}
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
                table tr:hover {
                    background: rgba(255, 255, 255, 0.02);
                }
                `}
            </style>
        </Layout>
    );
};

export default StatusSettings;
