import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { SuperAdminService } from '../services/api';
import { Building2, Users, Shield, Plus, Edit, Trash2, Receipt, Download, Landmark } from 'lucide-react';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

const SuperAdmin = () => {
    const [activeTab, setActiveTab] = useState('orgs');
    const [orgs, setOrgs] = useState([]);
    const [users, setUsers] = useState([]);
    const [roles, setRoles] = useState([]);
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);

    // Form states
    const [showOrgModal, setShowOrgModal] = useState(false);
    const [editingOrg, setEditingOrg] = useState(null);
    const [showUserModal, setShowUserModal] = useState(false);
    const [showBillingModal, setShowBillingModal] = useState(false);
    const [newOrg, setNewOrg] = useState({ name: '', email: '', contactNumber: '', maxUsers: 5, ratePerUser: 0, expiryDate: '', status: 'Active' });
    const [newUser, setNewUser] = useState({ name: '', email: '', password: '', roleId: '', organizationId: '', isSuperAdmin: false });
    const [newPayment, setNewPayment] = useState({ organizationId: '', planName: '', months: 1, userCount: 5, ratePerUser: 0, amount: 0, paymentMethod: 'Bank Transfer', transactionRef: '' });

    useEffect(() => {
        loadData();
    }, [activeTab]);

    const loadData = async () => {
        setLoading(true);
        try {
            if (activeTab === 'orgs') {
                const res = await SuperAdminService.getOrganizations();
                setOrgs(res.data);
            } else if (activeTab === 'users') {
                const res = await SuperAdminService.getUsers();
                setUsers(res.data);
                const rolesRes = await SuperAdminService.getRoles();
                setRoles(rolesRes.data);
                const orgsRes = await SuperAdminService.getOrganizations();
                setOrgs(orgsRes.data);
            } else if (activeTab === 'roles') {
                const res = await SuperAdminService.getRoles();
                setRoles(res.data);
            } else if (activeTab === 'billing') {
                const res = await SuperAdminService.getPayments();
                setPayments(res.data);
                const orgsRes = await SuperAdminService.getOrganizations();
                setOrgs(orgsRes.data);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateOrg = async (e) => {
        e.preventDefault();
        try {
            if (editingOrg) {
                await SuperAdminService.updateOrganization(editingOrg.id, newOrg);
            } else {
                await SuperAdminService.createOrganization(newOrg);
            }
            setShowOrgModal(false);
            setEditingOrg(null);
            setNewOrg({ name: '', email: '', contactNumber: '', maxUsers: 5, ratePerUser: 0, expiryDate: '', status: 'Active' });
            loadData();
        } catch (err) {
            alert("Error saving organization");
        }
    };
    
    const handleEditOrg = (org) => {
        setEditingOrg(org);
        setNewOrg({ 
            name: org.name,
            email: org.email || '',
            contactNumber: org.contactNumber || '',
            maxUsers: org.maxUsers || 5,
            ratePerUser: org.ratePerUser || 0,
            expiryDate: org.expiryDate ? new Date(org.expiryDate).toISOString().split('T')[0] : '',
            status: org.status || 'Active'
        });
        setShowOrgModal(true);
    };

    const handleDeleteOrg = async (id) => {
        if (!window.confirm("Are you sure you want to delete this organization?")) return;
        try {
            await SuperAdminService.deleteOrganization(id);
            loadData();
        } catch (err) {
            alert("Error deleting organization");
        }
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        try {
            await SuperAdminService.createUser(newUser);
            setShowUserModal(false);
            setNewUser({ name: '', email: '', password: '', roleId: '', organizationId: '', isSuperAdmin: false });
            loadData();
        } catch (err) {
            alert("Error creating user: " + (err.response?.data?.message || err.message));
        }
    };

    const handleRecordPayment = async (e) => {
        e.preventDefault();
        try {
            await SuperAdminService.recordPayment(newPayment);
            setShowBillingModal(false);
            setNewPayment({ organizationId: '', planName: '', months: 1, userCount: 5, ratePerUser: 0, amount: 0, paymentMethod: 'Bank Transfer', transactionRef: '' });
            loadData();
        } catch (err) {
            alert("Error recording payment");
        }
    };

    const numberToWords = (num) => {
        const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
        const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
        const g = ['', 'Thousand', 'Lakh', 'Crore'];
        if (num === 0) return 'Zero';
        const makeGroup = ([ones, tens, huns]) => {
            return [
                num > 99 ? (a[huns] + ' Hundred') : '',
                +(tens + ones) < 20 ? a[+(tens + ones)] : b[tens] + (ones ? ' ' + a[ones] : '')
            ].join(' ');
        };
        const split = (n) => {
            let res = [];
            let s = n.toString();
            if (s.length > 3) {
                res.push(s.slice(-3));
                let rest = s.slice(0, -3);
                while (rest.length > 0) {
                    res.push(rest.slice(-2));
                    rest = rest.slice(0, -2);
                }
                return res.map(x => x.split('').reverse().map(Number));
            }
            return [s.split('').reverse().map(Number)];
        };
        const parts = split(Math.floor(num));
        let words = parts.map((p, i) => {
            let grp = makeGroup(p);
            return grp.trim() ? grp + ' ' + g[i] : '';
        }).reverse().filter(x => x).join(' ');
        return 'INR ' + words + ' Only';
    };

    const downloadReceipt = (payment) => {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        const margin = 20;

        // 1. Header (Centered Text as per New Image)
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(16);
        doc.text("VYISEMAN INNOVATIONS PVT LTD", pageWidth / 2, 20, { align: 'center' });
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.text("VYISE CENTRE, DIGITAL HUB", pageWidth / 2, 26, { align: 'center' });
        doc.text("CALICUT, KERALA", pageWidth / 2, 31, { align: 'center' });
        doc.text("MOB: 9876 543 210, 9876 543 211", pageWidth / 2, 36, { align: 'center' });
        doc.text("THIS IS A COMPUTER GENERATED DOCUMENT", pageWidth / 2, 41, { align: 'center' });
        doc.text("E-Mail : support@vyise.com", pageWidth / 2, 46, { align: 'center' });

        // 2. Title
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.text("Subscription Receipt Voucher", pageWidth / 2, 60, { align: 'center' });

        // 3. Tracking Details
        doc.setFontSize(11);
        doc.text(`No. : ${payment.receiptNumber}`, margin, 75);
        doc.text(`Dated : ${new Date(payment.createdAt).toLocaleDateString('en-GB')}`, pageWidth - margin - 40, 75);

        // 4. Table Layout (Similar to Image)
        const tableBody = [
            [
                { 
                    content: `Account :\n   ${payment.organization?.name || 'N/A'}\n\n\n\nThrough :\n   Online Payment / Bank Transfer\n\nOn Account of :\n   ${payment.planName || 'Standard'} Subscription Plan - ${payment.months} Months\n\nAmount (in words) :\n   ${numberToWords(parseFloat(payment.amount))}`, 
                    styles: { cellPadding: 5, minCellHeight: 120 } 
                },
                { 
                    content: `Rs. ${parseFloat(payment.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 
                    styles: { halign: 'right', fontStyle: 'bold', fontSize: 12 } 
                }
            ]
        ];

        doc.autoTable({
            startY: 85,
            head: [['Particulars', 'Amount']],
            body: tableBody,
            theme: 'grid',
            headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], lineWidth: 0.2, lineColor: [0, 0, 0], halign: 'center', fontStyle: 'normal' },
            bodyStyles: { lineWidth: 0.2, lineColor: [0, 0, 0], textColor: [0, 0, 0], fontSize: 10 },
            columnStyles: {
                0: { cellWidth: pageWidth - margin * 2 - 40 },
                1: { cellWidth: 40 }
            },
            // After drawing the body cell, we draw the total sub-box
            didDrawCell: (data) => {
                if (data.section === 'body' && data.column.index === 1) {
                    const finalY = data.cell.y + data.cell.height;
                    // Draw double border for total box at the bottom of the cell
                    doc.setLineWidth(0.5);
                    doc.line(data.cell.x, finalY - 12, data.cell.x + data.cell.width, finalY - 12);
                    doc.line(data.cell.x, finalY - 11, data.cell.x + data.cell.width, finalY - 11);
                    doc.text(`Rs. ${parseFloat(payment.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, data.cell.x + data.cell.width - 5, finalY - 5, { align: 'right' });
                }
            }
        });

        // 5. Signature Section
        const finalY = doc.autoTable.previous.finalY + 40;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        doc.text("Authorised Signatory", pageWidth - margin - 45, finalY);

        doc.save(`Receipt_Sub_${payment.receiptNumber}.pdf`);
    };

    return (
        <Layout>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h2 style={{ fontSize: 24, fontWeight: 700, margin: 0, color: '#111827' }}>Super Admin Panel</h2>
                {activeTab === 'orgs' && (
                    <button className="btn-primary" onClick={() => setShowOrgModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Plus size={18} /> Add Vendor
                    </button>
                )}
                {activeTab === 'users' && (
                    <button className="btn-primary" onClick={() => setShowUserModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Plus size={18} /> Add Global User
                    </button>
                )}
                {activeTab === 'billing' && (
                    <button className="btn-primary" onClick={() => setShowBillingModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Landmark size={18} /> Record Payment
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid #E5E7EB', marginBottom: '24px' }}>
                <div 
                    onClick={() => setActiveTab('orgs')}
                    style={{ 
                        padding: '12px 24px', cursor: 'pointer', fontWeight: 600,
                        borderBottom: activeTab === 'orgs' ? '2px solid var(--primary)' : 'none',
                        color: activeTab === 'orgs' ? 'var(--primary)' : '#6B7280'
                    }}
                >
                    Vendors / Organizations
                </div>
                <div 
                    onClick={() => setActiveTab('users')}
                    style={{ 
                        padding: '12px 24px', cursor: 'pointer', fontWeight: 600,
                        borderBottom: activeTab === 'users' ? '2px solid var(--primary)' : 'none',
                        color: activeTab === 'users' ? 'var(--primary)' : '#6B7280'
                    }}
                >
                    Global Users
                </div>
                <div 
                    onClick={() => setActiveTab('roles')}
                    style={{ 
                        padding: '12px 24px', cursor: 'pointer', fontWeight: 600,
                        borderBottom: activeTab === 'roles' ? '2px solid var(--primary)' : 'none',
                        color: activeTab === 'roles' ? 'var(--primary)' : '#6B7280'
                    }}
                >
                    Global Roles
                </div>
                <div 
                    onClick={() => setActiveTab('billing')}
                    style={{ 
                        padding: '12px 24px', cursor: 'pointer', fontWeight: 600,
                        borderBottom: activeTab === 'billing' ? '2px solid var(--primary)' : 'none',
                        color: activeTab === 'billing' ? 'var(--primary)' : '#6B7280'
                    }}
                >
                    Billing & Payments
                </div>
            </div>

            {loading ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>Loading...</div>
            ) : (
                <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
                    {activeTab === 'orgs' && (
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                                <tr>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>NAME</th>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>EMAIL</th>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>LIMIT & BILLING</th>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>EXPIRY</th>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>STATUS</th>
                                    <th style={{ padding: '12px 20px', textAlign: 'right', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orgs.map(org => (
                                    <tr key={org.id} style={{ borderBottom: '1px solid #F3F4F6', transition: 'background 0.2s' }}>
                                        <td style={{ padding: '16px 20px', fontSize: 14, fontWeight: 500 }}>{org.name}</td>
                                        <td style={{ padding: '16px 20px', fontSize: 14, color: '#6B7280' }}>{org.email}</td>
                                        <td style={{ padding: '16px 20px', fontSize: 14 }}>
                                            <div style={{ fontWeight: 600 }}>{org.maxUsers} Users</div>
                                            <div style={{ fontSize: 11, color: '#6B7280' }}>Rate: ₹{org.ratePerUser}/mo</div>
                                        </td>
                                        <td style={{ padding: '16px 20px', fontSize: 14 }}>
                                            {org.expiryDate ? (
                                                <span style={{ color: new Date(org.expiryDate) < new Date() ? '#DC2626' : 'inherit' }}>
                                                    {new Date(org.expiryDate).toLocaleDateString()}
                                                </span>
                                            ) : 'Never'}
                                        </td>
                                        <td style={{ padding: '16px 20px' }}>
                                            <span style={{ 
                                                padding: '4px 8px', borderRadius: 4, fontSize: 12, fontWeight: 600,
                                                background: org.status === 'Active' ? '#ECFDF5' : '#FEF2F2',
                                                color: org.status === 'Active' ? '#059669' : '#DC2626'
                                            }}>
                                                {org.status}
                                            </span>
                                        </td>
                                        <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                                            <button 
                                                onClick={() => handleEditOrg(org)}
                                                style={{ background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', marginRight: 12 }}
                                            ><Edit size={16} /></button>
                                            <button 
                                                onClick={() => handleDeleteOrg(org.id)}
                                                style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer' }}
                                            ><Trash2 size={16} /></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    {activeTab === 'users' && (
                         <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                                <tr>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>USER</th>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>ORGANIZATION</th>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>ROLE</th>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>STATUS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map(user => (
                                    <tr key={user.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                                        <td style={{ padding: '16px 20px' }}>
                                            <div style={{ fontSize: 14, fontWeight: 500 }}>{user.name}</div>
                                            <div style={{ fontSize: 12, color: '#6B7280' }}>{user.email}</div>
                                            {user.isSuperAdmin && <span style={{ fontSize: 10, background: '#EFF6FF', color: '#1D4ED8', padding: '2px 6px', borderRadius: 4, fontWeight: 600, marginTop: 4, display: 'inline-block' }}>Super Admin</span>}
                                        </td>
                                        <td style={{ padding: '16px 20px', fontSize: 14 }}>{user.organization?.name || 'N/A'}</td>
                                        <td style={{ padding: '16px 20px', fontSize: 14 }}>{user.user_role?.name || 'staff'}</td>
                                        <td style={{ padding: '16px 20px' }}>
                                            <span style={{ 
                                                padding: '4px 8px', borderRadius: 4, fontSize: 12, fontWeight: 600,
                                                background: user.isActive ? '#ECFDF5' : '#FEF2F2',
                                                color: user.isActive ? '#059669' : '#DC2626'
                                            }}>
                                                {user.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    {activeTab === 'roles' && (
                         <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                                <tr>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>ROLE NAME</th>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>DESCRIPTION</th>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>PERMISSIONS</th>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>USERS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {roles.map(role => (
                                    <tr key={role.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                                        <td style={{ padding: '16px 20px', fontSize: 14, fontWeight: 600 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <span style={{
                                                    width: 32, height: 32, borderRadius: '50%',
                                                    background: '#EFF6FF', color: '#1D4ED8',
                                                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                                    fontSize: 12, fontWeight: 700
                                                }}>{role.name?.charAt(0).toUpperCase()}</span>
                                                {role.name}
                                            </div>
                                        </td>
                                        <td style={{ padding: '16px 20px', fontSize: 14, color: '#6B7280' }}>{role.description || '—'}</td>
                                        <td style={{ padding: '16px 20px', fontSize: 14 }}>
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                                {role.permissions?.includes('*') ? (
                                                    <span style={{ background: '#FEF3C7', color: '#92400E', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>Full Access (*)</span>
                                                ) : (
                                                    <>
                                                        {role.permissions?.slice(0, 4).map(p => (
                                                            <span key={p} style={{ background: '#F3F4F6', color: '#374151', padding: '2px 6px', borderRadius: 4, fontSize: 11 }}>{p}</span>
                                                        ))}
                                                        {role.permissions?.length > 4 && (
                                                            <span style={{ fontSize: 11, color: '#6B7280', padding: '2px 6px' }}>+{role.permissions.length - 4} more</span>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                        <td style={{ padding: '16px 20px', fontSize: 13, color: '#6B7280' }}>
                                            {role.users?.length ?? '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    {activeTab === 'billing' && (
                         <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                                <tr>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>RECEIPT</th>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>VENDOR</th>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>PLAN DETAILS</th>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>AMOUNT</th>
                                    <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>DATE</th>
                                    <th style={{ padding: '12px 20px', textAlign: 'right', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>ACTION</th>
                                </tr>
                            </thead>
                            <tbody>
                                {payments.map(p => (
                                    <tr key={p.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                                        <td style={{ padding: '16px 20px', fontSize: 13, fontWeight: 600 }}>{p.receiptNumber}</td>
                                        <td style={{ padding: '16px 20px', fontSize: 14 }}>{p.organization?.name}</td>
                                        <td style={{ padding: '16px 20px', fontSize: 13, color: '#6B7280' }}>
                                            <div>{p.userCount} Users / {p.months} Months</div>
                                            <div style={{ fontSize: 11 }}>{p.paymentMethod}</div>
                                        </td>
                                        <td style={{ padding: '16px 20px', fontSize: 14, fontWeight: 700, color: '#059669' }}>₹{p.amount}</td>
                                        <td style={{ padding: '16px 20px', fontSize: 13 }}>{new Date(p.paymentDate).toLocaleDateString()}</td>
                                        <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                                            <button 
                                                onClick={() => downloadReceipt(p)}
                                                className="btn-secondary" 
                                                style={{ padding: '4px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                            >
                                                <Download size={14} /> Receipt
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            )}

            {showOrgModal && (
                // ... (previous modal code)
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div className="card" style={{ width: '400px', padding: '24px' }}>
                        <h3 style={{ marginBottom: '20px' }}>Add New Vendor</h3>
                        <form onSubmit={handleCreateOrg}>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: 14, marginBottom: 8 }}>Name</label>
                                <input className="input-field" value={newOrg.name} onChange={e => setNewOrg({...newOrg, name: e.target.value})} required />
                            </div>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: 14, marginBottom: 8 }}>Email</label>
                                <input className="input-field" type="email" value={newOrg.email} onChange={e => setNewOrg({...newOrg, email: e.target.value})} required />
                            </div>
                            <div style={{ marginBottom: '24px' }}>
                                <label style={{ display: 'block', fontSize: 14, marginBottom: 8 }}>Contact Number</label>
                                <input className="input-field" value={newOrg.contactNumber} onChange={e => setNewOrg({...newOrg, contactNumber: e.target.value})} />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: '16px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>User Limit</label>
                                    <input 
                                        className="input-field" 
                                        type="number"
                                        value={newOrg.maxUsers} 
                                        onChange={e => setNewOrg({...newOrg, maxUsers: e.target.value})} 
                                        required 
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>Rate / User (₹)</label>
                                    <input 
                                        className="input-field" 
                                        type="number"
                                        value={newOrg.ratePerUser} 
                                        onChange={e => setNewOrg({...newOrg, ratePerUser: e.target.value})} 
                                        required 
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: '20px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>Expiry Date</label>
                                    <input 
                                        className="input-field" 
                                        type="date"
                                        value={newOrg.expiryDate} 
                                        onChange={e => setNewOrg({...newOrg, expiryDate: e.target.value})} 
                                        required 
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>Account Status</label>
                                    <select className="input-field" value={newOrg.status} onChange={e => setNewOrg({...newOrg, status: e.target.value})}>
                                        <option value="Active">Active</option>
                                        <option value="Inactive">Inactive</option>
                                        <option value="Suspended">Suspended</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ textAlign: 'center', marginBottom: 20, padding: 10, background: '#F0FDF4', borderRadius: 8, border: '1px solid #BBF7D0' }}>
                                <span style={{ fontSize: 12, color: '#166534', fontWeight: 600 }}>
                                    Total: ₹{newOrg.maxUsers * newOrg.ratePerUser}/month
                                </span>
                            </div>
                            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                                <button type="button" className="btn-secondary" onClick={() => { setShowOrgModal(false); setEditingOrg(null); }}>Cancel</button>
                                <button type="submit" className="btn-primary">{editingOrg ? 'Update Vendor' : 'Create'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showUserModal && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div className="card" style={{ width: '450px', padding: '24px' }}>
                        <h3 style={{ marginBottom: '20px' }}>Add New Global User</h3>
                        <form onSubmit={handleCreateUser}>
                            <div style={{ marginBottom: '12px' }}>
                                <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>Name</label>
                                <input className="input-field" value={newUser.name} onChange={e => setNewUser({...newUser, name: e.target.value})} required />
                            </div>
                            <div style={{ marginBottom: '12px' }}>
                                <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>Email</label>
                                <input className="input-field" type="email" value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} required />
                            </div>
                            <div style={{ marginBottom: '12px' }}>
                                <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>Password</label>
                                <input className="input-field" type="password" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} required />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: '16px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>Organization</label>
                                    <select className="input-field" value={newUser.organizationId} onChange={e => setNewUser({...newUser, organizationId: e.target.value})}>
                                        <option value="">Select Organization</option>
                                        {orgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>Role</label>
                                    <select className="input-field" value={newUser.roleId} onChange={e => setNewUser({...newUser, roleId: e.target.value})}>
                                        <option value="">Select Role</option>
                                        {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                                    <input type="checkbox" checked={newUser.isSuperAdmin} onChange={e => setNewUser({...newUser, isSuperAdmin: e.target.checked})} />
                                    Grant Super Admin Privileges
                                </label>
                            </div>
                            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                                <button type="button" className="btn-secondary" onClick={() => setShowUserModal(false)}>Cancel</button>
                                <button type="submit" className="btn-primary">Create User</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showBillingModal && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div className="card" style={{ width: '500px', maxHeight: '90vh', overflowY: 'auto', padding: '28px' }}>
                        <h3 style={{ marginBottom: '4px', display: 'flex', alignItems: 'center', gap: 10, fontSize: 18 }}>
                            <Landmark color="var(--primary)" size={20} /> Record Subscription Payment
                        </h3>
                        <p style={{ fontSize: 12, color: '#6B7280', marginBottom: 20 }}>All fields are customizable — enter the agreed price for this vendor.</p>
                        <form onSubmit={handleRecordPayment}>

                            {/* Org Selection */}
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Vendor / Organization <span style={{color:'red'}}>*</span></label>
                                <select 
                                    className="input-field" 
                                    value={newPayment.organizationId} 
                                    onChange={e => {
                                        const org = orgs.find(o => o.id === Number(e.target.value));
                                        const uCount = org?.maxUsers || 5;
                                        const rate = org?.ratePerUser || 0;
                                        setNewPayment(prev => ({
                                            ...prev,
                                            organizationId: e.target.value,
                                            userCount: uCount,
                                            ratePerUser: rate,
                                            amount: uCount * rate * prev.months
                                        }));
                                    }}
                                    required
                                >
                                    <option value="">— Select Vendor —</option>
                                    {orgs.map(o => <option key={o.id} value={o.id}>{o.name} ({o.maxUsers} users)</option>)}
                                </select>
                            </div>

                            {/* Plan Name */}
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Plan / Package Name</label>
                                <input 
                                    className="input-field"
                                    placeholder="e.g. Basic Plan, Enterprise, Custom Pack..."
                                    value={newPayment.planName}
                                    onChange={e => setNewPayment({...newPayment, planName: e.target.value})}
                                />
                            </div>

                            {/* Duration + Users */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: '16px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Duration (Months) <span style={{color:'red'}}>*</span></label>
                                    <input 
                                        type="number" min="1" className="input-field" 
                                        value={newPayment.months} 
                                        onChange={e => setNewPayment(prev => ({
                                            ...prev, 
                                            months: e.target.value,
                                            amount: prev.userCount * prev.ratePerUser * e.target.value
                                        }))}
                                        required 
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Number of Users</label>
                                    <input 
                                        type="number" min="1" className="input-field" 
                                        value={newPayment.userCount} 
                                        onChange={e => setNewPayment(prev => ({
                                            ...prev,
                                            userCount: e.target.value,
                                            amount: e.target.value * prev.ratePerUser * prev.months
                                        }))}
                                    />
                                </div>
                            </div>

                            {/* Rate Per User */}
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Rate Per User / Month (₹)</label>
                                <div style={{ position: 'relative' }}>
                                    <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontWeight: 600 }}>₹</span>
                                    <input 
                                        type="number" min="0" className="input-field" 
                                        style={{ paddingLeft: 28 }}
                                        placeholder="0 (leave blank for flat rate)"
                                        value={newPayment.ratePerUser}
                                        onChange={e => setNewPayment(prev => ({
                                            ...prev,
                                            ratePerUser: e.target.value,
                                            amount: prev.userCount * e.target.value * prev.months
                                        }))}
                                    />
                                </div>
                                <div style={{ fontSize: 11, color: '#6B7280', marginTop: 4 }}>
                                    Suggested: {newPayment.userCount} users × ₹{newPayment.ratePerUser || 0} × {newPayment.months} months = ₹{newPayment.userCount * (newPayment.ratePerUser || 0) * newPayment.months}
                                </div>
                            </div>

                            {/* Custom Amount Box */}
                            <div style={{ background: '#F0FDF4', border: '2px solid #86EFAC', borderRadius: '10px', padding: '16px', marginBottom: '20px' }}>
                                <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#166534', marginBottom: 8 }}>
                                    💰 Final Billed Amount (Editable) <span style={{color:'red'}}>*</span>
                                </label>
                                <div style={{ position: 'relative' }}>
                                    <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 20, fontWeight: 700, color: '#15803D' }}>₹</span>
                                    <input 
                                        type="number" min="0" required
                                        className="input-field"
                                        style={{ paddingLeft: 32, fontSize: 22, fontWeight: 700, color: '#15803D', background: 'white', border: '1px solid #86EFAC' }}
                                        value={newPayment.amount}
                                        onChange={e => setNewPayment({...newPayment, amount: e.target.value})}
                                        placeholder="Enter custom amount"
                                    />
                                </div>
                                <div style={{ fontSize: 11, color: '#16A34A', marginTop: 6 }}>✏️ You can override the auto-calculated amount with any custom price</div>
                            </div>

                            {/* Payment Method + Ref */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: '20px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Payment Method</label>
                                    <select className="input-field" value={newPayment.paymentMethod} onChange={e => setNewPayment({...newPayment, paymentMethod: e.target.value})}>
                                        <option value="Bank Transfer">Bank Transfer</option>
                                        <option value="Cash">Cash</option>
                                        <option value="Online / UPI">Online / UPI</option>
                                        <option value="Cheque">Cheque</option>
                                        <option value="NEFT/RTGS">NEFT / RTGS</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Transaction Ref #</label>
                                    <input className="input-field" value={newPayment.transactionRef} onChange={e => setNewPayment({...newPayment, transactionRef: e.target.value})} placeholder="UTR / Cheque # / Order ID" />
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                                <button type="button" className="btn-secondary" onClick={() => { setShowBillingModal(false); setNewPayment({ organizationId: '', planName: '', months: 1, userCount: 5, ratePerUser: 0, amount: 0, paymentMethod: 'Bank Transfer', transactionRef: '' }); }}>Cancel</button>
                                <button type="submit" className="btn-primary" style={{ minWidth: 140 }}>✅ Record Payment</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </Layout>
    );
};

export default SuperAdmin;
