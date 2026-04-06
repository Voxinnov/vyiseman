import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import PhoneInput from '../components/PhoneInput';
import { EntryService, UserService, AuthService, OrganizationService } from '../services/api';

import { useOrganization } from '../context/OrganizationContext';

import jsPDF from 'jspdf';
import 'jspdf-autotable';

const InOutRegister = () => {
    const canView = AuthService.hasPerm('inout_view');
    const canManage = AuthService.hasPerm('inout_manage');
    const [entries, setEntries] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [newItem, setNewItem] = useState({ type: 'IN', category: 'Courier', name: '', description: '', remarks: '' });
    const [staffList, setStaffList] = useState([]);
    const [outCourierFields, setOutCourierFields] = useState({
        outToWhom: '', outName: '', outContent: '', outAgency: '', outNumber: '', outSendBy: ''
    });
    const [ackFields, setAckFields] = useState({
        fatherName: '', gender: 'Male', documents: [{ name: '', file: null }], mobile: '', otp: '', isOtpVerified: false
    });
    const [viewEntry, setViewEntry] = useState(null);
    const { organization } = useOrganization();

    const handleCourierFieldChange = (field, value) => {
        setOutCourierFields({ ...outCourierFields, [field]: value });
    };

    const handleAckDocChange = (index, field, value) => {
        const newDocs = [...ackFields.documents];
        newDocs[index] = { ...newDocs[index], [field]: value };
        setAckFields({ ...ackFields, documents: newDocs });
    };

    const addAckDocField = () => {
        setAckFields({ ...ackFields, documents: [...ackFields.documents, { name: '', file: null }] });
    };

    const removeAckDocField = (index) => {
        if (ackFields.documents.length > 1) {
            const newDocs = ackFields.documents.filter((_, i) => i !== index);
            setAckFields({ ...ackFields, documents: newDocs });
        }
    };

    const handleSendOtp = async () => {
        if (!ackFields.mobile) {
            alert('Please enter a mobile number first.');
            return;
        }
        try {
            const res = await EntryService.sendOtp({ mobile: ackFields.mobile });
            alert(`OTP Sent! (Mock OTP for testing: ${res.data.mockOtp})`);
        } catch (error) {
            alert(error.response?.data?.message || 'Failed to send OTP');
        }
    };

    const handleVerifyOtp = async () => {
        if (!ackFields.otp) {
            alert('Please enter the OTP.');
            return;
        }
        try {
            await EntryService.verifyOtp({ mobile: ackFields.mobile, otp: ackFields.otp });
            setAckFields({ ...ackFields, isOtpVerified: true });
            alert('OTP Verified Successfully!');
        } catch (error) {
            alert(error.response?.data?.message || 'Invalid OTP');
        }
    };

    const generateAcknowledgementPDF = async (entry) => {
        let meta = { fatherName: '', documents: [] };
        try {
            if (entry.remarks && (entry.remarks.startsWith('{') || entry.remarks.startsWith('['))) {
                meta = JSON.parse(entry.remarks);
            }
        } catch (e) { console.error(e); }

        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        // Helper to add watermark
        const addWatermark = async (pdfDoc) => {
            if (organization && organization.logo) {
                try {
                    const logoUrl = `/api${organization.logo}`;
                    const img = new Image();
                    img.src = logoUrl;
                    await new Promise((resolve) => {
                        img.onload = resolve;
                        img.onerror = resolve;
                    });

                    if (img.complete && img.naturalWidth > 0) {
                        const canvas = document.createElement('canvas');
                        const ctx = canvas.getContext('2d');
                        canvas.width = img.width;
                        canvas.height = img.height;
                        ctx.globalAlpha = 0.1; // Low opacity
                        ctx.drawImage(img, 0, 0);
                        const watermarkData = canvas.toDataURL('image/png');
                        
                        const w = 100;
                        const h = (img.height / img.width) * w;
                        const x = (pageWidth - w) / 2;
                        const y = (pageHeight - h) / 2;
                        
                        pdfDoc.addImage(watermarkData, 'PNG', x, y, w, h);
                    }
                } catch (e) {
                    console.error("Watermark error", e);
                }
            }
        };

        await addWatermark(doc);

        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        doc.text('ACKNOWLEDGEMENT', pageWidth / 2, 20, { align: 'center' });
        doc.line(pageWidth / 2 - 40, 22, pageWidth / 2 + 40, 22);

        doc.setFontSize(12);
        doc.text(`No: ${entry.id}`, 20, 35);
        doc.text(`Date: ${new Date(entry.time).toLocaleDateString('en-GB')}`, pageWidth - 20, 35, { align: 'right' });

        const genderPrefix = meta.gender === 'Female' ? 'D/o' : 'S/o';
        
        doc.setFont('helvetica', 'normal');
        let y = 50;
        const mainSentence = `Received the following documents from Sri/Smt ${entry.name} ${genderPrefix} ${meta.fatherName || '...'} on ${new Date(entry.time).toLocaleDateString('en-GB')} in relation with admission to ${entry.description || '...'}.`;
        doc.text(mainSentence, 20, y, { maxWidth: pageWidth - 40 });
        
        y += 25; // Adjusted spacing after the main sentence

        y += 20;
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text('Documents', pageWidth / 2, y, { align: 'center' });
        doc.line(pageWidth / 2 - 15, y + 2, pageWidth / 2 + 15, y + 2);

        y += 15;
        doc.setFontSize(12);
        doc.text('Send by Students', 20, y);
        doc.text('Verified and received by Edubridges', pageWidth - 20, y, { align: 'right' });

        y += 10;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        const docs = meta.documents || [];
        const displayCount = Math.max(docs.length, 12);
        for (let i = 0; i < displayCount; i++) {
            const docText = docs[i] || '.........................................................................................................................................';
            doc.text(`${i + 1}. ${docText}`, 20, y);
            y += 8;
            
            // Check for page break if we have many docs
            if (y > 250 && i < displayCount - 1) {
                doc.addPage();
                await addWatermark(doc); // Add watermark to new page
                y = 20;
            }
        }

        y += 15;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        
        const genderPrefixWithSpaces = meta.gender === 'Female' ? ' D/o ' : ' S/o ';
        const fatherSuffix = meta.fatherName ? `${genderPrefixWithSpaces}${meta.fatherName}` : '';
        doc.text(`Student Name: ${entry.name}${fatherSuffix}`, 20, y);
        const otpText = meta.otp ? ` (OTP Verified: ${meta.otp})` : '';
        doc.text(`Received by:${otpText}`, pageWidth - 20, y, { align: 'right' });

        y += 15;
        doc.text('Signature:', 20, y);
        doc.text('Signature:', pageWidth - 20, y, { align: 'right' });

        y += 25;
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        
        doc.text(`${organization?.name || 'Edubridges consultants'} is a division of VYISE Innovation Pvt Ltd - Kochin.`, pageWidth / 2, y, { align: 'center' });
        y += 5;
        doc.text(`${organization?.website || 'www.edubridges.com'}, ${organization?.email || 'info@edubridges.com'}`, pageWidth / 2, y, { align: 'center' });
        
        y += 10;
        doc.setFontSize(7);
        const terms = `TERMS AND CONDITIONS: We ${organization?.name || "Admar's EdGuide educational Consultant"}, aims to assist students in the admission process to colleges and universities since they can't directly take admission from college. We provide guidance and support throughout the process. We shall not be held liable for any consequence or risk associated with the admission process or the submission of certificates. Students are submitting their original certificate with us at their own risk. Our services are designed to assist students in navigating the admission process, but the final responsibility for their academic and personal decision lies with the students themselves. Am here by declare that I submitted my all-above documents behalf of me to submit it in the college where I took the admission. After the submission of the certificate, I am aware that I can collect my certificate back from college only.`;
        doc.text(terms, pageWidth / 2, y, { align: 'center', maxWidth: 170 });

        doc.save(`Acknowledgement_${entry.name}.pdf`);
    };

    useEffect(() => {
        if (canView) {
            loadData();
        }
    }, [canView]);

    const loadData = async () => {
        try {
            const res = await EntryService.getAll();
            setEntries(res.data);
            const userRes = await UserService.getAll();
            setStaffList(userRes.data);
        } catch (error) {
            console.error(error);
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!canManage) {
            alert("You do not have permission to create entries.");
            return;
        }
        try {
            const formData = new FormData();
            formData.append('type', newItem.type);
            formData.append('category', newItem.category);

            if (newItem.type === 'OUT' && newItem.category === 'Courier') {
                formData.append('name', `${outCourierFields.outToWhom} (${outCourierFields.outName})`);
                formData.append('description', outCourierFields.outContent);
                formData.append('remarks', `Agency: ${outCourierFields.outAgency} | No: ${outCourierFields.outNumber} | Sent By: ${outCourierFields.outSendBy}`);
            } else if (newItem.type === 'IN' && newItem.category === 'ACKNOWLEDGEMENT') {
                if (!ackFields.isOtpVerified) {
                    alert('Please verify sender OTP before saving.');
                    return;
                }
                formData.append('name', newItem.name);
                formData.append('description', newItem.description);

                // Build remarks JSON (doc names only)
                const docNames = ackFields.documents.map(d => d.name).filter(n => n.trim() !== '');
                formData.append('remarks', JSON.stringify({
                    fatherName: ackFields.fatherName,
                    gender: ackFields.gender,
                    documents: docNames,
                    mobile: ackFields.mobile,
                    otp: ackFields.otp
                }));

                // Append each document file under doc_0, doc_1, ...
                ackFields.documents.forEach((doc, idx) => {
                    if (doc.file) {
                        formData.append(`doc_${idx}`, doc.file);
                    }
                });
            } else {
                formData.append('name', newItem.name);
                formData.append('description', newItem.description);
                formData.append('remarks', newItem.remarks || '');
            }

            const res = await EntryService.create(formData);
            setShowForm(false);
            setNewItem({ type: 'IN', category: 'Courier', name: '', description: '', remarks: '' });
            setOutCourierFields({ outToWhom: '', outName: '', outContent: '', outAgency: '', outNumber: '', outSendBy: '' });
            setAckFields({ fatherName: '', documents: [{ name: '', file: null }], mobile: '', otp: '', isOtpVerified: false });
            loadData();

            // Auto download if acknowledgement
            if (newItem.category === 'ACKNOWLEDGEMENT') {
                await generateAcknowledgementPDF(res.data);
            }
        } catch (error) {
            console.error(error);
            alert('Failed to save entry: ' + (error.response?.data?.message || error.message));
        }
    };

    const inEntries = entries.filter(e => e.type === 'IN');
    const outEntries = entries.filter(e => e.type === 'OUT');

    return (
        <Layout>
            {!canView ? (
                <div style={{ padding: '40px', textAlign: 'center' }}>
                    <h2 style={{ color: '#ef4444' }}>Access Denied</h2>
                    <p>You do not have permission to view the In-Out Register.</p>
                </div>
            ) : (
                <>
            <div className="card-header" style={{ marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                <h1 style={{ margin: 0 }}>In-Out / Register</h1>
                {canManage && (
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button className="btn-primary" style={{ background: '#3b82f6', border: 'none' }} onClick={() => { setNewItem({ ...newItem, type: 'IN', category: 'Courier' }); setShowForm(true); }}>+ IN Entry</button>
                        <button className="btn-primary" style={{ background: '#f59e0b', border: 'none' }} onClick={() => { setNewItem({ ...newItem, type: 'OUT', category: 'Staff' }); setShowForm(true); }}>+ OUT Entry</button>
                    </div>
                )}
            </div>

            {showForm && (
                <div className="glass-panel" style={{ padding: '20px', marginBottom: '20px' }}>
                    <h3>New {newItem.type} Entry</h3>
                    <form onSubmit={handleCreate} className="grid-container" style={{ display: 'grid', gap: '15px' }}>
                        <select className="input-field" value={newItem.category} onChange={e => setNewItem({ ...newItem, category: e.target.value })}>
                            {newItem.type === 'IN' ? (
                                <>
                                    <option value="Courier">Courier</option>
                                    <option value="Visitor">Visitor</option>
                                    <option value="ACKNOWLEDGEMENT">ACKNOWLEDGEMENT</option>
                                </>
                            ) : (
                                <>
                                    <option value="Staff">Staff</option>
                                    <option value="Official">Official</option>
                                    <option value="Courier">Courier</option>
                                </>
                            )}
                        </select>

                        {/* Standard Name Input (Hide for OUT/Courier) */}
                        {!(newItem.type === 'OUT' && newItem.category === 'Courier') && (
                            <input className="input-field" placeholder={newItem.category === 'ACKNOWLEDGEMENT' ? "Student Name (Sri/Smt)" : (newItem.category === 'Courier' ? "Courier Service Name" : "Name (Person/Company)")} value={newItem.name} onChange={e => setNewItem({ ...newItem, name: e.target.value })} required />
                        )}

                        {/* ACKNOWLEDGEMENT Specific Fields */}
                        {newItem.type === 'IN' && newItem.category === 'ACKNOWLEDGEMENT' && (
                            <>
                                <div style={{ display: 'flex', gap: '15px' }}>
                                    <div style={{ flex: 2 }}>
                                        <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b' }}>Father's/Guardian's Name</label>
                                        <input className="input-field" placeholder="Father's Name (S/o)" value={ackFields.fatherName} onChange={e => setAckFields({ ...ackFields, fatherName: e.target.value })} required />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b' }}>Gender</label>
                                        <select 
                                            className="input-field" 
                                            value={ackFields.gender} 
                                            onChange={e => setAckFields({ ...ackFields, gender: e.target.value })}
                                            required
                                        >
                                            <option value="Male">Male</option>
                                            <option value="Female">Female</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                </div>
                                <input className="input-field" placeholder="Admission To (Course/College)" value={newItem.description} onChange={e => setNewItem({ ...newItem, description: e.target.value })} required />
                                
                                {/* OTP Section */}
                                <div style={{ 
                                    gridColumn: 'span 2', 
                                    display: 'flex', 
                                    flexWrap: 'wrap',
                                    gap: '10px', 
                                    alignItems: 'center', 
                                    background: '#f8fafc', 
                                    padding: '12px', 
                                    borderRadius: '8px', 
                                    border: '1px solid #e2e8f0' 
                                }}>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b', display: 'block', marginBottom: '4px' }}>Sender Mobile Number</label>
                                        <PhoneInput 
                                            name="mobile" 
                                            disabled={ackFields.isOtpVerified} 
                                            placeholder="Sender Mobile" 
                                            value={ackFields.mobile} 
                                            onChange={e => setAckFields({ ...ackFields, mobile: e.target.value })} 
                                            required={newItem.category === 'ACKNOWLEDGEMENT'} 
                                        />

                                    </div>
                                    {!ackFields.isOtpVerified ? (
                                        <>
                                            <div style={{ alignSelf: 'flex-end', paddingBottom: '2px' }}>
                                                <button type="button" onClick={handleSendOtp} disabled={!ackFields.mobile} style={{ background: ackFields.mobile ? '#3b82f6' : '#94a3b8', color: 'white', border: 'none', borderRadius: '4px', padding: '9px 12px', cursor: ackFields.mobile ? 'pointer' : 'not-allowed', fontSize: '13px', fontWeight: 600 }}>Send OTP</button>
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b', display: 'block', marginBottom: '4px' }}>Enter OTP</label>
                                                <input className="input-field" placeholder="4-digit PIN" value={ackFields.otp} onChange={e => setAckFields({ ...ackFields, otp: e.target.value })} />
                                            </div>
                                            <div style={{ alignSelf: 'flex-end', paddingBottom: '2px' }}>
                                                <button type="button" onClick={handleVerifyOtp} disabled={!ackFields.otp} style={{ background: ackFields.otp ? '#10b981' : '#9ca3af', color: 'white', border: 'none', borderRadius: '4px', padding: '9px 12px', cursor: ackFields.otp ? 'pointer' : 'not-allowed', fontSize: '13px', fontWeight: 600, width: '100%' }}>Verify</button>
                                            </div>
                                        </>
                                    ) : (
                                        <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                                            <div style={{ color: '#059669', background: '#d1fae5', padding: '8px 16px', borderRadius: '20px', fontSize: '13px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <span>✅</span> Verified Sender
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div style={{ gridColumn: 'span 2' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                        <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Documents Received:</label>
                                        <button type="button" onClick={addAckDocField} style={{ background: '#10b981', color: 'white', border: 'none', borderRadius: '4px', padding: '4px 12px', fontSize: '12px', cursor: 'pointer' }}>+ Add Document</button>
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        {ackFields.documents.map((doc, idx) => (
                                            <div key={idx} className="grid-container" style={{ display: 'grid', gap: '8px', alignItems: 'center', background: '#f9fafb', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                                                {/* Document Name */}
                                                <div>
                                                    <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', marginBottom: 4 }}>{idx + 1}. Document Name</div>
                                                    <input
                                                        className="input-field"
                                                        style={{ width: '100%', padding: '6px 10px' }}
                                                        placeholder={`Document ${idx + 1} name...`}
                                                        value={doc.name}
                                                        onChange={e => handleAckDocChange(idx, 'name', e.target.value)}
                                                        required={idx === 0}
                                                    />
                                                </div>
                                                {/* File Upload */}
                                                <div style={{ minWidth: 'min(200px, 100%)' }}>
                                                    <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', marginBottom: 4 }}>Upload File (optional)</div>
                                                    <label style={{
                                                        display: 'flex', alignItems: 'center', gap: 6,
                                                        padding: '6px 12px', borderRadius: 6, cursor: 'pointer',
                                                        border: '1.5px dashed #d1d5db',
                                                        background: doc.file ? '#dcfce7' : '#fff',
                                                        color: doc.file ? '#166534' : '#6b7280',
                                                        fontSize: 12, fontWeight: 600
                                                    }}>
                                                        <span>{doc.file ? '✅ ' + doc.file.name : '📎 Choose File'}</span>
                                                        <input
                                                            type="file"
                                                            style={{ display: 'none' }}
                                                            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                                                            onChange={e => handleAckDocChange(idx, 'file', e.target.files[0] || null)}
                                                        />
                                                    </label>
                                                    {doc.file && (
                                                        <button type="button" onClick={() => handleAckDocChange(idx, 'file', null)} style={{ marginTop: 4, fontSize: 11, color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer' }}>✕ Remove file</button>
                                                    )}
                                                </div>
                                                {/* Remove Row */}
                                                {ackFields.documents.length > 1 && (
                                                    <button type="button" onClick={() => removeAckDocField(idx)} style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: '50%', width: 28, height: 28, cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-end', marginBottom: 2 }}>×</button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </>
                        )}

                        {/* OUT Courier Fields */}
                        {newItem.type === 'OUT' && newItem.category === 'Courier' && (
                            <>
                                <input className="input-field" placeholder="To Whom (Organization/Place)" value={outCourierFields.outToWhom} onChange={e => handleCourierFieldChange('outToWhom', e.target.value)} required />
                                <input className="input-field" placeholder="Receiver Name" value={outCourierFields.outName} onChange={e => handleCourierFieldChange('outName', e.target.value)} required />
                                <input className="input-field" placeholder="Contain (Content)" value={outCourierFields.outContent} onChange={e => handleCourierFieldChange('outContent', e.target.value)} required />
                                <input className="input-field" placeholder="Courier Agency Name" value={outCourierFields.outAgency} onChange={e => handleCourierFieldChange('outAgency', e.target.value)} required />
                                <input className="input-field" placeholder="Courier Number" value={outCourierFields.outNumber} onChange={e => handleCourierFieldChange('outNumber', e.target.value)} required />
                                <select className="input-field" value={outCourierFields.outSendBy} onChange={e => handleCourierFieldChange('outSendBy', e.target.value)} required>
                                    <option value="">Select Send By (Staff)</option>
                                    {staffList.map(s => (
                                        <option key={s.id} value={s.name}>{s.name}</option>
                                    ))}
                                </select>
                            </>
                        )}

                        {/* Conditional Fields for IN Courier */}
                        {newItem.type === 'IN' && newItem.category === 'Courier' && (
                            <>
                                <input className="input-field" placeholder="Content (e.g., Documents, Parcel)" value={newItem.description} onChange={e => setNewItem({ ...newItem, description: e.target.value })} />
                                <select className="input-field" value={newItem.remarks} onChange={e => setNewItem({ ...newItem, remarks: e.target.value })}>
                                    <option value="">Select Received By (Staff)</option>
                                    {staffList.map(s => (
                                        <option key={s.id} value={s.name}>{s.name}</option>
                                    ))}
                                </select>
                            </>
                        )}

                        {/* Standard Description (Hide for both Courier types and Acknowledgement) */}
                        {!(newItem.type === 'IN' && newItem.category === 'Courier') && 
                         !(newItem.type === 'OUT' && newItem.category === 'Courier') && 
                         !(newItem.category === 'ACKNOWLEDGEMENT') && (
                            <input className="input-field" style={{ gridColumn: 'span 2' }} placeholder="Description / Purpose" value={newItem.description} onChange={e => setNewItem({ ...newItem, description: e.target.value })} />
                        )}

                        <button type="submit" className="btn-primary" style={{ gridColumn: 'span 2' }}>Save Entry</button>
                    </form>
                </div>
            )}

            <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '20px' }}>
                <div style={{ flex: 1 }}>
                    <h3 style={{ borderBottom: '2px solid black', paddingBottom: '10px' }}>IN Register</h3>
                    <div className="glass-panel" style={{ marginTop: '10px', overflowX: 'auto', padding: 0 }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                            <thead style={{ background: '#f8fafc' }}>
                                <tr style={{ borderBottom: '2px solid #e2e8f0', color: '#475569' }}>
                                    <th style={{ padding: '12px 15px', fontWeight: 600 }}>Name / Details</th>
                                    <th style={{ padding: '12px 15px', fontWeight: 600, width: '100px' }}>Type</th>
                                    <th style={{ padding: '12px 15px', fontWeight: 600, width: '180px' }}>Date & Time</th>
                                </tr>
                            </thead>
                            <tbody>
                                {inEntries.map(e => {
                                    let docFiles = [];
                                    try { docFiles = JSON.parse(e.documentFiles || '[]'); } catch(_) {}
                                    return (
                                        <tr key={e.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background-color 0.2s' }}>
                                            <td style={{ padding: '12px 15px', verticalAlign: 'top' }}>
                                                <strong 
                                                    onClick={() => setViewEntry(e)} 
                                                    style={{ cursor: 'pointer', color: 'var(--primary)', fontSize: '14px', textDecoration: 'underline' }}
                                                    title="View Details"
                                                >
                                                    {e.name}
                                                </strong>
                                            </td>
                                            <td style={{ padding: '12px 15px', verticalAlign: 'top' }}>
                                                <span style={{ background: '#dbeafe', color: '#1e40af', fontSize: 11, fontWeight: 700, padding: '4px 8px', borderRadius: 6, display: 'inline-block', whiteSpace: 'nowrap' }}>{e.category}</span>
                                            </td>
                                            <td style={{ padding: '12px 15px', color: '#64748b', verticalAlign: 'top', fontSize: '12px' }}>
                                                {new Date(e.time).toLocaleString()}
                                            </td>
                                        </tr>
                                    );
                                })}
                                {inEntries.length === 0 && <tr><td colSpan="3" style={{ padding: '30px', textAlign: 'center', color: '#94a3b8' }}>No IN entries found.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div style={{ flex: 1 }}>
                    <h3 style={{ borderBottom: '2px solid black', paddingBottom: '10px' }}>OUT Register</h3>
                    <div className="glass-panel" style={{ marginTop: '10px', overflowX: 'auto', padding: 0 }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                            <thead style={{ background: '#f8fafc' }}>
                                <tr style={{ borderBottom: '2px solid #e2e8f0', color: '#475569' }}>
                                    <th style={{ padding: '12px 15px', fontWeight: 600 }}>Name / Details</th>
                                    <th style={{ padding: '12px 15px', fontWeight: 600, width: '100px' }}>Type</th>
                                    <th style={{ padding: '12px 15px', fontWeight: 600, width: '180px' }}>Date & Time</th>
                                </tr>
                            </thead>
                            <tbody>
                                {outEntries.map(e => (
                                    <tr key={e.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                            <td style={{ padding: '12px 15px', verticalAlign: 'top' }}>
                                                <strong 
                                                    onClick={() => setViewEntry(e)} 
                                                    style={{ cursor: 'pointer', color: 'var(--primary)', fontSize: '14px', textDecoration: 'underline' }}
                                                    title="View Details"
                                                >
                                                    {e.name}
                                                </strong>
                                            </td>
                                        <td style={{ padding: '12px 15px', verticalAlign: 'top' }}>
                                            <span style={{ background: '#fef3c7', color: '#b45309', fontSize: 11, fontWeight: 700, padding: '4px 8px', borderRadius: 6, display: 'inline-block', whiteSpace: 'nowrap' }}>{e.category}</span>
                                        </td>
                                        <td style={{ padding: '12px 15px', color: '#64748b', verticalAlign: 'top', fontSize: '12px' }}>
                                            {new Date(e.time).toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                                {outEntries.length === 0 && <tr><td colSpan="3" style={{ padding: '30px', textAlign: 'center', color: '#94a3b8' }}>No OUT entries found.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* View Entry Modal for Acknowledgement */}
            {viewEntry && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
                    <div style={{ background: 'white', padding: '40px', borderRadius: '8px', width: '100%', maxWidth: '800px', maxHeight: '90vh', overflowY: 'auto', position: 'relative', fontFamily: 'Arial, sans-serif' }}>
                        <button onClick={() => setViewEntry(null)} style={{ position: 'absolute', right: '20px', top: '20px', background: 'none', border: 'none', fontSize: '28px', cursor: 'pointer', color: '#666' }}>&times;</button>
                        
                        {viewEntry.category === 'ACKNOWLEDGEMENT' ? (
                            <div style={{ padding: '0px' }}>
                                <div style={{ marginBottom: '30px', paddingBottom: '25px', borderBottom: '2px solid #f1f5f9' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                        <h2 style={{ fontSize: '22px', fontWeight: 'bold', color: '#1e293b', margin: 0 }}>
                                            Acknowledgement Files
                                        </h2>
                                        <span style={{ background: '#dbeafe', color: '#1e40af', padding: '6px 14px', borderRadius: '20px', fontSize: '13px', fontWeight: 700 }}>{viewEntry.category}</span>
                                    </div>
                                    
                                    <div className="grid-container" style={{ display: 'grid', gap: '15px' }}>
                                        {(() => {
                                            let meta = { documents: [] };
                                            let docFiles = [];
                                            try { meta = JSON.parse(viewEntry.remarks); } catch (_) {}
                                            try { docFiles = JSON.parse(viewEntry.documentFiles || '[]'); } catch(_) {}
                                            
                                            if (!meta.documents || meta.documents.length === 0) {
                                                return <div style={{ color: '#94a3b8', fontSize: '14px', gridColumn: '1 / -1', padding: '20px', background: '#f8fafc', borderRadius: '8px', textAlign: 'center' }}>No documents uploaded.</div>;
                                            }
                                            
                                            return meta.documents.map((docName, idx) => (
                                                <div key={idx} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '15px', display: 'flex', flexDirection: 'column', gap: '12px', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                                                        <div style={{ background: '#f1f5f9', padding: '8px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                            <span style={{ fontSize: '18px' }}>📄</span>
                                                        </div>
                                                        <span style={{ fontSize: '13px', fontWeight: '600', color: '#334155', flex: 1, textOverflow: 'ellipsis', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }} title={docName}>{docName}</span>
                                                    </div>
                                                    {docFiles[idx] ? (
                                                        <a href={`/api${docFiles[idx]}`} target="_blank" rel="noopener noreferrer" style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#2563eb', fontSize: '12px', fontWeight: '600', textDecoration: 'none', padding: '8px 0', borderRadius: '6px', textAlign: 'center', transition: 'all 0.2s', marginTop: 'auto' }}>
                                                            👁 View File
                                                        </a>
                                                    ) : (
                                                        <div style={{ color: '#94a3b8', fontSize: '12px', textAlign: 'center', padding: '8px 0', background: '#f8fafc', borderRadius: '6px', marginTop: 'auto' }}>File Missing</div>
                                                    )}
                                                </div>
                                            ));
                                        })()}
                                    </div>
                                </div>

                                <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', padding: '2px', borderRadius: '8px' }}>
                                    <div style={{ background: 'white', padding: '12px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderRadius: '8px 8px 0 0' }}>
                                        <h3 style={{ fontSize: '14px', fontWeight: '700', color: '#64748b', margin: 0, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Printable Form View</h3>
                                    </div>
                                    <div id="ack-print-content" style={{ padding: '30px', background: 'white', borderRadius: '0 0 8px 8px' }}>
                                <h2 style={{ textAlign: 'center', textDecoration: 'underline', marginBottom: '40px', fontSize: '24px', letterSpacing: '1px' }}>ACKNOWLEDGEMENT</h2>
                                
                                {(() => {
                                    let meta = { fatherName: '', documents: [] };
                                    try { meta = JSON.parse(viewEntry.remarks); } catch (_) {}
                                    return (
                                        <>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '30px', fontWeight: 'bold', position: 'relative' }}>
                                                <div style={{ fontSize: '16px' }}>No: {viewEntry.id}</div>
                                                {meta.otp ? (
                                                    <div style={{ position: 'absolute', top: '-15px', left: '50%', transform: 'translateX(-50%) rotate(-5deg)', border: '3px solid #16a34a', color: '#16a34a', padding: '6px 16px', borderRadius: '6px', textTransform: 'uppercase', letterSpacing: '2px', fontSize: '18px', fontWeight: '900', opacity: 0.85 }}>✔ Verified</div>
                                                ) : (
                                                    <div style={{ position: 'absolute', top: '-15px', left: '50%', transform: 'translateX(-50%) rotate(-5deg)', border: '3px solid #dc2626', color: '#dc2626', padding: '6px 16px', borderRadius: '6px', textTransform: 'uppercase', letterSpacing: '2px', fontSize: '18px', fontWeight: '900', opacity: 0.85 }}>❌ Not Verified</div>
                                                )}
                                                <div style={{ fontSize: '16px' }}>Date: {new Date(viewEntry.time).toLocaleDateString()}</div>
                                            </div>

                                             <div style={{ marginBottom: '40px', fontSize: '15px', lineHeight: '1.6' }}>
                                                Received the following documents from Sri/Smt <strong>${viewEntry.name}</strong> 
                                                {meta.gender === 'Female' ? ' D/o ' : ' S/o '} 
                                                <strong>{meta.fatherName || '...................................'}</strong> 
                                                on <strong>{new Date(viewEntry.time).toLocaleDateString()}</strong> 
                                                in relation with admission to 
                                                <strong>{viewEntry.description || '...................................'}</strong>.
                                            </div>

                                            <h3 style={{ textAlign: 'center', textDecoration: 'underline', marginBottom: '30px', fontSize: '20px' }}>Documents</h3>

                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', marginBottom: '20px', fontSize: '15px' }}>
                                                <div style={{ width: '45%' }}>Send by Students</div>
                                                <div style={{ width: '45%', textAlign: 'right' }}>Verified and received by Edubridges</div>
                                            </div>

                                            <div style={{ marginBottom: '40px' }}>
                                                {Array.from({ length: Math.max((meta.documents || []).length, 12) }).map((_, i) => (
                                                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '15px' }}>
                                                        <div style={{ width: '45%' }}>{i + 1}. {meta.documents?.[i] || '..........................................................'}</div>
                                                        <div style={{ width: '45%', textAlign: 'right', letterSpacing: '3px' }}>..........................................</div>
                                                    </div>
                                                ))}
                                            </div>

                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', marginBottom: '15px', fontSize: '15px' }}>
                                                <div>Student Name: <span style={{ fontWeight: 'normal' }}>{viewEntry.name}{meta.fatherName ? ` ${meta.gender === 'Female' ? 'D/o' : 'S/o'} ${meta.fatherName}` : ''}</span></div>
                                                <div>
                                                    Received by: 
                                                    {meta.otp && <span style={{ fontWeight: 'normal', color: '#16a34a', fontStyle: 'italic', marginLeft: '6px' }}>(OTP Verified: {meta.otp})</span>}
                                                </div>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', marginBottom: '60px', fontSize: '15px' }}>
                                                <div style={{ marginTop: '10px' }}>Signature:</div>
                                                <div style={{ marginTop: '10px' }}>Signature:</div>
                                            </div>

                                            <div style={{ textAlign: 'center', fontSize: '12px', color: '#333' }}>
                                                <div style={{ marginBottom: '4px' }}>Edubridges consultants is a division of VYISE Innovation Pvt Ltd - Kochin.</div>
                                                <div style={{ marginBottom: '15px' }}>www.edubridges.com, info@edubridges.com</div>
                                                <div style={{ fontSize: '9px', lineHeight: '1.5', textAlign: 'center', margin: '0 20px', color: '#555' }}>
                                                    TERMS AND CONDITIONS: We Admar's EdGuide educational Consultant, aims to assist students in the admission process to colleges and universities since they can't directly take admission from college. We provide guidance and support throughout the process. We shall not be held liable for any consequence or risk associated with the admission process or the submission of certificates. Students are submitting their original certificate with us at their own risk. Our services are designed to assist students in navigating the admission process, but the final responsibility for their academic and personal decision lies with the students themselves. Am here by declare that I submitted my all-above documents behalf of me to submit it in the college where I took the admission. After the submission of the certificate, I am aware that I can collect my certificate back from college only.
                                                </div>
                                            </div>
                                        </>
                                    );
                                })()}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div style={{ padding: '20px' }}>
                                <h2 style={{ marginBottom: '20px', borderBottom: '2px solid #eee', paddingBottom: '10px', color: '#1e293b' }}>
                                    {viewEntry.type} Entry Details
                                </h2>
                                <div style={{ display: 'grid', gap: '15px', fontSize: '16px' }}>
                                    <div><strong style={{ color: '#64748b' }}>Person/Entity Name:</strong> <span style={{ fontWeight: 600, color: '#0f172a' }}>{viewEntry.name}</span></div>
                                    <div><strong style={{ color: '#64748b' }}>Category:</strong> <span style={{ background: viewEntry.type === 'IN' ? '#dbeafe' : '#fef3c7', color: viewEntry.type === 'IN' ? '#1e40af' : '#b45309', padding: '4px 10px', borderRadius: '4px', fontSize: '14px', fontWeight: 600 }}>{viewEntry.category}</span></div>
                                    <div><strong style={{ color: '#64748b' }}>Description / Purpose:</strong> <span style={{ color: '#334155' }}>{viewEntry.description || 'N/A'}</span></div>
                                    <div><strong style={{ color: '#64748b' }}>Date Recorded:</strong> <span style={{ color: '#334155' }}>{new Date(viewEntry.time).toLocaleString()}</span></div>
                                    <div><strong style={{ color: '#64748b' }}>Direction:</strong> <span style={{ fontWeight: 600, color: viewEntry.type === 'IN' ? '#10b981' : '#f59e0b' }}>{viewEntry.type}</span></div>
                                </div>
                            </div>
                        )}

                        <div style={{ textAlign: 'center', marginTop: '20px', borderTop: '1px solid #eee', paddingTop: '20px', display: 'flex', gap: '15px', justifyContent: 'center' }}>
                            <button onClick={() => setViewEntry(null)} className="btn-secondary" style={{ background: '#e5e7eb', color: '#374151', border: 'none', padding: '10px 20px', fontWeight: 'bold', borderRadius: '4px', cursor: 'pointer' }}>Close</button>
                            {viewEntry.category === 'ACKNOWLEDGEMENT' && (
                                <button onClick={async () => await generateAcknowledgementPDF(viewEntry)} className="btn-primary" style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '10px 20px', fontWeight: 'bold', borderRadius: '4px', cursor: 'pointer' }}>📥 Download as PDF</button>
                            )}
                        </div>
                    </div>
                </div>
            )}
                </>
            )}
        </Layout>
    );
};

export default InOutRegister;
