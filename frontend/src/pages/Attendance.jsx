import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { AttendanceService, LeaveService, AuthService } from '../services/api';

const Attendance = () => {
    const user = AuthService.getCurrentUser();
    const isAdmin = user?.role === 'admin' || (user?.permissions && user.permissions.includes('*')) || user?.role === 'Manager';

    const [activeTab, setActiveTab] = useState(isAdmin ? 'attendance' : 'history');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [records, setRecords] = useState([]);

    // Leave State
    const [leaves, setLeaves] = useState([]);
    const [showLeaveForm, setShowLeaveForm] = useState(false);
    const [leaveForm, setLeaveForm] = useState({ type: 'CL', startDate: '', endDate: '', reason: '' });

    // History State
    const [history, setHistory] = useState([]);
    const [historyMonth, setHistoryMonth] = useState(new Date().getMonth() + 1);
    const [historyYear, setHistoryYear] = useState(new Date().getFullYear());
    const [searchTerm, setSearchTerm] = useState('');
    const [shiftFilter, setShiftFilter] = useState('All');
    const [leaveTypeFilter, setLeaveTypeFilter] = useState('All');
    const [leaveStatusFilter, setLeaveStatusFilter] = useState('All');

    useEffect(() => {
        setSearchTerm('');
        setShiftFilter('All');
        setLeaveTypeFilter('All');
        setLeaveStatusFilter('All');
        
        if (activeTab === 'attendance' && isAdmin) loadAttendance();
        else if (activeTab === 'leaves') loadLeaves();
        else if (activeTab === 'history') loadHistory();
    }, [activeTab, date, historyMonth, historyYear]);

    const loadAttendance = async () => {
        try {
            const res = await AttendanceService.getAll({ date });
            setRecords(res.data);
        } catch (e) { console.error(e); }
    };

    const loadLeaves = async () => {
        try {
            const res = await LeaveService.getAll();
            setLeaves(res.data);
        } catch (e) { console.error(e); }
    };

    const loadHistory = async () => {
        try {
            const res = await AttendanceService.getMyHistory(historyMonth, historyYear);
            setHistory(res.data);
        } catch (e) { console.error(e); }
    };

    const submitLeave = async (e) => {
        e.preventDefault();
        try {
            await LeaveService.create(leaveForm);
            setShowLeaveForm(false);
            loadLeaves();
            setLeaveForm({ type: 'CL', startDate: '', endDate: '', reason: '' });
        } catch (e) { alert("Error applying leave"); }
    };

    const updateLeaveStatus = async (id, status) => {
        try {
            await LeaveService.updateStatus(id, status);
            loadLeaves();
        } catch (e) { alert("Error updating status"); }
    };

    const getShiftStatus = (mins) => {
        if (mins >= 480) return <span style={{ color: '#10b981', fontWeight: 'bold', background: '#d1fae5', padding: '2px 8px', borderRadius: 4, fontSize: 12 }}>Full Day</span>;
        if (mins >= 240) return <span style={{ color: '#f59e0b', fontWeight: 'bold', background: '#fef3c7', padding: '2px 8px', borderRadius: 4, fontSize: 12 }}>Half Day</span>;
        return <span style={{ color: '#ef4444', background: '#fee2e2', padding: '2px 8px', borderRadius: 4, fontSize: 12 }}>Incomplete</span>;
    };

    const formatTime = (mins) => {
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return `${h}h ${m}m`;
    };

    const months = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];

    return (
        <Layout>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1>Attendance & Leaves</h1>
                <div style={{ display: 'flex', gap: 10 }}>
                    {isAdmin && (
                        <button style={{ padding: '8px 16px', background: activeTab === 'attendance' ? 'var(--primary)' : '#e2e8f0', color: activeTab === 'attendance' ? 'white' : 'black', border: 'none', borderRadius: 6, fontWeight: 600, cursor: 'pointer' }} onClick={() => setActiveTab('attendance')}>All Staff (Daily)</button>
                    )}
                    <button style={{ padding: '8px 16px', background: activeTab === 'history' ? 'var(--primary)' : '#e2e8f0', color: activeTab === 'history' ? 'white' : 'black', border: 'none', borderRadius: 6, fontWeight: 600, cursor: 'pointer' }} onClick={() => setActiveTab('history')}>My History</button>
                    <button style={{ padding: '8px 16px', background: activeTab === 'leaves' ? 'var(--primary)' : '#e2e8f0', color: activeTab === 'leaves' ? 'white' : 'black', border: 'none', borderRadius: 6, fontWeight: 600, cursor: 'pointer' }} onClick={() => setActiveTab('leaves')}>Leave Management</button>
                </div>
            </div>

            {activeTab === 'attendance' && isAdmin && (
                <>
                    <div style={{ marginBottom: 20, display: 'flex', gap: 15 }}>
                        <input type="date" className="input-field" style={{ width: 'auto' }} value={date} onChange={e => setDate(e.target.value)} />
                        <input 
                            type="text" 
                            className="input-field" 
                            placeholder="Search by Employee..." 
                            style={{ flex: 1, maxWidth: 350 }} 
                            value={searchTerm} 
                            onChange={e => setSearchTerm(e.target.value)} 
                        />
                        <select className="input-field" style={{ width: 150 }} value={shiftFilter} onChange={e => setShiftFilter(e.target.value)}>
                            <option value="All">Shift: All</option>
                            <option value="Full Day">Full Day</option>
                            <option value="Half Day">Half Day</option>
                            <option value="Incomplete">Incomplete</option>
                        </select>
                    </div>
                    <div className="glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                <tr>
                                    <th style={{ padding: '15px' }}>Employee</th>
                                    <th style={{ padding: '15px' }}>Status</th>
                                    <th style={{ padding: '15px' }}>Worked Hours</th>
                                    <th style={{ padding: '15px' }}>Shift Status</th>
                                    <th style={{ padding: '15px' }}>First Check-in</th>
                                </tr>
                            </thead>
                            <tbody>
                                {records.filter(r => {
                                    const matchesSearch = (r.user?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                                                          (r.user?.email || '').toLowerCase().includes(searchTerm.toLowerCase());
                                    
                                    let shiftStatusVal = '';
                                    const mins = r.totalWorkMinutes || 0;
                                    if (mins >= 480) shiftStatusVal = 'Full Day';
                                    else if (mins >= 240) shiftStatusVal = 'Half Day';
                                    else shiftStatusVal = 'Incomplete';

                                    const matchesShift = shiftFilter === 'All' || shiftStatusVal === shiftFilter;
                                    
                                    return matchesSearch && matchesShift;
                                }).map(r => {
                                    let sessions = [];
                                    try { sessions = JSON.parse(r.sessions || '[]'); } catch (e) { }
                                    const firstSession = sessions.length > 0 ? sessions[0] : null;

                                    return (
                                        <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                            <td style={{ padding: '15px' }}>
                                                <div style={{ fontWeight: 600 }}>{r.user?.name || 'Unknown'}</div>
                                                <div style={{ fontSize: 12, color: '#64748b' }}>{r.user?.email}</div>
                                            </td>
                                            <td style={{ padding: '15px' }}>
                                                <span style={{
                                                    padding: '4px 8px', borderRadius: 12, fontSize: 12, fontWeight: 600,
                                                    background: r.currentStatus === 'Working' ? '#d1fae5' : r.currentStatus === 'Offline' ? '#f1f5f9' : '#dbeafe',
                                                    color: r.currentStatus === 'Working' ? '#059669' : r.currentStatus === 'Offline' ? '#64748b' : '#2563eb'
                                                }}>
                                                    {r.currentStatus === 'Lunch' ? 'Break' : r.currentStatus}
                                                </span>
                                            </td>
                                            <td style={{ padding: '15px', fontFamily: 'monospace', fontSize: 14 }}>
                                                {formatTime(r.totalWorkMinutes)}
                                            </td>
                                            <td style={{ padding: '15px' }}>
                                                {getShiftStatus(r.totalWorkMinutes)}
                                            </td>
                                            <td style={{ padding: '15px', color: '#64748b', fontSize: 13 }}>
                                                {firstSession ? new Date(firstSession.start).toLocaleTimeString() : '-'}
                                            </td>
                                        </tr>
                                    );
                                })}
                                {records.length === 0 && (
                                    <tr>
                                        <td colSpan={5} style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>No attendance records found for this date.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            {activeTab === 'history' && (
                <>
                    <div style={{ marginBottom: 20, display: 'flex', gap: 15 }}>
                        <select className="input-field" style={{ width: 150 }} value={historyMonth} onChange={e => setHistoryMonth(parseInt(e.target.value))}>
                            {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                        </select>
                        <select className="input-field" style={{ width: 100 }} value={historyYear} onChange={e => setHistoryYear(parseInt(e.target.value))}>
                            <option value={2026}>2026</option>
                            <option value={2025}>2025</option>
                            <option value={2024}>2024</option>
                        </select>
                    </div>

                    <div className="glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                <tr>
                                    <th style={{ padding: '15px' }}>Date</th>
                                    <th style={{ padding: '15px' }}>Total Hours</th>
                                    <th style={{ padding: '15px' }}>Shift Status</th>
                                    <th style={{ padding: '15px' }}>Check In</th>
                                    <th style={{ padding: '15px' }}>Check Out (Last)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {history.map(r => {
                                    let sessions = [];
                                    try { sessions = JSON.parse(r.sessions || '[]'); } catch (e) { }
                                    const firstSession = sessions.length > 0 ? sessions[0] : null;
                                    const lastSession = sessions.length > 0 ? sessions[sessions.length - 1] : null;

                                    return (
                                        <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                            <td style={{ padding: '15px', fontWeight: 600 }}>{r.date}</td>
                                            <td style={{ padding: '15px', fontFamily: 'monospace' }}>{formatTime(r.totalWorkMinutes)}</td>
                                            <td style={{ padding: '15px' }}>{getShiftStatus(r.totalWorkMinutes)}</td>
                                            <td style={{ padding: '15px', fontSize: 13, color: '#64748b' }}>
                                                {firstSession ? new Date(firstSession.start).toLocaleTimeString() : '-'}
                                            </td>
                                            <td style={{ padding: '15px', fontSize: 13, color: '#64748b' }}>
                                                {lastSession && lastSession.end ? new Date(lastSession.end).toLocaleTimeString() : (lastSession ? 'Active' : '-')}
                                            </td>
                                        </tr>
                                    );
                                })}
                                {history.length === 0 && (
                                    <tr>
                                        <td colSpan={5} style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>No history found for {months[historyMonth - 1]} {historyYear}.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            {activeTab === 'leaves' && (
                <>
                    <div style={{ marginBottom: 20, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                        <input 
                            type="text" 
                            className="input-field" 
                            placeholder="Search Employee..." 
                            style={{ width: 250 }} 
                            value={searchTerm} 
                            onChange={e => setSearchTerm(e.target.value)} 
                        />
                        <select className="input-field" style={{ width: 140 }} value={leaveTypeFilter} onChange={e => setLeaveTypeFilter(e.target.value)}>
                            <option value="All">Type: All</option>
                            <option value="CL">CL</option>
                            <option value="ECL">ECL</option>
                            <option value="ML">ML</option>
                            <option value="PV">PV</option>
                        </select>
                        <select className="input-field" style={{ width: 160 }} value={leaveStatusFilter} onChange={e => setLeaveStatusFilter(e.target.value)}>
                            <option value="All">Status: All</option>
                            <option value="Pending">Pending</option>
                            <option value="Approved">Approved</option>
                            <option value="Rejected">Rejected</option>
                        </select>
                        <div style={{ flex: 1 }}></div>
                        <button className="btn-primary" onClick={() => setShowLeaveForm(true)}>+ Apply Leave</button>
                    </div>
                    {showLeaveForm && (
                        <div className="glass-panel" style={{ padding: 20, marginBottom: 20 }}>
                            <h3>Apply for Leave</h3>
                            <form onSubmit={submitLeave} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15 }}>
                                <div>
                                    <label style={{ display: 'block', marginBottom: 5, fontSize: 13 }}>Leave Type</label>
                                    <select className="input-field" value={leaveForm.type} onChange={e => setLeaveForm({ ...leaveForm, type: e.target.value })}>
                                        <option value="CL">CL (Casual Leave)</option>
                                        <option value="ECL">ECL (Earned Leave)</option>
                                        <option value="ML">ML (Medical Leave)</option>
                                        <option value="PV">PV (Privilege Leave)</option>
                                    </select>
                                </div>
                                <div></div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: 5, fontSize: 13 }}>Start Date</label>
                                    <input type="date" className="input-field" value={leaveForm.startDate} onChange={e => setLeaveForm({ ...leaveForm, startDate: e.target.value })} required />
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: 5, fontSize: 13 }}>End Date</label>
                                    <input type="date" className="input-field" value={leaveForm.endDate} onChange={e => setLeaveForm({ ...leaveForm, endDate: e.target.value })} required />
                                </div>
                                <div style={{ gridColumn: '1 / -1' }}>
                                    <label style={{ display: 'block', marginBottom: 5, fontSize: 13 }}>Reason</label>
                                    <textarea className="input-field" value={leaveForm.reason} onChange={e => setLeaveForm({ ...leaveForm, reason: e.target.value })} />
                                </div>
                                <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 10 }}>
                                    <button type="submit" className="btn-primary">Submit Application</button>
                                    <button type="button" style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', padding: '10px 20px', borderRadius: 6, cursor: 'pointer' }} onClick={() => setShowLeaveForm(false)}>Cancel</button>
                                </div>
                            </form>
                        </div>
                    )}
                    <div className="glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                <tr>
                                    <th style={{ padding: '15px' }}>Employee</th>
                                    <th style={{ padding: '15px' }}>Type</th>
                                    <th style={{ padding: '15px' }}>Dates</th>
                                    <th style={{ padding: '15px' }}>Reason</th>
                                    <th style={{ padding: '15px' }}>Status</th>
                                    {isAdmin && <th style={{ padding: '15px' }}>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {leaves.filter(l => {
                                    const matchesSearch = (l.user?.name || '').toLowerCase().includes(searchTerm.toLowerCase());
                                    const matchesType = leaveTypeFilter === 'All' || l.type === leaveTypeFilter;
                                    const matchesStatus = leaveStatusFilter === 'All' || l.status === leaveStatusFilter;
                                    return matchesSearch && matchesType && matchesStatus;
                                }).map(l => (
                                    <tr key={l.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                        <td style={{ padding: '15px' }}>
                                            <div style={{ fontWeight: 600 }}>{l.user?.name || 'Unknown'}</div>
                                            <div style={{ fontSize: 12, color: '#64748b' }}>applied on {new Date(l.createdAt).toLocaleDateString()}</div>
                                        </td>
                                        <td style={{ padding: '15px' }}>
                                            <span style={{ padding: '4px 8px', background: '#e0f2fe', color: '#0369a1', borderRadius: 4, fontWeight: 600, fontSize: 12 }}>{l.type}</span>
                                        </td>
                                        <td style={{ padding: '15px' }}>
                                            <div>{l.startDate}</div>
                                            <div style={{ fontSize: 12, color: '#64748b' }}>to {l.endDate}</div>
                                        </td>
                                        <td style={{ padding: '15px', color: '#334155' }}>{l.reason || '-'}</td>
                                        <td style={{ padding: '15px' }}>
                                            <span style={{
                                                padding: '4px 8px', borderRadius: 12, fontSize: 12, fontWeight: 600,
                                                background: l.status === 'Approved' ? '#d1fae5' : l.status === 'Rejected' ? '#fee2e2' : '#fef3c7',
                                                color: l.status === 'Approved' ? '#059669' : l.status === 'Rejected' ? '#dc2626' : '#d97706'
                                            }}>
                                                {l.status}
                                            </span>
                                        </td>
                                        {isAdmin && (
                                            <td style={{ padding: '15px' }}>
                                                {l.status === 'Pending' && (
                                                    <div style={{ display: 'flex', gap: 5 }}>
                                                        <button onClick={() => updateLeaveStatus(l.id, 'Approved')} style={{ background: '#10b981', color: 'white', border: 'none', padding: '6px 12px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>Approve</button>
                                                        <button onClick={() => updateLeaveStatus(l.id, 'Rejected')} style={{ background: '#ef4444', color: 'white', border: 'none', padding: '6px 12px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>Reject</button>
                                                    </div>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                ))}
                                {leaves.length === 0 && (
                                    <tr>
                                        <td colSpan={isAdmin ? 6 : 5} style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>No leave applications found.</td>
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

export default Attendance;
