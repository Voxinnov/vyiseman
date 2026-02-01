import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { LeadService, UserService, FollowUpService } from '../services/api';
import { X, User, Phone, MapPin, Award, BookOpen, Clock, AlertCircle } from 'lucide-react';

const Leads = () => {
    const [leads, setLeads] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [showDetails, setShowDetails] = useState(false);
    const [selectedLead, setSelectedLead] = useState(null);
    const [staffList, setStaffList] = useState([]);
    const [showFollowUp, setShowFollowUp] = useState(false);
    const [followUpHistory, setFollowUpHistory] = useState([]);
    const [newFollowUp, setNewFollowUp] = useState({ title: '', remarks: '', nextFollowUpDate: '' });

    // Initial form state
    const initialFormState = {
        name: '',
        phone: '',
        alternativePhone: '',
        address: '',
        pincode: '',
        fathersName: '',
        mothersName: '',
        economicallyBackward: 'No',
        dob: '',
        religion: '',
        caste: '',
        maritalStatus: 'Unmarried',
        bloodGroup: '',
        aadharNumber: '',
        aadharLinkedPhone: '',
        preferredCourse: '',
        followUpStatus: 'Pending',
        qualifications: [
            { level: 'SSLC / 10th', year: '', board: '', mode: 'Regular' },
            { level: 'PUC / 12th', year: '', board: '', mode: 'Regular' },
            { level: 'Degree', year: '', board: '', mode: 'Regular' }
        ],
        lastQualificationBoard: '',
        status: 'New',
        source: 'Form',
        assignedTo: ''
    };

    const [newLead, setNewLead] = useState(initialFormState);
    const [isEditing, setIsEditing] = useState(false);
    const [editId, setEditId] = useState(null);

    useEffect(() => {
        loadLeads();
        loadStaff();
    }, []);

    const loadStaff = async () => {
        try {
            const res = await UserService.getAll();
            setStaffList(res.data);
        } catch (e) { console.error("Err load staff", e); }
    };

    const loadLeads = async () => {
        try {
            const response = await LeadService.getAll();
            const parsedLeads = response.data.map(lead => {
                let parsedQuals = [];
                try {
                    parsedQuals = lead.qualificationsList ? JSON.parse(lead.qualificationsList) : [];
                } catch (error) {
                    console.error("Error parsing qualifications for lead " + lead.id, error);
                    parsedQuals = [];
                }
                return {
                    ...lead,
                    qualifications: parsedQuals
                };
            });
            setLeads(parsedLeads);
        } catch (error) {
            console.error("Error loading leads", error);
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            // Prepare payload: strict sanitization
            const payload = {
                ...newLead,
                qualificationsList: JSON.stringify(newLead.qualifications),
                // Fix for DATEONLY: Send null if empty string
                dob: newLead.dob === '' ? null : newLead.dob,
                // Ensure optional fields are null if empty to keep DB clean
                alternativePhone: newLead.alternativePhone || null,
                pincode: newLead.pincode || null,
                caste: newLead.caste || null,
                bloodGroup: newLead.bloodGroup || null,
                aadharNumber: newLead.aadharNumber || null,
                aadharLinkedPhone: newLead.aadharLinkedPhone || null
            };

            // Remove non-model fields to be safe (though Sequelize usually ignores them)
            delete payload.qualifications;

            console.log("Saving Payload:", payload); // Debug log

            if (isEditing) {
                await LeadService.update(editId, payload);
            } else {
                await LeadService.create(payload);
            }
            resetForm();
            loadLeads();
            alert("Application saved successfully!");
        } catch (error) {
            console.error("Error saving lead", error);
            const errMsg = error.response?.data?.message || error.message || "Unknown error";
            alert(`Error saving application: ${errMsg}`);
        }
    };

    const handleEdit = (lead) => {
        let qualList = [];
        try {
            qualList = typeof lead.qualifications === 'string' ? JSON.parse(lead.qualifications) : (lead.qualifications || initialFormState.qualifications);
        } catch (e) { qualList = initialFormState.qualifications; }
        if (qualList.length === 0) qualList = initialFormState.qualifications;

        setNewLead({ ...initialFormState, ...lead, qualifications: qualList });
        setEditId(lead.id);
        setIsEditing(true);
        setShowDetails(false); // Close details view if open
        setShowForm(true);
    };

    const handleViewDetails = (lead) => {
        if (showForm) return; // Don't open if editing
        setSelectedLead(lead);
        setShowDetails(true);
    };

    const handleDelete = async (id, e) => {
        e.stopPropagation();
        if (window.confirm("Are you sure?")) {
            try {
                await LeadService.delete(id);
                loadLeads();
                if (showDetails && selectedLead.id === id) setShowDetails(false);
            } catch (error) {
                console.error("Error deleting lead", error);
            }
        }
    };

    const handleStatusUpdate = async (newStatus) => {
        try {
            await LeadService.update(selectedLead.id, { followUpStatus: newStatus });
            setSelectedLead(prev => ({ ...prev, followUpStatus: newStatus }));
            setLeads(prevLeads => prevLeads.map(l => l.id === selectedLead.id ? { ...l, followUpStatus: newStatus } : l));
        } catch (error) {
            console.error("Error updating status", error);
            alert("Failed to update status");
        }
    };

    const resetForm = () => {
        setShowForm(false);
        setIsEditing(false);
        setEditId(null);
        setNewLead(initialFormState);
    };

    const handleChange = (e) => {
        setNewLead({ ...newLead, [e.target.name]: e.target.value });
    };

    const handleQualChange = (index, field, value) => {
        const updatedQuals = [...newLead.qualifications];
        updatedQuals[index][field] = value;
        setNewLead({ ...newLead, qualifications: updatedQuals });
    };

    const addQualification = () => {
        setNewLead({
            ...newLead,
            qualifications: [...newLead.qualifications, { level: '', year: '', board: '', mode: 'Regular' }]
        });
    };

    const removeQualification = (index) => {
        const updatedQuals = newLead.qualifications.filter((_, i) => i !== index);
        setNewLead({ ...newLead, qualifications: updatedQuals });
    };

    const toggleFollowUp = async () => {
        if (!showFollowUp) {
            try {
                const res = await FollowUpService.getByLead(selectedLead.id);
                setFollowUpHistory(res.data);
            } catch (e) { console.error(e); }
        }
        setShowFollowUp(!showFollowUp);
    };

    const submitFollowUp = async (e) => {
        e.preventDefault();
        try {
            await FollowUpService.create({ ...newFollowUp, leadId: selectedLead.id });
            const res = await FollowUpService.getByLead(selectedLead.id);
            setFollowUpHistory(res.data);
            setNewFollowUp({ title: '', remarks: '', nextFollowUpDate: '' });
        } catch (e) { alert("Failed to add follow up"); }
    };

    return (
        <Layout>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1>Lead Management / Applications</h1>
                <button className="btn-primary" onClick={() => { if (!showForm) resetForm(); setShowForm(!showForm); }}>
                    {showForm ? 'Cancel' : '+ Add New Application'}
                </button>
            </div>

            {/* DETAILS MODAL OVERLAY */}
            {showDetails && selectedLead && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', justifyContent: 'center', alignItems: 'center'
                }} onClick={() => setShowDetails(false)}>
                    <div style={{
                        background: 'white', width: '900px', maxWidth: '95%', borderRadius: '12px',
                        padding: '30px', maxHeight: '90vh', overflowY: 'auto', position: 'relative'
                    }} onClick={e => e.stopPropagation()}>

                        <button onClick={() => setShowDetails(false)} style={{
                            position: 'absolute', top: 20, right: 20, background: 'none', border: 'none', cursor: 'pointer'
                        }}><X size={24} /></button>

                        <button onClick={toggleFollowUp} style={{
                            position: 'absolute', top: 60, right: 20, background: 'none', border: 'none', cursor: 'pointer',
                            color: showFollowUp ? 'var(--primary)' : '#666'
                        }} title="Follow Up History">
                            <Clock size={24} />
                        </button>

                        {/* Follow Up Side Panel */}
                        {showFollowUp && (
                            <div style={{
                                position: 'absolute', top: 0, right: 0, bottom: 0, width: 350, background: 'white',
                                boxShadow: '-5px 0 15px rgba(0,0,0,0.05)', zIndex: 20, padding: 20, borderLeft: '1px solid #eee',
                                display: 'flex', flexDirection: 'column'
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                                    <h3 style={{ margin: 0, fontSize: 16 }}>Follow Up History</h3>
                                    <button onClick={() => setShowFollowUp(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
                                </div>

                                <div style={{ flex: 1, overflowY: 'auto', marginBottom: 20, paddingRight: 5 }}>
                                    {followUpHistory.map(item => (
                                        <div key={item.id} style={{ marginBottom: 15, padding: 10, background: '#f8fafc', borderRadius: 6, fontSize: 13 }}>
                                            <div style={{ fontWeight: 600, color: '#333' }}>{item.title}</div>
                                            <div style={{ color: '#666', margin: '4px 0' }}>{item.remarks}</div>
                                            <div style={{ fontSize: 11, color: '#94a3b8', display: 'flex', justifyContent: 'space-between', marginTop: 5 }}>
                                                <span>By: {item.submittedBy?.name || 'Unknown'}</span>
                                                <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                                            </div>
                                            {item.nextFollowUpDate && (
                                                <div style={{ fontSize: 11, color: 'var(--primary)', marginTop: 2, fontWeight: 500 }}>
                                                    Next: {new Date(item.nextFollowUpDate).toLocaleDateString()}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                    {followUpHistory.length === 0 && <div style={{ textAlign: 'center', color: '#999', fontSize: 13 }}>No history yet.</div>}
                                </div>

                                <div style={{ borderTop: '1px solid #eee', paddingTop: 15 }}>
                                    <h4 style={{ fontSize: 13, marginBottom: 10 }}>Add Follow Up</h4>
                                    <form onSubmit={submitFollowUp}>
                                        <input className="input-field" placeholder="Title" value={newFollowUp.title} onChange={e => setNewFollowUp({ ...newFollowUp, title: e.target.value })} required style={{ marginBottom: 10 }} />
                                        <textarea className="input-field" placeholder="Remarks" value={newFollowUp.remarks} onChange={e => setNewFollowUp({ ...newFollowUp, remarks: e.target.value })} style={{ marginBottom: 10, minHeight: 60 }} />
                                        <label style={{ fontSize: 11, display: 'block', marginBottom: 2 }}>Next Follow Up</label>
                                        <input type="date" className="input-field" value={newFollowUp.nextFollowUpDate} onChange={e => setNewFollowUp({ ...newFollowUp, nextFollowUpDate: e.target.value })} style={{ marginBottom: 10 }} />
                                        <button type="submit" className="btn-primary" style={{ width: '100%' }}>Add Follow Up</button>
                                    </form>
                                </div>
                            </div>
                        )}

                        {/* Modal Header */}
                        <div style={{ borderBottom: '1px solid #eee', paddingBottom: 20, marginBottom: 20 }}>
                            <div style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 600, textTransform: 'uppercase' }}>Application Details</div>
                            <h2 style={{ margin: '5px 0', fontSize: 24 }}>{selectedLead.name}</h2>
                            <div style={{ display: 'flex', gap: 15, fontSize: 14, color: '#666' }}>
                                <span>ID: APP-{selectedLead.id}</span>
                                <span>•</span>
                                <span style={{ color: '#333', fontWeight: 500 }}>Created: {selectedLead.createdAt ? new Date(selectedLead.createdAt).toLocaleString() : 'N/A'}</span>
                                <span>•</span>
                                <span style={{ color: 'var(--primary)', fontWeight: 600 }}>{selectedLead.status}</span>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 30 }}>
                            {/* Left Column: Main Info */}
                            <div>
                                <div style={{ marginBottom: 20 }}>
                                    <div style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 5 }}>Course Preference</div>
                                    <div style={{ fontSize: 18, fontWeight: 600, color: '#0f172a' }}>{selectedLead.preferredCourse || 'Not Selected'}</div>
                                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 3, display: 'flex', alignItems: 'center', gap: 5 }}>
                                        Source: {selectedLead.source || 'Direct'} • Assigned: <span style={{ fontWeight: 600, color: '#333' }}>{selectedLead.assignee?.name || 'Unassigned'}</span> • Follow Up:
                                        <select
                                            value={selectedLead.followUpStatus || 'Pending'}
                                            onChange={(e) => handleStatusUpdate(e.target.value)}
                                            style={{
                                                padding: '2px 6px',
                                                borderRadius: 4,
                                                border: '1px solid #ddd',
                                                fontSize: 12,
                                                fontWeight: 600,
                                                color: 'var(--primary)',
                                                cursor: 'pointer',
                                                background: 'white'
                                            }}
                                        >
                                            <option value="Pending">Pending</option>
                                            <option value="Hold">Hold</option>
                                            <option value="In-Progress">In-Progress</option>
                                            <option value="Cancelled">Cancelled</option>
                                            <option value="Completed">Completed</option>
                                        </select>
                                    </div>
                                </div>

                                <h3 style={{ fontSize: 16, borderBottom: '2px solid #f3f4f6', paddingBottom: 8 }}>Academic Qualifications</h3>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
                                    {selectedLead.qualifications && selectedLead.qualifications.length > 0 ? (
                                        selectedLead.qualifications.map((q, i) => (
                                            <div key={i} style={{ background: '#f9fafb', padding: 15, borderRadius: 8, border: '1px solid #e5e7eb' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                                                    <span style={{ fontWeight: 700, fontSize: 15 }}>{q.level}</span>
                                                    <span style={{ background: '#e5e7eb', padding: '2px 8px', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>{q.year || 'Year N/A'}</span>
                                                </div>
                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 13, color: '#555' }}>
                                                    <div>Board: <span style={{ color: '#000' }}>{q.board || '-'}</span></div>
                                                    <div>Mode: <span style={{ color: '#000' }}>{q.mode || '-'}</span></div>
                                                </div>
                                            </div>
                                        ))
                                    ) : <div style={{ color: '#999', fontStyle: 'italic' }}>No academic details added.</div>}
                                </div>

                                {selectedLead.lastQualificationBoard && (
                                    <div style={{ marginBottom: 20 }}>
                                        <div style={{ fontSize: 13, color: '#999' }}>Last Institute/Board</div>
                                        <div style={{ fontWeight: 500 }}>{selectedLead.lastQualificationBoard}</div>
                                    </div>
                                )}
                            </div>

                            {/* Right Column: Sidebar Info */}
                            <div style={{ background: '#f8fafc', padding: 20, borderRadius: 12, height: 'fit-content' }}>
                                <h4 style={{ marginTop: 0, marginBottom: 15, color: '#334155' }}>Personal & Contact</h4>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
                                    {/* Contact */}
                                    <div style={{ display: 'flex', gap: 10 }}>
                                        <Phone size={18} color="var(--primary)" style={{ marginTop: 2 }} />
                                        <div>
                                            <div style={{ fontWeight: 600, color: '#1e293b' }}>{selectedLead.phone}</div>
                                            {selectedLead.alternativePhone && <div style={{ fontSize: 13, color: '#64748b' }}>Alt: {selectedLead.alternativePhone}</div>}
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', gap: 10 }}>
                                        <MapPin size={18} color="var(--primary)" style={{ marginTop: 2 }} />
                                        <div>
                                            <div style={{ fontSize: 14, color: '#334155' }}>{selectedLead.address || 'No Address'}</div>
                                            {selectedLead.pincode && <div style={{ fontSize: 13, color: '#64748b' }}>Pin: {selectedLead.pincode}</div>}
                                        </div>
                                    </div>

                                    <div style={{ borderTop: '1px solid #e2e8f0' }}></div>

                                    {/* Family */}
                                    <div>
                                        <div style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 5 }}>FAMILY</div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 5 }}>
                                            {selectedLead.fathersName && <div style={{ fontSize: 14 }}><span style={{ color: '#64748b' }}>Father:</span> {selectedLead.fathersName}</div>}
                                            {selectedLead.mothersName && <div style={{ fontSize: 14 }}><span style={{ color: '#64748b' }}>Mother:</span> {selectedLead.mothersName}</div>}
                                        </div>
                                    </div>

                                    <div style={{ borderTop: '1px solid #e2e8f0' }}></div>

                                    {/* Personal Stats */}
                                    <div>
                                        <div style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 8 }}>DEMOGRAPHICS</div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 13 }}>
                                            <div><span style={{ color: '#64748b' }}>DOB:</span><br />{selectedLead.dob || '-'}</div>
                                            <div><span style={{ color: '#64748b' }}>Marital:</span><br />{selectedLead.maritalStatus || '-'}</div>
                                            <div><span style={{ color: '#64748b' }}>Religion:</span><br />{selectedLead.religion || '-'}</div>
                                            <div><span style={{ color: '#64748b' }}>Caste:</span><br />{selectedLead.caste || '-'}</div>
                                            <div><span style={{ color: '#64748b' }}>Blood:</span><br />{selectedLead.bloodGroup || '-'}</div>
                                            <div><span style={{ color: '#64748b' }}>Econ. Backward:</span><br />{selectedLead.economicallyBackward || 'No'}</div>
                                        </div>
                                    </div>

                                    <div style={{ borderTop: '1px solid #e2e8f0' }}></div>

                                    {/* ID Proofs */}
                                    <div style={{ background: '#fff', padding: 10, borderRadius: 6, border: '1px solid #e2e8f0' }}>
                                        <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 5 }}>Identity Proofs</div>
                                        <div style={{ marginBottom: 5 }}>
                                            <div style={{ fontSize: 11, color: '#94a3b8' }}>Aadhar Number</div>
                                            <div style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 600 }}>{selectedLead.aadharNumber || '-'}</div>
                                        </div>
                                        <div>
                                            <div style={{ fontSize: 11, color: '#94a3b8' }}>Linked Phone</div>
                                            <div style={{ fontFamily: 'monospace', fontSize: 13 }}>{selectedLead.aadharLinkedPhone || '-'}</div>
                                        </div>
                                    </div>

                                </div>
                            </div>
                        </div>

                        <div style={{ marginTop: 30, paddingTop: 20, borderTop: '1px solid #eee', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                            <button onClick={() => setShowDetails(false)} style={{ padding: '8px 20px', background: '#f3f4f6', border: 'none', borderRadius: 6, cursor: 'pointer' }}>Close</button>
                            <button onClick={() => { handleEdit(selectedLead); }} className="btn-primary">Edit Application</button>
                        </div>
                    </div>
                </div>
            )}

            {/* FORM */}
            {showForm && (
                <div className="glass-panel" style={{ padding: '24px', marginBottom: '40px' }}>
                    <h3 style={{ borderBottom: '1px solid #ddd', paddingBottom: 10 }}>{isEditing ? 'Edit Application' : 'New Admar\'s EdGuide Application'}</h3>
                    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

                        {/* 1. Course Details */}
                        <div>
                            <h4 style={{ color: 'var(--primary)', marginBottom: 10 }}>Course Details</h4>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '15px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4, fontWeight: 500 }}>Preferred Course *</label>
                                    <select className="input-field" name="preferredCourse" value={newLead.preferredCourse} onChange={handleChange} required>
                                        <option value="">Select Course</option>
                                        <option value="Nursing">Nursing</option>
                                        <option value="LLM">LLM</option>
                                        <option value="LLB">LLB</option>
                                        <option value="Engineering">Engineering</option>
                                        <option value="Pharm D">Pharm D</option>
                                        <option value="B.Pharm">B.Pharm</option>
                                        <option value="Management">Management</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4, fontWeight: 500 }}>Lead From (Source)</label>
                                    <select className="input-field" name="source" value={newLead.source} onChange={handleChange}>
                                        <option value="Form">Direct / Form</option>
                                        <option value="Facebook">Facebook</option>
                                        <option value="Instagram">Instagram</option>
                                        <option value="Referral">Referral</option>
                                        <option value="Walk-in">Walk-in</option>
                                        <option value="Website">Website</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4, fontWeight: 500 }}>Follow Up Status</label>
                                    <select className="input-field" name="followUpStatus" value={newLead.followUpStatus} onChange={handleChange}>
                                        <option value="Pending">Pending</option>
                                        <option value="Hold">Hold</option>
                                        <option value="In-Progress">In-Progress</option>
                                        <option value="Cancelled">Cancelled</option>
                                        <option value="Completed">Completed</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4, fontWeight: 500 }}>Assigned Staff</label>
                                    <select className="input-field" name="assignedTo" value={newLead.assignedTo || ''} onChange={handleChange}>
                                        <option value="">Unassigned</option>
                                        {staffList.map(u => (
                                            <option key={u.id} value={u.id}>{u.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* 2. Candidate Personal Details */}
                        <div>
                            <h4 style={{ color: 'var(--primary)', marginBottom: 10 }}>Personal Details</h4>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '15px' }}>
                                <input className="input-field" name="name" placeholder="Candidate Name *" value={newLead.name} onChange={handleChange} required />

                                <div style={{ display: 'flex', gap: 10 }}>
                                    <input className="input-field" name="phone" placeholder="Phone Number *" value={newLead.phone} onChange={handleChange} required style={{ flex: 1 }} />
                                    <input className="input-field" name="alternativePhone" placeholder="Alternative Number" value={newLead.alternativePhone} onChange={handleChange} style={{ flex: 1 }} />
                                </div>

                                <input className="input-field" name="fathersName" placeholder="Father's Name" value={newLead.fathersName} onChange={handleChange} />
                                <input className="input-field" name="mothersName" placeholder="Mother's Name" value={newLead.mothersName} onChange={handleChange} />
                                <input className="input-field" name="dob" type="date" placeholder="Date of Birth" value={newLead.dob} onChange={handleChange} />

                                <select className="input-field" name="economicallyBackward" value={newLead.economicallyBackward} onChange={handleChange}>
                                    <option value="No">Economically Backward: No</option>
                                    <option value="Yes">Economically Backward: Yes</option>
                                </select>

                                <select className="input-field" name="religion" value={newLead.religion} onChange={handleChange}>
                                    <option value="">Select Religion (Scholarship Eligibility)</option>
                                    <option value="Hindu">Hindu</option>
                                    <option value="Muslim">Muslim</option>
                                    <option value="Christian">Christian</option>
                                    <option value="Sikh">Sikh</option>
                                    <option value="Jain">Jain</option>
                                    <option value="Buddhist">Buddhist</option>
                                    <option value="Other">Other</option>
                                </select>
                                <input className="input-field" name="caste" placeholder="Caste (Scholarship Eligibility)" value={newLead.caste} onChange={handleChange} />

                                <select className="input-field" name="maritalStatus" value={newLead.maritalStatus} onChange={handleChange}>
                                    <option value="Unmarried">Unmarried</option>
                                    <option value="Married">Married</option>
                                    <option value="Divorced">Divorced</option>
                                    <option value="Widowed">Widowed</option>
                                </select>

                                <select className="input-field" name="bloodGroup" value={newLead.bloodGroup} onChange={handleChange}>
                                    <option value="">Blood Group (For Law Students)</option>
                                    <option value="A+">A+</option>
                                    <option value="A-">A-</option>
                                    <option value="B+">B+</option>
                                    <option value="B-">B-</option>
                                    <option value="O+">O+</option>
                                    <option value="O-">O-</option>
                                    <option value="AB+">AB+</option>
                                    <option value="AB-">AB-</option>
                                </select>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15, gridColumn: 'span 2' }}>
                                    <input className="input-field" name="aadharNumber" placeholder="Aadhar Number" value={newLead.aadharNumber} onChange={handleChange} />
                                    <input className="input-field" name="aadharLinkedPhone" placeholder="Aadhar Linked Phone Number *" value={newLead.aadharLinkedPhone} onChange={handleChange} required />
                                </div>

                                <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 10 }}>
                                    <textarea className="input-field" name="address" placeholder="Full Address" value={newLead.address} onChange={handleChange} rows="2" style={{ flex: 3 }}></textarea>
                                    <input className="input-field" name="pincode" placeholder="Pin Code" value={newLead.pincode} onChange={handleChange} style={{ flex: 1 }} />
                                </div>
                            </div>
                        </div>

                        {/* 3. Dynamic Academic Details */}
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                                <h4 style={{ color: 'var(--primary)', margin: 0 }}>Academic Qualifications</h4>
                                <button type="button" onClick={addQualification} style={{ background: '#10B981', color: 'white', border: 'none', padding: '6px 12px', borderRadius: 4, cursor: 'pointer', fontSize: 13 }}>+ Add Qualification</button>
                            </div>

                            {newLead.qualifications.map((qual, index) => (
                                <div key={index} style={{ background: '#f9fafb', padding: 15, borderRadius: 8, marginBottom: 10, position: 'relative' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                                        <span style={{ fontSize: 14, fontWeight: 600 }}>Qualification {index + 1}</span>
                                        {index > 2 && (
                                            <button type="button" onClick={() => removeQualification(index)} style={{ color: 'red', background: 'none', border: 'none', cursor: 'pointer', fontSize: 12 }}>Remove</button>
                                        )}
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                                        <input
                                            className="input-field"
                                            placeholder="Qualification Name (e.g. Diploma)"
                                            value={qual.level}
                                            onChange={(e) => handleQualChange(index, 'level', e.target.value)}
                                        />
                                        <input
                                            className="input-field"
                                            placeholder="From Which Year"
                                            value={qual.year}
                                            onChange={(e) => handleQualChange(index, 'year', e.target.value)}
                                        />
                                        <select
                                            className="input-field"
                                            value={qual.board}
                                            onChange={(e) => handleQualChange(index, 'board', e.target.value)}
                                        >
                                            <option value="">Select Board/University</option>
                                            <option value="University">University</option>
                                            <option value="Board">Board</option>
                                            <option value="Other">Other</option>
                                        </select>
                                        <select
                                            className="input-field"
                                            value={qual.mode}
                                            onChange={(e) => handleQualChange(index, 'mode', e.target.value)}
                                        >
                                            <option value="Regular">Regular</option>
                                            <option value="Distance">Distance</option>
                                            <option value="Online">Online</option>
                                        </select>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div>
                            <input className="input-field" name="lastQualificationBoard" placeholder="Last Qualification Board/University Name" value={newLead.lastQualificationBoard} onChange={handleChange} />
                        </div>

                        {/* Submit */}
                        <div style={{ borderTop: '1px solid #eee', paddingTop: 20, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                            <button type="button" onClick={resetForm} style={{ padding: '10px 20px', background: 'transparent', border: '1px solid #ccc', borderRadius: 4, cursor: 'pointer' }}>Cancel</button>
                            <button type="submit" className="btn-primary" style={{ padding: '10px 30px' }}>
                                {isEditing ? 'Update Application' : 'Submit Application'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="glass-panel" style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '900px' }}>
                    <thead style={{ background: 'rgba(0,0,0,0.05)', borderBottom: '1px solid var(--glass-border)' }}>
                        <tr>
                            <th style={{ padding: '15px' }}>Applicant</th>
                            <th style={{ padding: '15px' }}>Course</th>
                            <th style={{ padding: '15px' }}>Contact</th>
                            <th style={{ padding: '15px' }}>Follow Up Status</th>
                            <th style={{ padding: '15px' }}>Assigned To</th>
                            <th style={{ padding: '15px' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {leads.map(lead => (
                            <tr
                                key={lead.id}
                                style={{ borderBottom: '1px solid var(--glass-border)', cursor: 'pointer', transition: 'background 0.2s' }}
                                onClick={() => handleViewDetails(lead)}
                                className="hover:bg-gray-50 table-row-hover"
                            >
                                <td style={{ padding: '15px' }}>
                                    <div style={{ fontWeight: 600 }}>{lead.name}</div>
                                    <div style={{ fontSize: '0.8em', color: '#666' }}>ID: APP-{lead.id}</div>
                                </td>
                                <td style={{ padding: '15px' }}>
                                    <div style={{ fontWeight: 500, color: 'var(--primary)' }}>{lead.preferredCourse || '-'}</div>
                                    <div style={{ fontSize: '0.8em', color: '#666' }}>
                                        {lead.qualifications && lead.qualifications.length > 0 ? lead.qualifications[lead.qualifications.length - 1].level : '-'}
                                    </div>
                                </td>
                                <td style={{ padding: '15px' }}>
                                    <div>{lead.phone}</div>
                                    <div style={{ fontSize: '0.8em', color: '#666' }}>{lead.aadharNumber ? `UID: ${lead.aadharNumber}` : ''}</div>
                                </td>
                                <td style={{ padding: '15px' }}>
                                    <span style={{
                                        padding: '4px 8px',
                                        borderRadius: '12px',
                                        fontSize: '0.75rem',
                                        fontWeight: 600,
                                        textTransform: 'uppercase',
                                        background: (lead.followUpStatus === 'Completed') ? '#10b981' :
                                            (lead.followUpStatus === 'In-Progress') ? '#3b82f6' :
                                                (lead.followUpStatus === 'Cancelled') ? '#ef4444' :
                                                    (lead.followUpStatus === 'Hold') ? '#6b7280' : '#f59e0b', // Pending/Default
                                        color: '#fff'
                                    }}>
                                        {lead.followUpStatus || 'Pending'}
                                    </span>
                                </td>
                                <td style={{ padding: '15px' }}>
                                    {lead.assignee ? (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                            <div style={{ width: 24, height: 24, background: '#e2e8f0', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>
                                                {lead.assignee.name.charAt(0)}
                                            </div>
                                            <span style={{ fontSize: 13 }}>{lead.assignee.name}</span>
                                        </div>
                                    ) : <span style={{ color: '#999', fontSize: 12 }}>Unassigned</span>}
                                </td>
                                <td style={{ padding: '15px' }}>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleEdit(lead); }}
                                        style={{ background: 'white', border: '1px solid #ccc', color: '#333', cursor: 'pointer', borderRadius: '4px', padding: '4px 8px', marginRight: '5px', fontSize: 12 }}
                                    >
                                        Edit
                                    </button>
                                    <button
                                        onClick={(e) => handleDelete(lead.id, e)}
                                        style={{ background: '#ef4444', border: 'none', color: 'white', cursor: 'pointer', borderRadius: '4px', padding: '4px 8px', fontSize: 12 }}
                                    >
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <style>{`
                .table-row-hover:hover {
                    background-color: #f9fafb;
                }
            `}</style>
        </Layout>
    );
};

export default Leads;
