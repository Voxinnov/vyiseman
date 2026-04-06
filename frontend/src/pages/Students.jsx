import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LeadService, UserService, AuthService, CourseService } from '../services/api';
import { useOrganization } from '../context/OrganizationContext';
import Layout from '../components/Layout';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

const Students = () => {
    const navigate = useNavigate();
    const canView = AuthService.hasPerm('students_view');
    const canSearch = AuthService.hasPerm('students_search');
    const canFilter = AuthService.hasPerm('students_filter');
    const canExport = AuthService.hasPerm('students_export');
    const { organization } = useOrganization();
    const [students, setStudents] = useState([]);
    const [staffList, setStaffList] = useState([]);
    const [courses, setCourses] = useState([]);

    useEffect(() => {
        if (canView) {
            loadStudents();
            loadStaff();
            loadCourses();
        }
    }, [canView]);

    const loadCourses = async () => {
        try {
            const res = await CourseService.getAll();
            setCourses(res.data);
        } catch (e) {
            console.error("Error loading courses", e);
        }
    };

    if (!canView) {
        return (
            <Layout>
                <div style={{ padding: '40px', textAlign: 'center' }}>
                    <h2 style={{ color: '#ef4444' }}>Access Denied</h2>
                    <p>You do not have permission to view the Students Management page.</p>
                </div>
            </Layout>
        );
    }

    const loadStaff = async () => {
        try {
            const res = await UserService.getAll();
            setStaffList(res.data);
        } catch (e) { console.error("Err load staff", e); }
    };

    const loadStudents = async () => {
        try {
            const response = await LeadService.getStudents();
            const parsed = response.data.map(student => {
                let parsedQuals = [];
                try {
                    parsedQuals = student.qualificationsList ? JSON.parse(student.qualificationsList) : [];
                } catch (error) { parsedQuals = []; }
                return { ...student, qualifications: parsedQuals };
            });
            setStudents(parsed);
        } catch (error) {
            console.error("Error loading students", error);
        }
    };

    const [searchTerm, setSearchTerm] = useState('');
    const [courseFilter, setCourseFilter] = useState('');
    const [admissionStatusFilter, setAdmissionStatusFilter] = useState('');
    const [staffFilter, setStaffFilter] = useState('');
    const [certificateFilter, setCertificateFilter] = useState('');
    const [fromDateFilter, setFromDateFilter] = useState('');
    const [toDateFilter, setToDateFilter] = useState('');

    const [appliedFilters, setAppliedFilters] = useState({
        searchTerm: '',
        courseFilter: '',
        admissionStatusFilter: '',
        staffFilter: '',
        certificateFilter: '',
        fromDateFilter: '',
        toDateFilter: ''
    });

    const handleViewDetails = (student) => {
        navigate(`/applications/${student.id}`);
    };

    const handleSearchClick = () => {
        setAppliedFilters({
            searchTerm,
            courseFilter,
            admissionStatusFilter,
            staffFilter,
            certificateFilter,
            fromDateFilter,
            toDateFilter
        });
    };

    const handleAdmissionStatusUpdate = async (studentId, newStatus) => {
        try {
            await LeadService.update(studentId, { admissionStatus: newStatus });
            setStudents(prev => prev.map(s => s.id === studentId ? { ...s, admissionStatus: newStatus } : s));
            alert("Admission status updated successfully");
        } catch (error) {
            console.error(error);
            alert("Failed to update admission status");
        }
    };

    const handleClearFilters = () => {
        setSearchTerm('');
        setCourseFilter('');
        setAdmissionStatusFilter('');
        setStaffFilter('');
        setCertificateFilter('');
        setFromDateFilter('');
        setToDateFilter('');
        
        setAppliedFilters({
            searchTerm: '',
            courseFilter: '',
            admissionStatusFilter: '',
            staffFilter: '',
            certificateFilter: '',
            fromDateFilter: '',
            toDateFilter: ''
        });
    };

    const handleDownloadPDF = () => {
        try {
            const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
            
            if (organization?.name) {
                doc.setFontSize(10);
                doc.setTextColor(150);
                doc.text(organization.name, 14, 12);
            }

            doc.setFontSize(18);
            doc.setTextColor(0);
            doc.text('Registered Students Report', 14, 22);
            
            const tableColumn = ["Closed By", "Name", "Gender", "Phone", "Alt Phone", "State", "Course", "College", "University", "Batch", "Reg No.", "FU Status", "Adm. Status", "Total Fees", "Paid Fees", "College Fees", "Paid to Col.", "Incentive", "Cert."];
            const tableRows = [];

            filteredStudents.forEach(student => {
                const totalFees = student.feeDetails?.totalFee || 0;
                const paidFees = student.feeDetails?.payments?.reduce((acc, p) => acc + parseFloat(p.amount), 0) || 0;
                const collegeFees = student.paidToCollege || 0; 
                const paidToCollege = student.calculatedCollegeFees || 0; 
                const incentive = student.telecallerIncentive || 0;

                const studentData = [
                    student.assignee ? (student.assignee.name || 'Unassigned') : 'Unassigned',
                    String(student.name || '-'),
                    String(student.gender || '-'),
                    String(student.phone || '-'),
                    String(student.alternativePhone || '-'),
                    String(student.state || '-'),
                    String(student.preferredCourse || '-'),
                    String(student.college || '-'),
                    String(student.university || '-'),
                    String(student.batch || '-'),
                    String(student.registerNumber || '-'),
                    String(student.followUpStatus || student.status || '-'),
                    String(student.admissionStatus || 'Pending'),
                    `Rs. ${parseFloat(totalFees).toFixed(2)}`,
                    `Rs. ${parseFloat(paidFees).toFixed(2)}`,
                    `Rs. ${parseFloat(collegeFees).toFixed(2)}`,
                    `Rs. ${parseFloat(paidToCollege).toFixed(2)}`,
                    `Rs. ${parseFloat(incentive).toFixed(2)}`,
                    student.receivedOriginalCertificate ? 'Yes' : 'No'
                ];
                tableRows.push(studentData);
            });

            autoTable(doc, {
                head: [tableColumn],
                body: tableRows,
                startY: 30,
                styles: { fontSize: 7, cellPadding: 2, overflow: 'linebreak' },
                headStyles: { fillColor: [66, 153, 225] },
                columnStyles: { 
                    0: { cellWidth: 15 }, 1: { cellWidth: 20 }, 2: { cellWidth: 20 }, 3: { cellWidth: 15 } 
                } // just hinting to adjust, autotable will fit it mostly
            });

            doc.save('students_report.pdf');
        } catch (error) {
            console.error("PDF Error: ", error);
            alert("Error generating PDF: " + error.message);
        }
    };

    const handleDownloadExcel = () => {
        try {
            const excelData = filteredStudents.map(student => {
                const totalFees = student.feeDetails?.totalFee || 0;
                const paidFees = student.feeDetails?.payments?.reduce((acc, p) => acc + parseFloat(p.amount), 0) || 0;
                const collegeFees = student.paidToCollege || 0; 
                const paidToCollege = student.calculatedCollegeFees || 0; 
                const incentive = student.telecallerIncentive || 0;

                return {
                    "Closed By": student.assignee ? (student.assignee.name || 'Unassigned') : 'Unassigned',
                    "Student Name": student.name || '-',
                    "Gender": student.gender || '-',
                    "Phone Number": student.phone || '-',
                    "Alternative Number": student.alternativePhone || '-',
                    "State": student.state || '-',
                    "Course": student.preferredCourse || '-',
                    "College": student.college || '-',
                    "University": student.university || '-',
                    "Batch": student.batch || '-',
                    "Register No.": student.registerNumber || '-',
                    "Follow-up Status": student.followUpStatus || student.status || '-',
                    "Admission Status": student.admissionStatus || 'Pending',
                    "Total Fees": parseFloat(totalFees).toFixed(2),
                    "Paid Fees": parseFloat(paidFees).toFixed(2),
                    "College Fees": parseFloat(collegeFees).toFixed(2),
                    "Paid to College": parseFloat(paidToCollege).toFixed(2),
                    "Telecaller Incentive": parseFloat(incentive).toFixed(2),
                    "Certificate": student.receivedOriginalCertificate ? 'Yes' : 'No'
                };
            });

            const worksheet = XLSX.utils.json_to_sheet(excelData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Students Report");
            XLSX.writeFile(workbook, `students_report_${new Date().toISOString().split('T')[0]}.xlsx`);
        } catch (error) {
            console.error("Excel Error: ", error);
            alert("Error generating Excel: " + error.message);
        }
    };

    const filteredStudents = students.filter(student => {
        const { searchTerm, courseFilter, admissionStatusFilter, staffFilter, certificateFilter, fromDateFilter, toDateFilter } = appliedFilters;

        const matchesSearch = student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              student.phone?.includes(searchTerm) ||
                              student.alternativePhone?.includes(searchTerm) ||
                              student.state?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              `vys-${student.id.toString().padStart(4, '0')}`.includes(searchTerm.toLowerCase());
                              
        const matchesCourse = courseFilter ? student.preferredCourse === courseFilter : true;
        const matchesAdmissionStatus = admissionStatusFilter ? (student.admissionStatus || 'Pending') === admissionStatusFilter : true;
        const matchesStaff = staffFilter ? String(student.assignedTo) === String(staffFilter) : true;
        let matchesCertificate = true;
        
        if (certificateFilter !== '') {
            const hasCert = certificateFilter === 'true';
            matchesCertificate = student.receivedOriginalCertificate === hasCert;
        }
        
        const leadDate = new Date(student.createdAt || student.updatedAt);
        leadDate.setHours(0, 0, 0, 0); 
        
        let matchesFromDate = true;
        let matchesToDate = true;

        if (fromDateFilter) {
            const fromDate = new Date(fromDateFilter);
            fromDate.setHours(0, 0, 0, 0);
            matchesFromDate = leadDate >= fromDate;
        }

        if (toDateFilter) {
            const toDate = new Date(toDateFilter);
            toDate.setHours(23, 59, 59, 999); 
            matchesToDate = leadDate <= toDate;
        }

        return matchesSearch && matchesCourse && matchesAdmissionStatus && matchesStaff && matchesCertificate && matchesFromDate && matchesToDate;
    });

    return (
        <Layout>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1 style={{ margin: 0 }}>Registered Students</h1>
                <div style={{ background: 'var(--primary)', color: 'white', padding: '5px 15px', borderRadius: '20px', fontSize: '14px', fontWeight: 600 }}>
                    {filteredStudents.length} {filteredStudents.length === 1 ? 'Student' : 'Students'} Found
                </div>
            </div>

            <div className="glass-panel" style={{ padding: '20px', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', flexWrap: 'nowrap', overflowX: 'auto', paddingBottom: '5px' }}>
                    <div style={{ flex: '2 1 200px', minWidth: '180px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#687280', display: 'block', marginBottom: '4px' }}>Search Students</label>
                        <input 
                            className="input-field" 
                            placeholder={canSearch ? "Student Name, Phone, VYS-ID..." : "Search Disabled"} 
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                            disabled={!canSearch}
                        />
                    </div>

                    <div style={{ flex: '1 1 120px', minWidth: '110px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#687280', display: 'block', marginBottom: '4px' }}>Filter by Course</label>
                        <select className="input-field" value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)} disabled={!canFilter}>
                            <option value="">All Courses</option>
                            {courses.map(course => (
                                <option key={course.id} value={course.name}>{course.name}</option>
                            ))}
                        </select>
                    </div>
                    
                    <div style={{ flex: '1 1 120px', minWidth: '110px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#687280', display: 'block', marginBottom: '4px' }}>Admission Status</label>
                        <select className="input-field" value={admissionStatusFilter} onChange={(e) => setAdmissionStatusFilter(e.target.value)} disabled={!canFilter}>
                            <option value="">All Statuses</option>
                            <option value="Pending">Pending</option>
                            <option value="Admission in Process">Admission in Process</option>
                            <option value="Admission Done">Admission Done</option>
                            <option value="Documents Collected">Documents Collected</option>
                            <option value="Admission Cancelled">Admission Cancelled</option>
                        </select>
                    </div>

                    <div style={{ flex: '1 1 120px', minWidth: '110px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#687280', display: 'block', marginBottom: '4px' }}>Assigned Staff</label>
                        <select className="input-field" value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)} disabled={!canFilter}>
                            <option value="">All Staff</option>
                            {staffList.map(u => (
                                <option key={u.id} value={u.id}>{u.name}</option>
                            ))}
                        </select>
                    </div>
                    
                    <div style={{ flex: '1 1 120px', minWidth: '110px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#687280', display: 'block', marginBottom: '4px' }}>Original Certificate</label>
                        <select className="input-field" value={certificateFilter} onChange={(e) => setCertificateFilter(e.target.value)} disabled={!canFilter}>
                            <option value="">All Status</option>
                            <option value="true">Received</option>
                            <option value="false">Not Received</option>
                        </select>
                    </div>

                    <div style={{ flex: '1 1 120px', minWidth: '110px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#687280', display: 'block', marginBottom: '4px' }}>From Date</label>
                        <input 
                            type="date"
                            className="input-field" 
                            value={fromDateFilter} 
                            onChange={(e) => setFromDateFilter(e.target.value)} 
                            disabled={!canFilter}
                        />
                    </div>

                    <div style={{ flex: '1 1 120px', minWidth: '110px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#687280', display: 'block', marginBottom: '4px' }}>To Date</label>
                        <input 
                            type="date"
                            className="input-field" 
                            value={toDateFilter} 
                            onChange={(e) => setToDateFilter(e.target.value)} 
                            disabled={!canFilter}
                        />
                    </div>
                </div>
                
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-start', borderTop: '1px solid #eee', paddingTop: '15px' }}>
                    <button 
                        className="btn-primary" 
                        style={{ padding: '8px 24px', background: canSearch ? 'var(--primary)' : '#ccc', color: 'white', border: 'none', fontWeight: 'bold', minWidth: '120px', cursor: canSearch ? 'pointer' : 'not-allowed' }} 
                        onClick={handleSearchClick}
                        disabled={!canSearch}
                    >
                        🔍 Search Students
                    </button>
                    <button 
                        className="btn-secondary" 
                        style={{ padding: '8px 24px', background: '#fef2f2', color: '#ef4444', border: '1px solid #fca5a5', fontWeight: 'bold', cursor: (canSearch || canFilter) ? 'pointer' : 'not-allowed', opacity: (canSearch || canFilter) ? 1 : 0.5 }} 
                        onClick={handleClearFilters}
                        disabled={!canSearch && !canFilter}
                    >
                        Clear Filters
                    </button>
                    {canExport && (
                        <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px' }}>
                            <button 
                                className="btn-secondary" 
                                style={{ padding: '8px 24px', background: '#f0fdf4', color: '#15803d', border: '1px solid #86efac', fontWeight: 'bold' }} 
                                onClick={handleDownloadExcel}
                            >
                                📊 Download Excel
                            </button>
                            <button 
                                className="btn-secondary" 
                                style={{ padding: '8px 24px', background: '#ecfdf5', color: '#10b981', border: '1px solid #6ee7b7', fontWeight: 'bold' }} 
                                onClick={handleDownloadPDF}
                            >
                                📥 Download PDF Report
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div className="glass-panel" style={{ overflowX: 'auto', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '1800px', whiteSpace: 'nowrap' }}>
                    <thead style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        <tr>
                            <th style={{ padding: '16px 20px', fontWeight: 600 }}>1. Closed By</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600 }}>2. Student Name</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600 }}>3. Follow-up Status</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600 }}>4. Admission Status</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600 }}>5. Phone Number</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600 }}>6. State</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600 }}>7. Course</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600 }}>8. College</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600 }}>9. University</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600 }}>10. Batch</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600 }}>11. Register No.</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600, textAlign: 'right' }}>12. Total Fees</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600, textAlign: 'right' }}>13. Paid Fees</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600, textAlign: 'right' }}>14. College Fees</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600, textAlign: 'right' }}>15. Paid to College</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600, textAlign: 'right' }}>16. Telecaller Incentive</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600, textAlign: 'center' }}>17. Certificate</th>
                            <th style={{ padding: '16px 20px', fontWeight: 600, textAlign: 'center' }}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredStudents.length > 0 ? (
                            filteredStudents.map(student => {
                                const totalFees = student.feeDetails?.totalFee || 0;
                                const paidFees = student.feeDetails?.payments?.reduce((acc, p) => acc + parseFloat(p.amount), 0) || 0;
                                const collegeFees = student.paidToCollege || 0; 
                                const paidToCollege = student.calculatedCollegeFees || 0; 
                                return (
                                <tr
                                    key={student.id}
                                    style={{ borderBottom: '1px solid #e2e8f0', cursor: 'pointer', transition: 'all 0.2s', background: '#fff' }}
                                    onClick={() => handleViewDetails(student)}
                                    className="student-row"
                                >
                                    <td style={{ padding: '16px 20px' }}>
                                        {student.assignee ? (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <div style={{ width: 28, height: 28, background: 'var(--primary)', color: '#fff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700 }}>
                                                    {student.assignee.name.charAt(0)}
                                                </div>
                                                <span style={{ fontSize: '14px', fontWeight: 500, color: '#334155' }}>{student.assignee.name}</span>
                                            </div>
                                        ) : (
                                            <span style={{ color: '#94a3b8', fontSize: '13px', fontStyle: 'italic' }}>Not Assigned</span>
                                        )}
                                    </td>
                                    <td style={{ padding: '16px 20px' }}>
                                        <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '15px' }}>{student.name}</div>
                                        <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 500 }}>VYS-{student.id.toString().padStart(4, '0')}</div>
                                    </td>
                                    <td style={{ padding: '16px 20px' }}>
                                        <span style={{
                                            background: student.followUpStatus === 'Completed' ? '#dcfce7' : '#fef9c3',
                                            color: student.followUpStatus === 'Completed' ? '#166534' : '#854d0e',
                                            padding: '4px 10px', 
                                            borderRadius: '12px', 
                                            fontSize: '12px', 
                                            fontWeight: 600
                                        }}>
                                            {student.followUpStatus || student.status}
                                        </span>
                                    </td>
                                    <td style={{ padding: '16px 20px' }}>
                                        <select
                                            value={student.admissionStatus || 'Pending'}
                                            onChange={(e) => {
                                                e.stopPropagation();
                                                handleAdmissionStatusUpdate(student.id, e.target.value);
                                            }}
                                            onClick={(e) => e.stopPropagation()}
                                            style={{
                                                padding: '4px 8px',
                                                borderRadius: '6px',
                                                border: '1px solid #fcd34d',
                                                background: '#fef3c7',
                                                color: '#b45309',
                                                fontSize: '12px',
                                                fontWeight: 600,
                                                cursor: 'pointer',
                                                outline: 'none'
                                            }}
                                        >
                                            <option value="Pending">Pending</option>
                                            <option value="Admission in Process">Admission in Process</option>
                                            <option value="Admission Done">Admission Done</option>
                                            <option value="Documents Collected">Documents Collected</option>
                                            <option value="Admission Cancelled">Admission Cancelled</option>
                                        </select>
                                    </td>
                                    <td style={{ padding: '16px 20px', fontSize: '14px', color: '#334155', fontWeight: 500 }}>
                                        <div>{student.phone}</div>
                                        {student.alternativePhone && <div style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 600 }}>Alt: {student.alternativePhone}</div>}
                                     </td>
                                    <td style={{ padding: '16px 20px', fontSize: '14px', color: '#334155' }}>
                                        <span style={{ 
                                            background: '#eff6ff', 
                                            color: '#1d4ed8', 
                                            padding: '4px 10px', 
                                            borderRadius: '6px', 
                                            fontSize: '12px', 
                                            fontWeight: 700,
                                            border: '1px solid #3b82f6',
                                            textTransform: 'uppercase'
                                        }}>
                                            {student.state || '-'}
                                        </span>
                                    </td>
                                    <td style={{ padding: '16px 20px' }}>
                                        <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '4px 10px', borderRadius: '6px', fontSize: '13px', fontWeight: 600 }}>
                                            {student.preferredCourse || '-'}
                                        </span>
                                    </td>
                                    <td style={{ padding: '16px 20px', fontSize: '14px', color: '#475569' }}>{student.college || '-'}</td>
                                    <td style={{ padding: '16px 20px', fontSize: '14px', color: '#475569' }}>{student.university || '-'}</td>
                                    <td style={{ padding: '16px 20px', fontSize: '14px', color: '#475569' }}>{student.batch || '-'}</td>
                                    <td style={{ padding: '16px 20px', fontSize: '14px', color: '#475569' }}>{student.registerNumber || '-'}</td>
                                    <td style={{ padding: '16px 20px', textAlign: 'right', fontWeight: 600, color: '#0f172a' }}>₹ {parseFloat(totalFees).toFixed(2)}</td>

                                    <td style={{ padding: '16px 20px', textAlign: 'right', fontWeight: 600, color: '#10b981' }}>₹ {parseFloat(paidFees).toFixed(2)}</td>
                                    <td style={{ padding: '16px 20px', textAlign: 'right', fontWeight: 600, color: '#f59e0b' }}>₹ {parseFloat(collegeFees).toFixed(2)}</td>
                                    <td style={{ padding: '16px 20px', textAlign: 'right', fontWeight: 600, color: '#3b82f6' }}>₹ {parseFloat(paidToCollege).toFixed(2)}</td>
                                    <td style={{ padding: '16px 20px', textAlign: 'right', fontWeight: 600, color: '#8b5cf6' }}>₹ {parseFloat(student.telecallerIncentive || 0).toFixed(2)}</td>
                                    <td style={{ padding: '16px 20px', textAlign: 'center' }}>
                                        {student.receivedOriginalCertificate ? (
                                            <span style={{ color: '#10b981', fontWeight: 'bold' }}>✓ Yes</span>
                                        ) : (
                                            <span style={{ color: '#ef4444', fontWeight: 'bold' }}>✕ No</span>
                                        )}
                                    </td>
                                    <td style={{ padding: '16px 20px', textAlign: 'center' }}>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleViewDetails(student); }}
                                            className="view-profile-btn"
                                        >
                                            View Details
                                        </button>
                                    </td>
                                </tr>
                                )})
                        ) : (
                            <tr>
                                <td colSpan="15" style={{ padding: '80px 20px', textAlign: 'center' }}>
                                    <div style={{ marginBottom: '10px', fontSize: '18px', fontWeight: 600, color: '#64748b' }}>No Enrolled Students Yet</div>
                                    <div style={{ color: '#94a3b8', fontSize: '14px' }}>Once a lead is marked as 'Completed' or 'Converted', they will appear here.</div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <style>{`
                .student-row:hover {
                    background-color: rgba(66, 153, 225, 0.04);
                }
                .view-profile-btn {
                    background: transparent;
                    border: 1px solid var(--primary);
                    color: var(--primary);
                    padding: 6px 12px;
                    border-radius: 6px;
                    font-size: 12px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                }
                .view-profile-btn:hover {
                    background: var(--primary);
                    color: white;
                }
            `}</style>
        </Layout>
    );
};

export default Students;
