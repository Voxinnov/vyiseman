import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { OrganizationService } from '../services/api';
import PhoneInput from '../components/PhoneInput';
import { Save, Upload, Building2, Phone, Mail, Globe, MapPin, FileText } from 'lucide-react';


const OrganizationSettings = () => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [orgData, setOrgData] = useState({
        name: '',
        address: '',
        contactNumber: '',
        email: '',
        website: '',
        gstNumber: '',
        logo: ''
    });
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState('');
    const [message, setMessage] = useState({ type: '', text: '' });

    useEffect(() => {
        loadOrganization();
    }, []);

    const loadOrganization = async () => {
        try {
            const res = await OrganizationService.get();
            setOrgData(res.data);
            if (res.data.logo) {
                setPreviewUrl(`/api${res.data.logo}`);
            }
        } catch (error) {
            console.error("Error loading organization", error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setOrgData(prev => ({ ...prev, [name]: value }));
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage({ type: '', text: '' });

        const formData = new FormData();
        formData.append('name', orgData.name);
        formData.append('address', orgData.address);
        formData.append('contactNumber', orgData.contactNumber);
        formData.append('email', orgData.email);
        formData.append('website', orgData.website);
        formData.append('gstNumber', orgData.gstNumber);
        if (selectedFile) {
            formData.append('logo', selectedFile);
        }

        try {
            await OrganizationService.update(formData);
            setMessage({ type: 'success', text: 'Organization details updated successfully!' });
            // Reload to get updated logo path
            loadOrganization();
            // Trigger a global update event if needed, or just refresh
            window.location.reload(); 
        } catch (error) {
            setMessage({ type: 'error', text: error.response?.data?.message || 'Update failed' });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <Layout>
                <div style={{ padding: 40, textAlign: 'center' }}>Loading Organization Settings...</div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div style={{ maxWidth: 800, margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                    <h2 style={{ fontSize: 24, fontWeight: 700, color: '#111827', margin: 0 }}>Organization Settings</h2>
                </div>

                {message.text && (
                    <div style={{
                        padding: '12px 16px',
                        borderRadius: 8,
                        marginBottom: 20,
                        backgroundColor: message.type === 'success' ? '#DEF7EC' : '#FDE8E8',
                        color: message.type === 'success' ? '#03543F' : '#9B1C1C',
                        fontSize: 14
                    }}>
                        {message.text}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="card" style={{ padding: 32 }}>
                    <div style={{ display: 'flex', gap: 40, flexWrap: 'wrap' }}>
                        {/* Logo Upload Section */}
                        <div style={{ flex: '0 0 200px', textAlign: 'center' }}>
                            <div style={{
                                width: 200,
                                height: 200,
                                border: '2px dashed #E5E7EB',
                                borderRadius: 12,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                overflow: 'hidden',
                                position: 'relative',
                                backgroundColor: '#F9FAFB',
                                marginBottom: 16
                            }}>
                                {previewUrl ? (
                                    <img src={previewUrl} alt="Logo Preview" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                                ) : (
                                    <Building2 size={64} color="#9CA3AF" />
                                )}
                            </div>
                            <label className="btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                                <Upload size={16} />
                                Upload Logo
                                <input type="file" hidden onChange={handleFileChange} accept="image/*" />
                            </label>
                            <p style={{ fontSize: 12, color: '#6B7280', marginTop: 8 }}>Recommended: Square image, PNG or JPG</p>
                        </div>

                        {/* Details Section */}
                        <div style={{ flex: 1, minWidth: 300 }}>
                            <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
                                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                                    <label className="label" style={{ fontWeight: 600, color: '#374151' }}>Organization Name *</label>
                                    <div style={{ position: 'relative' }}>
                                        <Building2 size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#6B7280' }} />
                                        <input
                                            type="text"
                                            name="name"
                                            className="input"
                                            style={{ paddingLeft: 42, height: 46, borderRadius: 8, border: '1px solid #D1D5DB', transition: 'all 0.2s', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)' }}
                                            value={orgData.name || ''}
                                            onChange={handleInputChange}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label className="label" style={{ fontWeight: 600, color: '#374151' }}>Contact Number</label>
                                    <PhoneInput 
                                        name="contactNumber" 
                                        value={orgData.contactNumber || ''} 
                                        onChange={handleInputChange} 
                                    />
                                </div>


                                <div className="form-group">
                                    <label className="label" style={{ fontWeight: 600, color: '#374151' }}>Email Address</label>
                                    <div style={{ position: 'relative' }}>
                                        <Mail size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#6B7280' }} />
                                        <input
                                            type="email"
                                            name="email"
                                            className="input"
                                            style={{ paddingLeft: 42, height: 46, borderRadius: 8, border: '1px solid #D1D5DB', transition: 'all 0.2s', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)' }}
                                            value={orgData.email || ''}
                                            onChange={handleInputChange}
                                        />
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label className="label" style={{ fontWeight: 600, color: '#374151' }}>Website</label>
                                    <div style={{ position: 'relative' }}>
                                        <Globe size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#6B7280' }} />
                                        <input
                                            type="text"
                                            name="website"
                                            className="input"
                                            style={{ paddingLeft: 42, height: 46, borderRadius: 8, border: '1px solid #D1D5DB', transition: 'all 0.2s', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)' }}
                                            value={orgData.website || ''}
                                            onChange={handleInputChange}
                                            placeholder="https://example.com"
                                        />
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label className="label" style={{ fontWeight: 600, color: '#374151' }}>GST Number (Optional)</label>
                                    <div style={{ position: 'relative' }}>
                                        <FileText size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#6B7280' }} />
                                        <input
                                            type="text"
                                            name="gstNumber"
                                            className="input"
                                            style={{ paddingLeft: 42, height: 46, borderRadius: 8, border: '1px solid #D1D5DB', transition: 'all 0.2s', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)' }}
                                            value={orgData.gstNumber || ''}
                                            onChange={handleInputChange}
                                            placeholder="e.g. 27AADCB2230M1Z2"
                                        />
                                    </div>
                                </div>

                                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                                    <label className="label" style={{ fontWeight: 600, color: '#374151' }}>Office Address</label>
                                    <div style={{ position: 'relative' }}>
                                        <MapPin size={18} style={{ position: 'absolute', left: 14, top: 14, color: '#6B7280' }} />
                                        <textarea
                                            name="address"
                                            className="input"
                                            style={{ paddingLeft: 42, minHeight: 120, paddingTop: 14, borderRadius: 8, border: '1px solid #D1D5DB', transition: 'all 0.2s', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)', resize: 'vertical' }}
                                            value={orgData.address || ''}
                                            onChange={handleInputChange}
                                        ></textarea>
                                    </div>
                                </div>
                            </div>

                            <div style={{ marginTop: 32, display: 'flex', justifyContent: 'flex-end' }}>
                                <button
                                    type="submit"
                                    className="btn-primary"
                                    disabled={saving}
                                    style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 24px' }}
                                >
                                    <Save size={18} />
                                    {saving ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </Layout>
    );
};

export default OrganizationSettings;
