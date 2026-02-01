import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { StaffService } from '../services/api';

const Staff = () => {
    const [staff, setStaff] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [newItem, setNewItem] = useState({ name: '', email: '', password: 'password123', role: 'staff' });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const response = await StaffService.getAll();
            setStaff(response.data);
        } catch (error) {
            console.error("Error loading staff", error);
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await StaffService.create(newItem);
            setShowForm(false);
            setNewItem({ name: '', email: '', password: 'password123', role: 'staff' });
            loadData();
        } catch (error) {
            console.error("Error creating staff", error);
            alert("Failed to create staff (Check Admin permissions)");
        }
    };

    return (
        <Layout>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1>Staff Management</h1>
                <button className="btn-primary" onClick={() => setShowForm(!showForm)}>+ Add Staff</button>
            </div>

            {showForm && (
                <div className="glass-panel" style={{ padding: '20px', marginBottom: '20px' }}>
                    <h3>Add New Staff</h3>
                    <form onSubmit={handleCreate} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <input className="input-field" placeholder="Name" value={newItem.name} onChange={e => setNewItem({ ...newItem, name: e.target.value })} required />
                        <input className="input-field" placeholder="Email" value={newItem.email} onChange={e => setNewItem({ ...newItem, email: e.target.value })} required />
                        <select className="input-field" value={newItem.role} onChange={e => setNewItem({ ...newItem, role: e.target.value })}>
                            <option value="staff">Staff</option>
                            <option value="manager">Manager</option>
                            <option value="admin">Admin</option>
                            <option value="accounts">Accounts</option>
                        </select>
                        <button type="submit" className="btn-primary">Save Staff</button>
                    </form>
                </div>
            )}

            <div className="glass-panel" style={{ overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead style={{ background: 'rgba(0,0,0,0.05)' }}>
                        <tr>
                            <th style={{ padding: '15px' }}>Name</th>
                            <th style={{ padding: '15px' }}>Email</th>
                            <th style={{ padding: '15px' }}>Role</th>
                        </tr>
                    </thead>
                    <tbody>
                        {staff.map(s => (
                            <tr key={s.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                <td style={{ padding: '15px' }}>{s.name}</td>
                                <td style={{ padding: '15px' }}>{s.email}</td>
                                <td style={{ padding: '15px' }}>{s.role}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Layout>
    );
};

export default Staff;
