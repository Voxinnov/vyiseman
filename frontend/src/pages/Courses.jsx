import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { CourseService, AuthService } from '../services/api';
import { BookOpen, Plus, Edit, Trash2 } from 'lucide-react';

const Courses = () => {
    const [courses, setCourses] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({ name: '', status: 'Active' });
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(false);

    const isAdmin = AuthService.hasPerm('*');

    useEffect(() => {
        loadCourses();
    }, []);

    const loadCourses = async () => {
        setLoading(true);
        try {
            const res = await CourseService.getAll();
            setCourses(res.data);
        } catch (error) {
            console.error("Error loading courses:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                await CourseService.update(editingId, formData);
            } else {
                await CourseService.create(formData);
            }
            resetForm();
            loadCourses();
        } catch (error) {
            alert(error.response?.data?.message || "An error occurred");
        }
    };

    const resetForm = () => {
        setShowForm(false);
        setEditingId(null);
        setFormData({ name: '', status: 'Active' });
    };

    const handleEdit = (course) => {
        setFormData({ name: course.name, status: course.status });
        setEditingId(course.id);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm("Are you sure you want to delete this course?")) {
            try {
                await CourseService.delete(id);
                loadCourses();
            } catch (error) {
                console.error("Error deleting course:", error);
            }
        }
    };

    return (
        <Layout>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                    <h1 style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <BookOpen size={32} color="var(--primary)" />
                        Courses Management
                    </h1>
                    <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>List and manage available courses.</p>
                </div>
                {!showForm && isAdmin && (
                    <button
                        className="btn-primary"
                        onClick={() => { setShowForm(true); setEditingId(null); }}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                        <Plus size={18} /> Add New Course
                    </button>
                )}
            </div>

            {showForm && (
                <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px', animation: 'fadeIn 0.3s ease' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h3 style={{ margin: 0 }}>{editingId ? 'Edit Course' : 'New Course'}</h3>
                        <button onClick={resetForm} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>Cancel</button>
                    </div>
                    <form onSubmit={handleSubmit}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
                            <div className="form-group">
                                <label>Course Name*</label>
                                <input
                                    className="input-field"
                                    placeholder="Enter course name"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    required
                                />
                            </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
                            <button type="button" onClick={resetForm} className="btn-secondary" style={{ padding: '8px 16px', border: '1px solid var(--border)', background: 'transparent', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
                            <button type="submit" className="btn-primary">
                                {editingId ? 'Update Course' : 'Save Course'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ background: 'rgba(255, 255, 255, 0.05)', borderBottom: '1px solid var(--glass-border)' }}>
                                <th style={{ padding: '16px 20px' }}>Course Name</th>
                                <th style={{ padding: '16px 20px', textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="2" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading courses...</td>
                                </tr>
                            ) : courses.length === 0 ? (
                                <tr>
                                    <td colSpan="2" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>No courses found.</td>
                                </tr>
                            ) : courses.map(course => (
                                <tr key={course.id} style={{ borderBottom: '1px solid var(--glass-border)', transition: 'background 0.2s' }}>
                                    <td style={{ padding: '16px 20px' }}>
                                        <div style={{ fontWeight: 600 }}>{course.name} {course.status === 'Inactive' && <span style={{ marginLeft: '10px', fontSize: '10px', color: '#dc2626' }}>(Inactive)</span>}</div>
                                    </td>
                                    <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                                        {isAdmin && (
                                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                                                <button
                                                    onClick={() => handleEdit(course)}
                                                    style={{ background: 'none', border: 'none', color: '#4b5563', cursor: 'pointer', padding: '6px' }}
                                                    title="Edit"
                                                >
                                                    <Edit size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(course.id)}
                                                    style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', padding: '6px' }}
                                                    title="Delete"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            <style>
                {`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(-10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .form-group label {
                    display: block;
                    font-size: 13px;
                    font-weight: 500;
                    margin-bottom: 6px;
                    color: var(--text-muted);
                }
                table tr:hover {
                    background: rgba(255, 255, 255, 0.02);
                }
                `}
            </style>
        </Layout>
    );
};

export default Courses;
