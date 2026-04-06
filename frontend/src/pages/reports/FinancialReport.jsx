import React, { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import DataTable from '../../components/DataTable';
import { ReportService, AuthService } from '../../services/api';
import { exportToCSV } from '../../utils/csvExport';
import { Download, Loader } from 'lucide-react';

const FinancialReport = () => {
    const canView = AuthService.hasPerm('reports_financial_view');
    const canFilter = AuthService.hasPerm('reports_financial_filter');
    const canExport = AuthService.hasPerm('reports_financial_export');
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('fees'); // 'fees' or 'transactions'

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        if (!canView) return;
        try {
            setLoading(true);
            const res = await ReportService.getFinancialReport();
            setData(res.data);
            setLoading(false);
        } catch (error) {
            console.error("Error loading financial report", error);
            setError(error.response?.data?.message || error.message);
            setLoading(false);
        }
    };

    const handleExportFees = () => {
        const exportData = data.feeDetails.map(fee => ({
            'Lead ID': fee.leadId,
            'Student Name': fee.studentName,
            Course: fee.course,
            'Total Fee': fee.totalFee,
            'Paid Amount': fee.paidAmount,
            'Balance Amount': fee.balanceAmount,
            Remarks: fee.remarks
        }));
        exportToCSV(exportData, 'fee_details_report');
    };

    const handleExportTransactions = () => {
        const exportData = data.transactions.map(txn => ({
            ID: txn.id,
            Type: txn.type,
            Amount: txn.amount,
            Description: txn.description || '',
            Date: new Date(txn.createdAt).toLocaleDateString()
        }));
        exportToCSV(exportData, 'transactions_report');
    };

    const feeColumns = [
        { key: 'leadId', label: 'Lead ID', render: (val) => `APP-${val}` },
        { key: 'studentName', label: 'Student Name', cellStyle: { fontWeight: 600 } },
        { key: 'course', label: 'Course' },
        { key: 'totalFee', label: 'Total Fee', align: 'right', render: (val) => `₹ ${val.toLocaleString()}`, cellStyle: { fontWeight: 600 } },
        { key: 'paidAmount', label: 'Paid', align: 'right', render: (val) => `₹ ${val.toLocaleString()}`, cellStyle: { color: '#16a34a' } },
        {
            key: 'balanceAmount',
            label: 'Balance',
            align: 'right',
            render: (val) => `₹ ${val.toLocaleString()}`,
            cellStyle: { color: '#dc2626' }
        },
        { key: 'remarks', label: 'Remarks', render: (val) => val || '-', cellStyle: { fontSize: 12 } }
    ];

    const transactionColumns = [
        { key: 'id', label: 'ID', render: (val) => `#${val}` },
        {
            key: 'type',
            label: 'Type',
            render: (val) => (
                <span style={{
                    padding: '3px 8px',
                    borderRadius: 4,
                    fontSize: 11,
                    fontWeight: 600,
                    background: val === 'income' ? '#dcfce7' : '#fee2e2',
                    color: val === 'income' ? '#166534' : '#991b1b'
                }}>
                    {val}
                </span>
            )
        },
        {
            key: 'amount',
            label: 'Amount',
            align: 'right',
            render: (val, row) => {
                const sign = row.type === 'income' ? '+' : '-';
                return <span style={{ color: row.type === 'income' ? '#16a34a' : '#dc2626', fontWeight: 600 }}>
                    {sign} ₹ {parseFloat(val).toLocaleString()}
                </span>;
            }
        },
        { key: 'description', label: 'Description', render: (val) => val || '-' },
        { key: 'createdAt', label: 'Date', render: (val) => new Date(val).toLocaleDateString(), cellStyle: { fontSize: 12, color: '#666' } }
    ];

    const feeFilterConfig = {
        course: { label: 'Course' }
    };

    const transactionFilterConfig = {
        type: { label: 'Type' }
    };

    if (!canView) {
        return (
            <Layout>
                <div style={{ padding: '40px', textAlign: 'center' }}>
                    <h2 style={{ color: '#ef4444' }}>Access Denied</h2>
                    <p>You do not have permission to view the Financial Report.</p>
                </div>
            </Layout>
        );
    }

    if (loading) return <Layout><div style={{ padding: 40 }}><Loader className="spin" /> Loading...</div></Layout>;
    if (error) return <Layout><div style={{ padding: 40, color: 'red' }}>Error: {error}</div></Layout>;
    if (!data) return <Layout><div style={{ padding: 40 }}>No data</div></Layout>;

    return (
        <Layout>
            <div style={{ padding: '0 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <div>
                        <h1 style={{ margin: 0 }}>Financial Report</h1>
                        <p style={{ color: '#666', margin: '5px 0 0' }}>
                            {activeTab === 'fees'
                                ? `Total Fee Records: ${data.feeDetails?.length || 0}`
                                : `Total Transactions: ${data.transactions?.length || 0}`}
                        </p>
                    </div>
                    {canExport && (
                        <button
                            onClick={activeTab === 'fees' ? handleExportFees : handleExportTransactions}
                            className="btn-primary"
                            style={{ display: 'flex', gap: 8, alignItems: 'center' }}
                        >
                            <Download size={18} /> Export to CSV
                        </button>
                    )}
                </div>

                {/* Tabs */}
                <div style={{ display: 'flex', gap: 10, marginBottom: 20, borderBottom: '2px solid #e2e8f0' }}>
                    <button
                        onClick={() => setActiveTab('fees')}
                        style={{
                            padding: '10px 20px',
                            border: 'none',
                            background: 'none',
                            cursor: 'pointer',
                            borderBottom: activeTab === 'fees' ? '2px solid var(--primary)' : '2px solid transparent',
                            color: activeTab === 'fees' ? 'var(--primary)' : '#666',
                            fontWeight: activeTab === 'fees' ? 600 : 400,
                            marginBottom: -2
                        }}
                    >
                        Student Fees
                    </button>
                    <button
                        onClick={() => setActiveTab('transactions')}
                        style={{
                            padding: '10px 20px',
                            border: 'none',
                            background: 'none',
                            cursor: 'pointer',
                            borderBottom: activeTab === 'transactions' ? '2px solid var(--primary)' : '2px solid transparent',
                            color: activeTab === 'transactions' ? 'var(--primary)' : '#666',
                            fontWeight: activeTab === 'transactions' ? 600 : 400,
                            marginBottom: -2
                        }}
                    >
                        Transactions
                    </button>
                </div>

                {activeTab === 'fees' && (
                    <DataTable
                        data={data.feeDetails || []}
                        columns={feeColumns}
                        searchableColumns={['studentName', 'course', 'leadId']}
                        filterConfig={canFilter ? feeFilterConfig : {}}
                    />
                )}

                {activeTab === 'transactions' && (
                    <DataTable
                        data={data.transactions || []}
                        columns={transactionColumns}
                        searchableColumns={['description', 'id']}
                        filterConfig={canFilter ? transactionFilterConfig : {}}
                    />
                )}
            </div>

            <style>{`
                .spin { animation: spin 1s linear infinite; }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `}</style>
        </Layout>
    );
};

export default FinancialReport;
