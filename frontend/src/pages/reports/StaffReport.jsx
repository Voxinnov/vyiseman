import React, { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import DataTable from '../../components/DataTable';
import { ReportService, UserService, AuthService } from '../../services/api';
import { useOrganization } from '../../context/OrganizationContext';
import { exportToPDF, exportToExcel } from '../../utils/exportUtils';
import { Download, Loader, Calendar, User, FileText, TrendingUp, Filter } from 'lucide-react';

const StaffReport = () => {
    const canViewList = AuthService.hasPerm('reports_staff_list');
    const canViewLeaves = AuthService.hasPerm('reports_staff_leaves');
    const canViewPerformance = AuthService.hasPerm('reports_staff_performance');
    const canExport = AuthService.hasPerm('reports_staff_export');
    const { organization } = useOrganization();

    const [activeTab, setActiveTab] = useState(
        canViewList ? 'list' : (canViewLeaves ? 'leave' : (canViewPerformance ? 'performance' : 'none'))
    );
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);

    // Filters
    const [staffList, setStaffList] = useState([]);
    const [filters, setFilters] = useState({
        staffId: '',
        startDate: '',
        endDate: '',
        type: '' // For leaves
    });

    useEffect(() => {
        loadStaffList();
    }, []);

    useEffect(() => {
        loadData();
    }, [activeTab, filters]); // Reload when tab or filters change

    const loadStaffList = async () => {
        try {
            const res = await ReportService.getStaffReport(); // Or UserService.getAll() filtered by role
            setStaffList(res.data);
        } catch (e) {
            console.error("Failed to load staff list for filter", e);
        }
    };

    const loadData = async () => {
        setLoading(true);
        try {
            let res;
            if (activeTab === 'list') {
                res = await ReportService.getStaffReport(filters);
            } else if (activeTab === 'leave') {
                res = await ReportService.getStaffLeaveReport(filters);
            } else if (activeTab === 'performance') {
                res = await ReportService.getStaffPerformanceReport(filters);
            }
            setData(res.data);
        } catch (error) {
            console.error("Error loading report", error);
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    const handleExportPDF = () => {
        if (activeTab === 'list') {
            const headers = ['ID', 'Name', 'Email', 'Role', 'Status', 'Assigned Leads', 'Attendance (Days)', 'Joined'];
            const rows = data.map(u => [u.id, u.name, u.email, u.role, u.isActive ? 'Active' : 'Inactive', u.assignedLeads, u.attendanceDaysThisMonth, new Date(u.joinedDate).toLocaleDateString()]);
            exportToPDF(headers, rows, 'Staff_List_Report', 'portrait', organization?.name);
        } else if (activeTab === 'leave') {
            const headers = ['Staff Name', 'Type', 'Duration', 'Start Date', 'End Date', 'Reason', 'Status'];
            const rows = data.map(l => [l.user?.name, l.type, l.duration, l.startDate, l.endDate, l.reason, l.status]);
            exportToPDF(headers, rows, 'Staff_Leave_Report', 'portrait', organization?.name);
        } else if (activeTab === 'performance') {
            const headers = ['Name', 'Total Leads Assigned', 'Converted Leads', 'Conversion Rate (%)'];
            const rows = data.map(p => [p.name, p.totalLeads, p.convertedLeads, `${p.conversionRate}%`]);
            exportToPDF(headers, rows, 'Staff_Performance_Report', 'portrait', organization?.name);
        }
    };

    const handleExportExcel = () => {
        exportToExcel(data, `Staff_${activeTab}_Report`);
    };

    // Columns Definitions
    const listColumns = [
        { key: 'name', label: 'Name', cellStyle: { fontWeight: 600 } },
        { key: 'email', label: 'Email' },
        { key: 'role', label: 'Role' },
        { key: 'isActive', label: 'Status', render: v => v ? 'Active' : 'Inactive' },
        { key: 'assignedLeads', label: 'Leads', align: 'center' },
        { key: 'attendanceDaysThisMonth', label: 'Attendance (Month)', align: 'center' }
    ];

    const leaveColumns = [
        { key: 'user.name', label: 'Staff Name', render: (_, row) => row.user?.name },
        { key: 'type', label: 'Type' },
        { key: 'startDate', label: 'From' },
        { key: 'endDate', label: 'To' },
        { key: 'status', label: 'Status', render: v => <span style={{ color: v === 'Approved' ? 'green' : v === 'Rejected' ? 'red' : 'orange', fontWeight: 600 }}>{v}</span> }
    ];

    const performanceColumns = [
        { key: 'name', label: 'Staff Name', cellStyle: { fontWeight: 600 } },
        { key: 'totalLeads', label: 'Total Leads', align: 'center' },
        { key: 'convertedLeads', label: 'Converted', align: 'center', cellStyle: { color: 'green', fontWeight: 600 } },
        { key: 'conversionRate', label: 'Conversion Rate', align: 'center', render: v => `${v}%`, cellStyle: { fontWeight: 700 } }
    ];
    if (activeTab === 'none') {
        return (
            <Layout>
                <div style={{ padding: '40px', textAlign: 'center' }}>
                    <h2 style={{ color: '#ef4444' }}>Access Denied</h2>
                    <p>You do not have permission to view any Staff Reports.</p>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div style={{ padding: '0 20px 40px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <h1 style={{ margin: 0 }}>Staff Reports</h1>
                    {canExport && (
                        <div style={{ display: 'flex', gap: 10 }}>
                            <button onClick={handleExportPDF} className="btn-secondary" style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                                <FileText size={16} /> PDF
                            </button>
                            <button onClick={handleExportExcel} className="btn-secondary" style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                                <Download size={16} /> Excel
                            </button>
                        </div>
                    )}
                </div>

                {/* Tabs */}
                <div style={{ display: 'flex', gap: 20, borderBottom: '1px solid #ddd', marginBottom: 20 }}>
                    {[
                        { id: 'list', label: 'Staff List', icon: <User size={16} />, perm: canViewList },
                        { id: 'leave', label: 'Leave Report', icon: <Calendar size={16} />, perm: canViewLeaves },
                        { id: 'performance', label: 'Performance', icon: <TrendingUp size={16} />, perm: canViewPerformance }
                    ].filter(tab => tab.perm).map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            style={{
                                padding: '10px 15px',
                                background: 'none',
                                border: 'none',
                                borderBottom: activeTab === tab.id ? '2px solid var(--primary)' : 'none',
                                color: activeTab === tab.id ? 'var(--primary)' : '#666',
                                fontWeight: activeTab === tab.id ? 600 : 400,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6
                            }}
                        >
                            {tab.icon} {tab.label}
                        </button>
                    ))}
                </div>

                {/* Filter Bar */}
                <div className="glass-panel" style={{ padding: 15, marginBottom: 20, display: 'flex', gap: 15, alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#666', fontWeight: 600 }}>
                        <Filter size={16} /> Filters:
                    </div>

                    <select
                        className="input-field"
                        style={{ width: 200, margin: 0 }}
                        value={filters.staffId}
                        onChange={e => handleFilterChange('staffId', e.target.value)}
                    >
                        <option value="">All Staff</option>
                        {staffList.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>

                    <input
                        type="date"
                        className="input-field"
                        style={{ width: 150, margin: 0 }}
                        value={filters.startDate}
                        onChange={e => handleFilterChange('startDate', e.target.value)}
                        placeholder="Start Date"
                    />
                    <span style={{ color: '#999' }}>-</span>
                    <input
                        type="date"
                        className="input-field"
                        style={{ width: 150, margin: 0 }}
                        value={filters.endDate}
                        onChange={e => handleFilterChange('endDate', e.target.value)}
                        placeholder="End Date"
                    />

                    {activeTab === 'leave' && (
                        <select
                            className="input-field"
                            style={{ width: 150, margin: 0 }}
                            value={filters.type}
                            onChange={e => handleFilterChange('type', e.target.value)}
                        >
                            <option value="">All Leave Types</option>
                            <option value="CL">Casual Leave (CL)</option>
                            <option value="ECL">Emergency Leave (ECL)</option>
                            <option value="ML">Medical Leave (ML)</option>
                        </select>
                    )}

                    <button
                        onClick={() => setFilters({ staffId: '', startDate: '', endDate: '', type: '' })}
                        style={{ background: 'none', border: 'none', color: '#666', cursor: 'pointer', textDecoration: 'underline', fontSize: 13 }}
                    >
                        Clear
                    </button>
                </div>

                {/* Data Table */}
                {loading ? (
                    <div style={{ padding: 40, textAlign: 'center' }}><Loader className="spin" /> Loading data...</div>
                ) : (
                    <DataTable
                        data={data}
                        columns={
                            activeTab === 'list' ? listColumns :
                                activeTab === 'leave' ? leaveColumns :
                                    performanceColumns
                        }
                    />
                )}
            </div>
            <style>{`
                .btn-secondary { background: white; border: 1px solid #ddd; padding: 6px 12px; border-radius: 6px; cursor: pointer; color: #333; font-weight: 500; }
                .btn-secondary:hover { background: #f9fafb; border-color: #ccc; }
                .spin { animation: spin 1s linear infinite; }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `}</style>
        </Layout>
    );
};

export default StaffReport;
