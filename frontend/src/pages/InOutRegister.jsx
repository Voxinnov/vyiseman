import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { EntryService } from '../services/api';

const InOutRegister = () => {
    const [entries, setEntries] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [newItem, setNewItem] = useState({ type: 'IN', category: 'Courier', name: '', description: '' });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const res = await EntryService.getAll();
            setEntries(res.data);
        } catch (error) {
            console.error(error);
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await EntryService.create(newItem);
            setShowForm(false);
            setNewItem({ type: 'IN', category: 'Courier', name: '', description: '' });
            loadData();
        } catch (error) {
            console.error(error);
        }
    };

    const inEntries = entries.filter(e => e.type === 'IN');
    const outEntries = entries.filter(e => e.type === 'OUT');

    return (
        <Layout>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1>In-Out / Register</h1>
                <div>
                    <button className="btn-primary" style={{ marginRight: '10px', background: '#3b82f6', border: 'none' }} onClick={() => { setNewItem({ ...newItem, type: 'IN', category: 'Courier' }); setShowForm(true); }}>+ IN Entry</button>
                    <button className="btn-primary" style={{ background: '#f59e0b', border: 'none' }} onClick={() => { setNewItem({ ...newItem, type: 'OUT', category: 'Staff' }); setShowForm(true); }}>+ OUT Entry</button>
                </div>
            </div>

            {showForm && (
                <div className="glass-panel" style={{ padding: '20px', marginBottom: '20px' }}>
                    <h3>New {newItem.type} Entry</h3>
                    <form onSubmit={handleCreate} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <select className="input-field" value={newItem.category} onChange={e => setNewItem({ ...newItem, category: e.target.value })}>
                            {newItem.type === 'IN' ? (
                                <>
                                    <option value="Courier">Courier</option>
                                    <option value="Visitor">Visitor</option>
                                </>
                            ) : (
                                <>
                                    <option value="Staff">Staff</option>
                                    <option value="Official">Official</option>
                                </>
                            )}
                        </select>
                        <input className="input-field" placeholder="Name (Person/Company)" value={newItem.name} onChange={e => setNewItem({ ...newItem, name: e.target.value })} required />
                        <input className="input-field" style={{ gridColumn: 'span 2' }} placeholder="Description / Purpose" value={newItem.description} onChange={e => setNewItem({ ...newItem, description: e.target.value })} />
                        <button type="submit" className="btn-primary" style={{ gridColumn: 'span 2' }}>Save Entry</button>
                    </form>
                </div>
            )}

            <div style={{ display: 'flex', gap: '20px' }}>
                <div style={{ flex: 1 }}>
                    <h3 style={{ borderBottom: '2px solid black', paddingBottom: '10px' }}>IN Register</h3>
                    <div className="glass-panel" style={{ padding: '20px', marginTop: '10px' }}>
                        {inEntries.map(e => (
                            <div key={e.id} style={{ borderBottom: '1px solid #eee', padding: '10px 0' }}>
                                <strong>{e.name}</strong> ({e.category})<br />
                                <small>{e.description}</small><br />
                                <small style={{ color: 'gray' }}>{new Date(e.time).toLocaleString()}</small>
                            </div>
                        ))}
                        {inEntries.length === 0 && <p style={{ opacity: 0.6 }}>No entries.</p>}
                    </div>
                </div>
                <div style={{ flex: 1 }}>
                    <h3 style={{ borderBottom: '2px solid black', paddingBottom: '10px' }}>OUT Register</h3>
                    <div className="glass-panel" style={{ padding: '20px', marginTop: '10px' }}>
                        {outEntries.map(e => (
                            <div key={e.id} style={{ borderBottom: '1px solid #eee', padding: '10px 0' }}>
                                <strong>{e.name}</strong> ({e.category})<br />
                                <small>{e.description}</small><br />
                                <small style={{ color: 'gray' }}>{new Date(e.time).toLocaleString()}</small>
                            </div>
                        ))}
                        {outEntries.length === 0 && <p style={{ opacity: 0.6 }}>No entries.</p>}
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default InOutRegister;
