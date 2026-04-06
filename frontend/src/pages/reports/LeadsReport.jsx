import React, { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import DataTable from '../../components/DataTable';
import { ReportService, AuthService } from '../../services/api';
import { exportToCSV } from '../../utils/csvExport';
import { Download, Loader } from 'lucide-react';

const LeadsReport = () => {
    const canView = AuthService.hasPerm('reports_leads_view');
    const canFilter = AuthService.hasPerm('reports_leads_filter');
    const canExport = AuthService.hasPerm('reports_leads_export');
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        if (!canView) return;
        try {
            setLoading(true);
            const res = await ReportService.getLeadsReport();
            setData(res.data);
            setLoading(false);
        } catch (error) {
            console.error("Error loading leads report", error);
            setError(error.response?.data?.message || error.message);
            setLoading(false);
        }
    };

    const handleExport = () => {
        const exportData = data.map(lead => ({
            ID: lead.id,
            Name: lead.name,
            Phone: lead.phone,
            'Alternative Phone': lead.alternativePhone || '',
            State: lead.state || '',
            Email: lead.email || '',
            Address: lead.address || '',
            Pincode: lead.pincode || '',
            'Preferred Course': lead.preferredCourse || '',
            Status: lead.status,
            'Follow-up Status': lead.followUpStatus,
            Source: lead.source,
            'Assigned To': lead.assignedTo,
            'Father Name': lead.fathersName || '',
            'Mother Name': lead.mothersName || '',
            DOB: lead.dob || '',
            Gender: lead.gender || '',
            Religion: lead.religion || '',
            Caste: lead.caste || '',
            'Economically Backward': lead.economicallyBackward || '',
            'Created At': new Date(lead.createdAt).toLocaleDateString(),
            'Updated At': new Date(lead.updatedAt).toLocaleDateString()
        }));
        exportToCSV(exportData, 'leads_report');
    };

    const columns = [
        { key: 'id', label: 'ID', render: (val) => `APP-${val}` },
        { key: 'name', label: 'Name', cellStyle: { fontWeight: 600 } },
        { key: 'phone', label: 'Phone' },
        { key: 'state', label: 'State' },
        { key: 'preferredCourse', label: 'Course' },
        {
            key: 'status', label: 'Status', render: (val) => (
                <span style={{
                    padding: '3px 8px',
                    borderRadius: 4,
                    fontSize: 11,
                    fontWeight: 600,
                    background: val === 'Completed' ? '#dcfce7' : '#dbeafe',
                    color: val === 'Completed' ? '#166534' : '#1e40af'
                }}>
                    {val}
                </span>
            )
        },
        { key: 'followUpStatus', label: 'Follow-up' },
        { key: 'source', label: 'Source' },
        { key: 'assignedTo', label: 'Assigned To' },
        { key: 'createdAt', label: 'Created', render: (val) => new Date(val).toLocaleDateString(), cellStyle: { fontSize: 12, color: '#666' } }
    ];

    const filterConfig = {
        status: { label: 'Status' },
        preferredCourse: { label: 'Course' },
        source: { label: 'Source' },
        followUpStatus: { label: 'Follow-up' }
    };

    if (!canView) {
        return (
            <Layout>
                <div style={{ padding: '40px', textAlign: 'center' }}>
                    <h2 style={{ color: '#ef4444' }}>Access Denied</h2>
                    <p>You do not have permission to view the Applications Report.</p>
                </div>
            </Layout>
        );
    }

    if (loading) return <Layout><div style={{ padding: 40 }}><Loader className="spin" /> Loading...</div></Layout>;
    if (error) return <Layout><div style={{ padding: 40, color: 'red' }}>Error: {error}</div></Layout>;

    return (
        <Layout>
            <div style={{ padding: '0 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <div>
                        <h1 style={{ margin: 0 }}>Applications / Leads Report</h1>
                        <p style={{ color: '#666', margin: '5px 0 0' }}>Total Records: {data.length}</p>
                    </div>
                    {canExport && (
                        <button onClick={handleExport} className="btn-primary" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            <Download size={18} /> Export to CSV
                        </button>
                    )}
                </div>

                <DataTable
                    data={data}
                    columns={columns.map(col => col.key === 'phone' ? {
                        ...col,
                        render: (val, row) => (
                            <div>
                                <div>{val}</div>
                                {row.alternativePhone && <div style={{ fontSize: 11, color: '#3b82f6', fontWeight: 600 }}>Alt: {row.alternativePhone}</div>}
                            </div>
                        )
                    } : col)}
                    searchableColumns={['name', 'phone', 'state', 'alternativePhone', 'email', 'preferredCourse', 'assignedTo']}
                    filterConfig={canFilter ? filterConfig : {}}
                />
            </div>

            <style>{`
                .spin { animation: spin 1s linear infinite; }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `}</style>
        </Layout>
    );
};

export default LeadsReport;
