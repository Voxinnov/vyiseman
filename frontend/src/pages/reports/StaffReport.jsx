import React, { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import DataTable from '../../components/DataTable';
import { ReportService } from '../../services/api';
import { exportToCSV } from '../../utils/csvExport';
import { Download, Loader } from 'lucide-react';

const StaffReport = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            const res = await ReportService.getStaffReport();
            setData(res.data);
            setLoading(false);
        } catch (error) {
            console.error("Error loading staff report", error);
            setError(error.response?.data?.message || error.message);
            setLoading(false);
        }
    };

    const handleExport = () => {
        const exportData = data.map(staff => ({
            ID: staff.id,
            Name: staff.name,
            Email: staff.email,
            Role: staff.role,
            'Active Status': staff.isActive ? 'Active' : 'Inactive',
            'Assigned Leads': staff.assignedLeads,
            'Attendance Days (This Month)': staff.attendanceDaysThisMonth,
            'Joined Date': new Date(staff.joinedDate).toLocaleDateString()
        }));
        exportToCSV(exportData, 'staff_report');
    };

    const columns = [
        { key: 'id', label: 'ID', render: (val) => `#${val}` },
        { key: 'name', label: 'Name', cellStyle: { fontWeight: 600 } },
        { key: 'email', label: 'Email', cellStyle: { color: '#666' } },
        {
            key: 'isActive',
            label: 'Status',
            align: 'center',
            render: (val) => (
                <span style={{
                    padding: '3px 10px',
                    borderRadius: 12,
                    fontSize: 11,
                    fontWeight: 600,
                    background: val ? '#dcfce7' : '#fee2e2',
                    color: val ? '#166534' : '#991b1b'
                }}>
                    {val ? 'Active' : 'Inactive'}
                </span>
            )
        },
        {
            key: 'assignedLeads',
            label: 'Assigned Leads',
            align: 'center',
            cellStyle: { fontWeight: 600 }
        },
        {
            key: 'attendanceDaysThisMonth',
            label: 'Attendance (Month)',
            align: 'center',
            render: (val) => `${val} Days`,
            cellStyle: { fontWeight: 600, color: 'var(--primary)' }
        },
        {
            key: 'joinedDate',
            label: 'Joined',
            render: (val) => new Date(val).toLocaleDateString(),
            cellStyle: { fontSize: 12, color: '#666' }
        }
    ];

    const filterConfig = {
        isActive: { label: 'Status' },
        role: { label: 'Role' }
    };

    if (loading) return <Layout><div style={{ padding: 40 }}><Loader className="spin" /> Loading...</div></Layout>;
    if (error) return <Layout><div style={{ padding: 40, color: 'red' }}>Error: {error}</div></Layout>;

    return (
        <Layout>
            <div style={{ padding: '0 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <div>
                        <h1 style={{ margin: 0 }}>Staff Report</h1>
                        <p style={{ color: '#666', margin: '5px 0 0' }}>Total Staff: {data.length}</p>
                    </div>
                    <button onClick={handleExport} className="btn-primary" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <Download size={18} /> Export to CSV
                    </button>
                </div>

                <DataTable
                    data={data}
                    columns={columns}
                    searchableColumns={['name', 'email', 'id']}
                    filterConfig={filterConfig}
                />
            </div>

            <style>{`
                .spin { animation: spin 1s linear infinite; }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `}</style>
        </Layout>
    );
};

export default StaffReport;
