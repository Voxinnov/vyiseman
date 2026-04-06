import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LeadService, UserService, CourseService, StatusService, AuthService } from '../services/api';
import Layout from '../components/Layout';
import PhoneInput from '../components/PhoneInput';


const getInitialFormState = () => ({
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
    gender: '',
    preferredCourse: '',
    universityBoard: '',
    followUpStatus: 'Pending',
    qualifications: [
        { level: '', year: '', board: '', mode: 'Regular' },
    ],
    lastQualificationBoard: '',
    status: 'New',
    source: 'Form',
    assignedTo: '',
    college: '',
    university: '',
    batch: '',
    registerNumber: '',
    paidToCollege: '',
    telecallerIncentive: '',
    receivedOriginalCertificate: false,
    state: ''
});

const Leads = () => {
    const navigate = useNavigate();
    const currentUser = AuthService.getCurrentUser();
    const [leads, setLeads] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [staffList, setStaffList] = useState([]);
    const [courses, setCourses] = useState([]);
    const [statuses, setStatuses] = useState([]);
    
    // Search and Filter States
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [courseFilter, setCourseFilter] = useState('');
    const [staffFilter, setStaffFilter] = useState('');
    const [fromDateFilter, setFromDateFilter] = useState('');
    const [toDateFilter, setToDateFilter] = useState('');

    // Applied Filters State (Updates when user clicks Search)
    const [appliedFilters, setAppliedFilters] = useState({
        searchTerm: '',
        statusFilter: '',
        courseFilter: '',
        staffFilter: '',
        fromDateFilter: '',
        toDateFilter: ''
    });

    const [newLead, setNewLead] = useState(getInitialFormState());
    const [isEditing, setIsEditing] = useState(false);
    const [editId, setEditId] = useState(null);

    useEffect(() => {
        loadLeads();
        loadStaff();
        loadCourses();
        loadStatuses();
    }, []);

    const loadStatuses = async () => {
        try {
            const res = await StatusService.getAll();
            setStatuses(res.data);
        } catch (e) {
            console.error("Error loading statuses", e);
        }
    };

    const loadCourses = async () => {
        try {
            const res = await CourseService.getAll();
            setCourses(res.data);
        } catch (e) {
            console.error("Error loading courses", e);
        }
    };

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
            // Filter out fully empty qualifications
            const cleanedQuals = (newLead.qualifications || []).filter(q => q.level?.trim() || q.year?.trim() || q.board?.trim());
            
            const payload = {
                ...newLead,
                gender: newLead.gender?.trim() || null,
                assignedTo: newLead.assignedTo === '' ? null : newLead.assignedTo,
                qualificationsList: cleanedQuals.length > 0 ? JSON.stringify(cleanedQuals) : null,
                // Fix for DATEONLY: Send null if empty string
                dob: newLead.dob === '' ? null : newLead.dob,
                // Ensure optional fields are null if empty to keep DB clean
                alternativePhone: newLead.alternativePhone || null,
                pincode: newLead.pincode || null,
                caste: newLead.caste || null,
                bloodGroup: newLead.bloodGroup || null,
                aadharNumber: newLead.aadharNumber || null,
                aadharLinkedPhone: newLead.aadharLinkedPhone || null,
                college: newLead.college || null,
                university: newLead.university || null,
                batch: newLead.batch || null,
                registerNumber: newLead.registerNumber || null,
                paidToCollege: newLead.paidToCollege || 0,
                telecallerIncentive: newLead.telecallerIncentive || 0,
                receivedOriginalCertificate: newLead.receivedOriginalCertificate === 'true' || newLead.receivedOriginalCertificate === true,
                state: newLead.state || null
            };

            if (!payload.gender) {
                alert("Please select a Gender.");
                return;
            }

            // Requirement: If user doesn't have leads_assigned_staff perm, automatically assign to themselves

            if (!AuthService.hasPerm('leads_assigned_staff') && currentUser) {
                payload.assignedTo = currentUser.id;
            }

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
            qualList = typeof lead.qualifications === 'string' ? JSON.parse(lead.qualifications) : (lead.qualifications || []);
        } catch (e) { qualList = []; }
        if (!Array.isArray(qualList) || qualList.length === 0) {
             qualList = [
                { level: 'SSLC / 10th', year: '', board: '', mode: 'Regular' },
                { level: 'PUC / 12th', year: '', board: '', mode: 'Regular' },
                { level: 'Degree', year: '', board: '', mode: 'Regular' }
             ];
        }

        setNewLead({ 
            ...getInitialFormState(), 
            ...lead, 
            qualifications: JSON.parse(JSON.stringify(qualList)) 
        });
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
        setNewLead(getInitialFormState());
    };

    const handleChange = (e) => {
        setNewLead({ ...newLead, [e.target.name]: e.target.value });
    };

    const handleQualChange = (index, field, value) => {
        setNewLead(prev => {
            const updatedQuals = [...prev.qualifications];
            updatedQuals[index] = { ...updatedQuals[index], [field]: value };
            return { ...prev, qualifications: updatedQuals };
        });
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

    // Filter Logic
    const filteredLeads = leads.filter(lead => {
        const { searchTerm, statusFilter, courseFilter, staffFilter, fromDateFilter, toDateFilter } = appliedFilters;

        const matchesSearch = lead.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              lead.phone?.includes(searchTerm) ||
                              lead.alternativePhone?.includes(searchTerm) ||
                              lead.state?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              `app-${lead.id}`.includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter ? lead.followUpStatus === statusFilter : true;
        const matchesCourse = courseFilter ? lead.preferredCourse === courseFilter : true;
        const matchesStaff = staffFilter ? String(lead.assignedTo) === String(staffFilter) : true;
        
        // Date filters
        const leadDate = new Date(lead.createdAt);
        leadDate.setHours(0, 0, 0, 0); // Normalize to start of day for comparison
        
        let matchesFromDate = true;
        let matchesToDate = true;

        if (fromDateFilter) {
            const fromDate = new Date(fromDateFilter);
            fromDate.setHours(0, 0, 0, 0);
            matchesFromDate = leadDate >= fromDate;
        }

        if (toDateFilter) {
            const toDate = new Date(toDateFilter);
            toDate.setHours(23, 59, 59, 999); // Include the entire end day
            matchesToDate = leadDate <= toDate;
        }

        return matchesSearch && matchesStatus && matchesCourse && matchesStaff && matchesFromDate && matchesToDate;
    });

    const handleSearchClick = () => {
        setAppliedFilters({
            searchTerm,
            statusFilter,
            courseFilter,
            staffFilter,
            fromDateFilter,
            toDateFilter
        });
    };

    const handleClearFilters = () => {
        setSearchTerm('');
        setStatusFilter('');
        setCourseFilter('');
        setStaffFilter('');
        setFromDateFilter('');
        setToDateFilter('');
        
        setAppliedFilters({
            searchTerm: '',
            statusFilter: '',
            courseFilter: '',
            staffFilter: '',
            fromDateFilter: '',
            toDateFilter: ''
        });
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
                        <div style={{ background: '#f8fafc', padding: 20, borderRadius: 12, border: '1px solid #e2e8f0', marginBottom: 20 }}>
                            <h4 style={{ color: 'var(--primary)', marginBottom: 15, borderBottom: '1px solid #e2e8f0', paddingBottom: 8 }}>Course Details</h4>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Preferred Course *</label>
                                    <select className="input-field" name="preferredCourse" value={newLead.preferredCourse} onChange={handleChange} required>
                                        <option value="">Select Course</option>
                                        {courses.map(course => (
                                            <option key={course.id} value={course.name}>{course.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>University / Board</label>
                                    <input className="input-field" name="lastQualificationBoard" placeholder="University / Board Name" value={newLead.lastQualificationBoard} onChange={handleChange} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Lead From (Source)</label>
                                    <select className="input-field" name="source" value={newLead.source} onChange={handleChange}>
                                        <option value="Form">Direct / Form</option>
                                        <option value="Facebook">Facebook</option>
                                        <option value="Instagram">Instagram</option>
                                        <option value="WhatsApp">WhatsApp</option>
                                        <option value="Referral">Referral</option>
                                        <option value="Walk-in">Walk-in</option>
                                        <option value="Website">Website</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Follow Up Status</label>
                                    <select className="input-field" name="followUpStatus" value={newLead.followUpStatus} onChange={handleChange}>
                                        {statuses.map(s => (
                                            <option key={s.id} value={s.name}>{s.name}</option>
                                        ))}
                                    </select>
                                </div>
                                {AuthService.hasPerm('leads_assigned_staff') && (
                                    <div>
                                        <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Assigned Staff</label>
                                        <select className="input-field" name="assignedTo" value={newLead.assignedTo || ''} onChange={handleChange}>
                                            <option value="">Unassigned</option>
                                            {staffList.map(u => (
                                                <option key={u.id} value={u.id}>{u.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                            </div>
                        </div>


                        {/* 2. Candidate Personal Details */}
                        <div style={{ background: '#f8fafc', padding: 20, borderRadius: 12, border: '1px solid #e2e8f0' }}>
                            <h4 style={{ color: 'var(--primary)', marginBottom: 15, borderBottom: '1px solid #e2e8f0', paddingBottom: 8 }}>Personal Details</h4>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Candidate Name *</label>
                                    <input className="input-field" name="name" placeholder="Candidate Name" value={newLead.name} onChange={handleChange} required />
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Primary Phone Number *</label>
                                    <PhoneInput name="phone" placeholder="Primary Phone" value={newLead.phone} onChange={handleChange} required />
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Alternative Phone Number</label>
                                    <PhoneInput name="alternativePhone" placeholder="Optional" value={newLead.alternativePhone} onChange={handleChange} />
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Father's Name</label>
                                    <input className="input-field" name="fathersName" placeholder="Father's Name" value={newLead.fathersName} onChange={handleChange} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Mother's Name</label>
                                    <input className="input-field" name="mothersName" placeholder="Mother's Name" value={newLead.mothersName} onChange={handleChange} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Date Of Birth</label>
                                    <input className="input-field" name="dob" type="date" value={newLead.dob} onChange={handleChange} />
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>State *</label>
                                    <select 
                                        className="input-field" 
                                        name="state" 
                                        value={newLead.state} 
                                        onChange={handleChange} 
                                        required
                                    >
                                        <option value="">Select State</option>
                                        <option value="Andhra Pradesh">Andhra Pradesh</option>
                                        <option value="Arunachal Pradesh">Arunachal Pradesh</option>
                                        <option value="Assam">Assam</option>
                                        <option value="Bihar">Bihar</option>
                                        <option value="Chhattisgarh">Chhattisgarh</option>
                                        <option value="Goa">Goa</option>
                                        <option value="Gujarat">Gujarat</option>
                                        <option value="Haryana">Haryana</option>
                                        <option value="Himachal Pradesh">Himachal Pradesh</option>
                                        <option value="Jharkhand">Jharkhand</option>
                                        <option value="Karnataka">Karnataka</option>
                                        <option value="Kerala">Kerala</option>
                                        <option value="Madhya Pradesh">Madhya Pradesh</option>
                                        <option value="Maharashtra">Maharashtra</option>
                                        <option value="Manipur">Manipur</option>
                                        <option value="Meghalaya">Meghalaya</option>
                                        <option value="Mizoram">Mizoram</option>
                                        <option value="Nagaland">Nagaland</option>
                                        <option value="Odisha">Odisha</option>
                                        <option value="Punjab">Punjab</option>
                                        <option value="Rajasthan">Rajasthan</option>
                                        <option value="Sikkim">Sikkim</option>
                                        <option value="Tamil Nadu">Tamil Nadu</option>
                                        <option value="Telangana">Telangana</option>
                                        <option value="Tripura">Tripura</option>
                                        <option value="Uttar Pradesh">Uttar Pradesh</option>
                                        <option value="Uttarakhand">Uttarakhand</option>
                                        <option value="West Bengal">West Bengal</option>
                                        <option value="Andaman and Nicobar Islands">Andaman and Nicobar Islands</option>
                                        <option value="Chandigarh">Chandigarh</option>
                                        <option value="Dadra and Nagar Haveli and Daman and Diu">Dadra and Nagar Haveli and Daman and Diu</option>
                                        <option value="Lakshadweep">Lakshadweep</option>
                                        <option value="Delhi">Delhi</option>
                                        <option value="Puducherry">Puducherry</option>
                                        <option value="Ladakh">Ladakh</option>
                                        <option value="Jammu and Kashmir">Jammu and Kashmir</option>
                                    </select>
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Gender *</label>
                                    <select className="input-field" name="gender" value={newLead.gender} onChange={handleChange} required>
                                        <option value="">Select Gender</option>
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>


                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Marital Status</label>
                                    <select className="input-field" name="maritalStatus" value={newLead.maritalStatus} onChange={handleChange}>
                                        <option value="Unmarried">Unmarried</option>
                                        <option value="Married">Married</option>
                                        <option value="Divorced">Divorced</option>
                                        <option value="Widowed">Widowed</option>
                                    </select>
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Economically Backward</label>
                                    <select className="input-field" name="economicallyBackward" value={newLead.economicallyBackward} onChange={handleChange}>
                                        <option value="No">No</option>
                                        <option value="Yes">Yes</option>
                                    </select>
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Religion</label>
                                    <select className="input-field" name="religion" value={newLead.religion} onChange={handleChange}>
                                        <option value="">Select Religion</option>
                                        <option value="Hindu">Hindu</option>
                                        <option value="Muslim">Muslim</option>
                                        <option value="Christian">Christian</option>
                                        <option value="Sikh">Sikh</option>
                                        <option value="Jain">Jain</option>
                                        <option value="Buddhist">Buddhist</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Caste</label>
                                    <input className="input-field" name="caste" placeholder="Caste" value={newLead.caste} onChange={handleChange} />
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Blood Group</label>
                                    <select className="input-field" name="bloodGroup" value={newLead.bloodGroup} onChange={handleChange}>
                                        <option value="">Not Specified</option>
                                        <option value="A+">A+</option>
                                        <option value="A-">A-</option>
                                        <option value="B+">B+</option>
                                        <option value="B-">B-</option>
                                        <option value="O+">O+</option>
                                        <option value="O-">O-</option>
                                        <option value="AB+">AB+</option>
                                        <option value="AB-">AB-</option>
                                    </select>
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Aadhar Number</label>
                                    <input className="input-field" name="aadharNumber" placeholder="Aadhar Number" value={newLead.aadharNumber} onChange={handleChange} />
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Aadhar Linked Phone</label>
                                    <PhoneInput name="aadharLinkedPhone" placeholder="Aadhar Linked Phone" value={newLead.aadharLinkedPhone} onChange={handleChange} />
                                </div>


                                <div style={{ gridColumn: 'span 2' }}>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Full Address</label>
                                    <textarea className="input-field" name="address" placeholder="House, Street, Area..." value={newLead.address} onChange={handleChange} rows="2"></textarea>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Pin Code</label>
                                    <input className="input-field" name="pincode" placeholder="6-digit PIN" value={newLead.pincode} onChange={handleChange} />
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

                        {/* 4. Student Enrollment Info */}
                        <div style={{ background: '#f8fafc', padding: 20, borderRadius: 12, border: '1px solid #e2e8f0' }}>
                            <h4 style={{ color: 'var(--primary)', marginBottom: 15, borderBottom: '1px solid #e2e8f0', paddingBottom: 8 }}>Student Enrollment Info</h4>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>College Name</label>
                                    <input className="input-field" name="college" placeholder="College Name" value={newLead.college || ''} onChange={handleChange} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>University</label>
                                    <input className="input-field" name="university" placeholder="University" value={newLead.university || ''} onChange={handleChange} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Batch</label>
                                    <input className="input-field" name="batch" placeholder="e.g. 2026-2028" value={newLead.batch || ''} onChange={handleChange} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Register Number</label>
                                    <input className="input-field" name="registerNumber" placeholder="Register Number" value={newLead.registerNumber || ''} onChange={handleChange} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Fees Configured</label>
                                    <input type="number" className="input-field" name="paidToCollege" placeholder="Amount" value={newLead.paidToCollege || ''} onChange={handleChange} />
                                </div>
                                {AuthService.hasPerm('leads_telecaller_incentive') && (
                                    <div>
                                        <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Incentive</label>
                                        <input type="number" className="input-field" name="telecallerIncentive" placeholder="Telecaller Incentive" value={newLead.telecallerIncentive || ''} onChange={handleChange} />
                                    </div>
                                )}
                                
                                <div>
                                    <label style={{ display: 'block', fontSize: 12, marginBottom: 6, fontWeight: 600, color: '#475569' }}>Original Certificate?</label>
                                    <select className="input-field" name="receivedOriginalCertificate" value={String(newLead.receivedOriginalCertificate === true)} onChange={(e) => setNewLead({...newLead, receivedOriginalCertificate: e.target.value === 'true'})}>
                                        <option value="false">No</option>
                                        <option value="true">Yes</option>
                                    </select>
                                </div>
                            </div>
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

            {/* Search and Filter Section */}
            {!showForm && (
                <div className="glass-panel" style={{ padding: '20px', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', flexWrap: 'nowrap', overflowX: 'auto', paddingBottom: '5px' }}>
                        <div style={{ flex: '2 1 200px', minWidth: '180px' }}>
                            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#687280', display: 'block', marginBottom: '4px' }}>Search Leads</label>
                            <input 
                                className="input-field" 
                                placeholder="Search by Name, Phone, or APP-ID..." 
                                value={searchTerm} 
                                onChange={(e) => setSearchTerm(e.target.value)} 
                            />
                        </div>
                        
                        <div style={{ flex: '1 1 120px', minWidth: '110px' }}>
                            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#687280', display: 'block', marginBottom: '4px' }}>Filter by Status</label>
                            <select className="input-field" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                            <option value="">All Status</option>
                            {statuses.map(s => (
                                <option key={s.id} value={s.name}>{s.name}</option>
                            ))}
                        </select>
                        </div>

                        <div style={{ flex: '1 1 120px', minWidth: '110px' }}>
                            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#687280', display: 'block', marginBottom: '4px' }}>Filter by Course</label>
                            <select className="input-field" value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
                                <option value="">All Courses</option>
                                {courses.map(course => (
                                    <option key={course.id} value={course.name}>{course.name}</option>
                                ))}
                            </select>
                        </div>

                        <div style={{ flex: '1 1 120px', minWidth: '110px' }}>
                            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#687280', display: 'block', marginBottom: '4px' }}>Filter by Staff</label>
                            <select className="input-field" value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)}>
                                <option value="">All Staff</option>
                                {staffList.map(u => (
                                    <option key={u.id} value={u.id}>{u.name}</option>
                                ))}
                            </select>
                        </div>

                        <div style={{ flex: '1 1 120px', minWidth: '110px' }}>
                            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#687280', display: 'block', marginBottom: '4px' }}>From Date</label>
                            <input 
                                type="date"
                                className="input-field" 
                                value={fromDateFilter} 
                                onChange={(e) => setFromDateFilter(e.target.value)} 
                            />
                        </div>

                        <div style={{ flex: '1 1 120px', minWidth: '110px' }}>
                            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#687280', display: 'block', marginBottom: '4px' }}>To Date</label>
                            <input 
                                type="date"
                                className="input-field" 
                                value={toDateFilter} 
                                onChange={(e) => setToDateFilter(e.target.value)} 
                            />
                        </div>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-start', borderTop: '1px solid #eee', paddingTop: '15px' }}>
                        <button 
                            className="btn-primary" 
                            style={{ padding: '8px 24px', background: 'var(--primary)', color: 'white', border: 'none', fontWeight: 'bold', minWidth: '120px' }} 
                            onClick={handleSearchClick}
                        >
                            🔍 Search Leads
                        </button>
                        <button 
                            className="btn-secondary" 
                            style={{ padding: '8px 24px', background: '#fef2f2', color: '#ef4444', border: '1px solid #fca5a5', fontWeight: 'bold' }} 
                            onClick={handleClearFilters}
                        >
                            Clear Filters
                        </button>
                    </div>
                </div>
            )}

            <div className="glass-panel" style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '900px' }}>
                    <thead style={{ background: 'rgba(0,0,0,0.05)', borderBottom: '1px solid var(--glass-border)' }}>
                        <tr>
                            <th style={{ padding: '15px' }}>Applicant</th>
                            <th style={{ padding: '15px' }}>Course</th>
                            <th style={{ padding: '15px' }}>Contact</th>
                            <th style={{ padding: '15px' }}>Candidate State</th>
                            <th style={{ padding: '15px' }}>Follow Up Status</th>
                            <th style={{ padding: '15px' }}>Assigned To</th>
                            <th style={{ padding: '15px' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredLeads.map(lead => (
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
                                    <div style={{ fontWeight: 500 }}>{lead.phone}</div>
                                    {lead.alternativePhone && <div style={{ fontSize: '0.8em', color: 'var(--primary)', fontWeight: 500 }}>Alt: {lead.alternativePhone}</div>}
                                    <div style={{ fontSize: '0.8em', color: '#666', marginTop: 4 }}>{lead.aadharNumber ? `UID: ${lead.aadharNumber}` : ''}</div>
                                </td>
                                <td style={{ padding: '15px' }}>
                                    <span style={{
                                        padding: '4px 12px',
                                        borderRadius: '6px',
                                        fontSize: '0.85rem',
                                        fontWeight: 700,
                                        textTransform: 'uppercase',
                                        background: '#eff6ff',
                                        color: '#1d4ed8',
                                        border: '1px solid #3b82f6',
                                        display: 'inline-block'
                                    }}>
                                        {lead.state || 'N/A'}
                                    </span>
                                </td>
                                <td style={{ padding: '15px' }}>
                                    <span style={{
                                        padding: '4px 8px',
                                        borderRadius: '12px',
                                        fontSize: '0.75rem',
                                        fontWeight: 600,
                                        textTransform: 'uppercase',
                                        background: (() => {
                                            const s = statuses.find(st => st.name === lead.followUpStatus);
                                            return s?.color ? s.color + 'dd' : '#f59e0b';
                                        })(),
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
                        {filteredLeads.length === 0 && (
                            <tr>
                                <td colSpan="6" style={{ padding: '30px', textAlign: 'center', color: '#666' }}>
                                    No leads found matching your criteria.
                                </td>
                            </tr>
                        )}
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
