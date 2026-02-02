import React, { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import DataTable from '../../components/DataTable';
import { ReportService } from '../../services/api';
import { exportToCSV } from '../../utils/csvExport';
import { Download, Loader } from 'lucide-react';

const AttendanceReport = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [month, setMonth] = useState(new Date().getMonth() + 1);
    const [year, setYear] = useState(new Date().getFullYear());

    useEffect(() => {
        loadData();
    }, [month, year]);

    const loadData = async () => {
        try {
            setLoading(true);
            const res = await ReportService.getAttendanceReport({ month, year });
            setData(res.data);
            setLoading(false);
        } catch (error) {
            console.error("Error loading attendance report", error);
            setError(error.response?.data?.message || error.message);
            setLoading(false);
        }
    };

    const handleExport = () => {
        const exportData = data.map(record => ({
            Date: new Date(record.date).toLocaleDateString(),
            'User ID': record.userId,
            'User Name': record.userName,
            Email: record.userEmail,
            Status: record.currentStatus,
            'Work Hours': record.workHours
        }));
        exportToCSV(exportData, `attendance_report_${month}_${year}`);
    };

    const columns = [
        {
            key: 'date',
            label: 'Date',
            render: (val) => new Date(val).toLocaleDateString('en-US', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            }),
            cellStyle: { fontWeight: 600 }
        },
        { key: 'userName', label: 'Staff Name' },
        { key: 'userEmail', label: 'Email', cellStyle: { color: '#666' } },
        {
            key: 'currentStatus',
            label: 'Status',
            align: 'center',
            render: (val) => (
                <span style={{
                    padding: '3px 10px',
                    borderRadius: 12,
                    fontSize: 11,
                    fontWeight: 600,
                    background: val === 'Working' ? '#dcfce7' :
                        val === 'Offline' ? '#f1f5f9' : '#fef3c7',
                    color: val === 'Working' ? '#166534' :
                        val === 'Offline' ? '#64748b' : '#92400e'
                }}>
                    {val}
                </span>
            )
        },
        {
            key: 'workHours',
            label: 'Work Hours',
            align: 'center',
            render: (val) => `${val} hrs`,
            cellStyle: { fontWeight: 600, color: 'var(--primary)' }
        }
    ];

    const filterConfig = {
        currentStatus: { label: 'Status' },
        userName: { label: 'Staff Member' }
    };

    if (loading) return <Layout><div style={{ padding: 40 }}><Loader className="spin" /> Loading...</div></Layout>;
    if (error) return <Layout><div style={{ padding: 40, color: 'red' }}>Error: {error}</div></Layout>;

    return (
        <Layout>
            <div style={{ padding: '0 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 15 }}>
                    <div>
                        <h1 style={{ margin: 0 }}>Attendance Report</h1>
                        <p style={{ color: '#666', margin: '5px 0 0' }}>Total Records: {data.length}</p>
                    </div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <select
                            value={month}
                            onChange={(e) => setMonth(parseInt(e.target.value))}
                            className="input-field"
                            style={{ width: 'auto' }}
                        >
                            {[...Array(12)].map((_, i) => (
                                <option key={i + 1} value={i + 1}>
                                    {new Date(2000, i).toLocaleString('default', { month: 'long' })}
                                </option>
                            ))}
                        </select>
                        <select
                            value={year}
                            onChange={(e) => setYear(parseInt(e.target.value))}
                            className="input-field"
                            style={{ width: 'auto' }}
                        >
                            {[2023, 2024, 2025, 2026].map(y => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>
                        <button onClick={handleExport} className="btn-primary" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            <Download size={18} /> Export to CSV
                        </button>
                    </div>
                </div>

                <DataTable
                    data={data}
                    columns={columns}
                    searchableColumns={['userName', 'userEmail']}
                    filterConfig={filterConfig}
                />

                {data.length === 0 && !loading && (
                    <div style={{ textAlign: 'center', padding: 40, color: '#999', marginTop: 20 }}>
                        No attendance records for {new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}
                    </div>
                )}
            </div>

            <style>{`
                .spin { animation: spin 1s linear infinite; }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `}</style>
        </Layout>
    );
};

export default AttendanceReport;
