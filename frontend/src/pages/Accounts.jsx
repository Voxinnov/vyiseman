import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { AccountService } from '../services/api';

const Accounts = () => {
    const [transactions, setTransactions] = useState([]);
    const [summary, setSummary] = useState({ income: 0, expense: 0, balance: 0 });
    const [showForm, setShowForm] = useState(false);
    const [newItem, setNewItem] = useState({ type: 'income', amount: '', description: '', paymentMode: 'Cash' });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const sumRes = await AccountService.getSummary();
            setSummary(sumRes.data);
            const listRes = await AccountService.getAll();
            setTransactions(listRes.data);
        } catch (error) {
            console.error(error);
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await AccountService.create(newItem);
            setShowForm(false);
            setNewItem({ type: 'income', amount: '', description: '', paymentMode: 'Cash' });
            loadData();
        } catch (error) {
            console.error(error);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm("Are you sure you want to delete this transaction?")) {
            try {
                await AccountService.delete(id);
                loadData();
            } catch (error) {
                console.error(error);
            }
        }
    };

    return (
        <Layout>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1>Accounts</h1>
                <div>
                    <button className="btn-primary" style={{ marginRight: '10px', background: '#10b981', border: 'none' }} onClick={() => { setNewItem({ ...newItem, type: 'income' }); setShowForm(true); }}>+ Income</button>
                    <button className="btn-primary" style={{ background: '#ef4444', border: 'none' }} onClick={() => { setNewItem({ ...newItem, type: 'expense' }); setShowForm(true); }}>- Expense</button>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '20px', marginBottom: '30px' }}>
                <div className="glass-panel" style={{ padding: '20px', flex: 1, textAlign: 'center' }}>
                    <h3 style={{ margin: 0 }}>Total Income</h3>
                    <h1 style={{ color: '#10b981' }}>₹ {summary.income}</h1>
                </div>
                <div className="glass-panel" style={{ padding: '20px', flex: 1, textAlign: 'center' }}>
                    <h3 style={{ margin: 0 }}>Total Expenses</h3>
                    <h1 style={{ color: '#ef4444' }}>₹ {summary.expense}</h1>
                </div>
                <div className="glass-panel" style={{ padding: '20px', flex: 1, textAlign: 'center' }}>
                    <h3 style={{ margin: 0 }}>Balance</h3>
                    <h1 style={{ color: 'black' }}>₹ {summary.balance}</h1>
                </div>
            </div>

            {showForm && (
                <div className="glass-panel" style={{ padding: '20px', marginBottom: '20px' }}>
                    <h3>Add {newItem.type.toUpperCase()}</h3>
                    <form onSubmit={handleCreate} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px' }}>
                        <input className="input-field" type="date" value={newItem.date || ''} onChange={e => setNewItem({ ...newItem, date: e.target.value })} />
                        <input className="input-field" placeholder="Description" value={newItem.description} onChange={e => setNewItem({ ...newItem, description: e.target.value })} required />
                        <input className="input-field" type="number" placeholder="Amount" value={newItem.amount} onChange={e => setNewItem({ ...newItem, amount: e.target.value })} required />
                        <select className="input-field" value={newItem.paymentMode} onChange={e => setNewItem({ ...newItem, paymentMode: e.target.value })}>
                            <option value="Cash">Cash</option>
                            <option value="Online">Online</option>
                            <option value="Bank Transfer">Bank Transfer</option>
                        </select>
                        <div style={{ gridColumn: 'span 2', textAlign: 'right' }}>
                            <button type="button" onClick={() => setShowForm(false)} style={{ marginRight: 10, padding: '8px 16px', border: 'none', background: '#ccc', borderRadius: 4, cursor: 'pointer' }}>Cancel</button>
                            <button type="submit" className="btn-primary">Save Transaction</button>
                        </div>
                    </form>
                </div>
            )}

            <div className="glass-panel" style={{ padding: '20px' }}>
                <h3>Recent Transactions</h3>
                <table style={{ width: '100%', marginTop: '15px', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                            <th style={{ padding: '10px' }}>Date</th>
                            <th style={{ padding: '10px' }}>Description</th>
                            <th style={{ padding: '10px' }}>Type</th>
                            <th style={{ padding: '10px' }}>Amount</th>
                            <th style={{ padding: '10px' }}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {transactions.map(t => (
                            <tr key={t.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                <td style={{ padding: '10px' }}>{t.date}</td>
                                <td style={{ padding: '10px' }}>{t.description}</td>
                                <td style={{ padding: '10px', color: t.type === 'income' ? '#10b981' : '#ef4444', textTransform: 'capitalize', fontWeight: 600 }}>{t.type}</td>
                                <td style={{ padding: '10px', fontWeight: 'bold' }}>₹ {t.amount}</td>
                                <td style={{ padding: '10px' }}>
                                    <button onClick={() => handleDelete(t.id)} style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>Delete</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Layout>
    );
};

export default Accounts;
