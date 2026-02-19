import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LeadService, UserService } from '../services/api';
import Layout from '../components/Layout';

const Leads = () => {
    const navigate = useNavigate();
    const [leads, setLeads] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [staffList, setStaffList] = useState([]);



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
        universityBoard: '',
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
        // setShowDetails(false); // Close details view if open (removed as it's undefined)
        setShowForm(true);
    };

    const handleViewDetails = (lead) => {
        if (showForm) return;
        navigate(`/applications/${lead.id}`);
    };

    const handleDelete = async (id, e) => {
        e.stopPropagation();
        if (window.confirm("Are you sure?")) {
            try {
                await LeadService.delete(id);
                loadLeads();
            } catch (error) {
                console.error("Error deleting lead", error);
            }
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



    return (
        <Layout>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1>Lead Management / Applications</h1>
                <button className="btn-primary" onClick={() => { if (!showForm) resetForm(); setShowForm(!showForm); }}>
                    {showForm ? 'Cancel' : '+ Add New Lead'}
                </button>
            </div>



            {/* FORM */}
            {showForm && (
                <div className="glass-panel" style={{ padding: '24px', marginBottom: '40px' }}>
                    <h3 style={{ borderBottom: '1px solid #ddd', paddingBottom: 10 }}>{isEditing ? 'Edit Application' : 'New EduBridges Lead Form'}</h3>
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
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4, fontWeight: 500 }}>University / Board</label>
                                    <input className="input-field" name="lastQualificationBoard" placeholder="University / Board Name" value={newLead.lastQualificationBoard} onChange={handleChange} />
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
                                    <input className="input-field" name="aadharLinkedPhone" placeholder="Aadhar Linked Phone Number" value={newLead.aadharLinkedPhone} onChange={handleChange} />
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
