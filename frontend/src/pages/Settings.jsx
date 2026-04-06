import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { RoleService, UserService, AuthService } from '../services/api';
import { Edit, Trash2, Shield, User, Check, X, Plus } from 'lucide-react';

const Settings = () => {
    const currentUser = AuthService.getCurrentUser() || {};
    const perms = currentUser.permissions || [];
    const isAdmin = currentUser.role === 'admin' || (Array.isArray(perms) && perms.includes('*'));

    const hasPerm = (p) => isAdmin || (Array.isArray(perms) && perms.includes(p));

    const canManageRoles = hasPerm('roles_manage');
    const canManageUsers = hasPerm('users_view') || hasPerm('users_create') || hasPerm('users_edit') || hasPerm('users_delete');

    const [activeTab, setActiveTab] = useState(canManageRoles ? 'roles' : 'users');
    const [roles, setRoles] = useState([]);
    const [users, setUsers] = useState([]);
    const [permissionsList, setPermissionsList] = useState([]);
    const [loading, setLoading] = useState(true);

    // Modal States
    const [showRoleModal, setShowRoleModal] = useState(false);
    const [editingRole, setEditingRole] = useState(null);
    const [roleForm, setRoleForm] = useState({ name: '', description: '', permissions: [] });

    const [showUserModal, setShowUserModal] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [userForm, setUserForm] = useState({ name: '', email: '', roleId: '', isActive: true });

    useEffect(() => {
        if (!canManageRoles && !canManageUsers) {
            // No access at all, maybe redirect? For now just load what we can.
        }
        loadData();
    }, [canManageRoles, canManageUsers]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [rolesRes, usersRes, permsRes] = await Promise.all([
                RoleService.getAll().catch(e => ({ data: [] })),
                UserService.getAll().catch(e => ({ data: [] })),
                RoleService.getPermissions().catch(e => ({ data: [] }))
            ]);
            setRoles(rolesRes.data);
            setUsers(usersRes.data);
            setPermissionsList(permsRes.data);
        } catch (error) {
            console.error("Error loading settings data", error);
        } finally {
            setLoading(false);
        }
    };

    // Role Management Handlers
    const handleAddRole = () => {
        setEditingRole(null);
        setRoleForm({ name: '', description: '', permissions: [] });
        setShowRoleModal(true);
    };

    const handleEditRole = (role) => {
        setEditingRole(role);
        // Ensure permissions is array
        let perms = role.permissions;
        if (typeof perms === 'string') {
            try { perms = JSON.parse(perms); } catch (e) { perms = []; }
        }
        setRoleForm({ name: role.name, description: role.description, permissions: perms || [] });
        setShowRoleModal(true);
    };

    const handleSaveRole = async (e) => {
        e.preventDefault();
        try {
            if (editingRole) {
                await RoleService.update(editingRole.id, roleForm);
            } else {
                await RoleService.create(roleForm);
            }
            setShowRoleModal(false);
            loadData();
        } catch (error) {
            alert("Error saving role: " + (error.response?.data?.message || error.message));
        }
    };

    const handleDeleteRole = async (id) => {
        if (!window.confirm("Are you sure? This might affect users assigned to this role.")) return;
        try {
            await RoleService.delete(id);
            loadData();
        } catch (error) {
            alert("Error deleting role: " + (error.response?.data?.message || error.message));
        }
    };

    const togglePermission = (key) => {
        setRoleForm(prev => {
            const perms = prev.permissions.includes(key)
                ? prev.permissions.filter(p => p !== key)
                : [...prev.permissions, key];
            return { ...prev, permissions: perms };
        });
    };

    // User Management Handlers
    const handleAddUser = () => {
        setEditingUser(null);
        setUserForm({
            name: '',
            email: '',
            roleId: '',
            isActive: true,
            password: ''
        });
        setShowUserModal(true);
    };

    const handleEditUser = (user) => {
        setEditingUser(user);
        setUserForm({
            name: user.name,
            email: user.email,
            roleId: user.user_role?.id || '', // Use roleId from relation
            isActive: user.isActive,
            password: '' // Reset password field
        });
        setShowUserModal(true);
    };

    const groupPermissions = (list) => {
        const groups = {
            'Lead Management': [],
            'Student Management': [],
            'Chat Feature': [],
            'In-Out Register': [],
            'Attendance & Leaves': [],
            'Accounts (Vouchers, Ledgers)': [],
            'Reports & Analytics': [],
            'Administration / System': []
        };

        if (!Array.isArray(list)) return groups;

        list.forEach(perm => {
            const key = perm.key;
            if (key.startsWith('leads_')) groups['Lead Management'].push(perm);
            else if (key.startsWith('students_')) groups['Student Management'].push(perm);
            else if (key === 'chat_view') groups['Chat Feature'].push(perm);
            else if (key.startsWith('inout_')) groups['In-Out Register'].push(perm);
            else if (key.startsWith('attendance_') || key.startsWith('leaves_')) groups['Attendance & Leaves'].push(perm);
            else if (key.startsWith('accounts_')) groups['Accounts (Vouchers, Ledgers)'].push(perm);
            else if (key.startsWith('reports_')) groups['Reports & Analytics'].push(perm);
            else if (key.includes('role') || key.includes('user') || key.startsWith('banks_') || key.startsWith('cash_')) groups['Administration / System'].push(perm);
            else groups['Administration / System'].push(perm);
        });

        return groups;
    };

    const groupedPermissions = groupPermissions(permissionsList);

    const handleSaveUser = async (e) => {
        e.preventDefault();
        try {
            if (editingUser) {
                await UserService.update(editingUser.id, userForm);
            } else {
                await UserService.create(userForm);
            }
            setShowUserModal(false);
            loadData();
        } catch (error) {
            alert("Error saving user: " + (error.response?.data?.message || error.message));
        }
    };

    const handleDeleteUser = async (id) => {
        if (!window.confirm("Are you sure you want to delete this user?")) return;
        try {
            await UserService.delete(id);
            loadData();
        } catch (error) {
            alert("Error deleting user: " + (error.response?.data?.message || error.message));
        }
    };

    if (loading) return <Layout><div>Loading...</div></Layout>;

    return (
        <Layout>
            <div style={{ padding: '20px' }}>
                <h2 style={{ marginBottom: 20 }}>Role & User Management</h2>

                <div style={{ display: 'flex', gap: 20, borderBottom: '1px solid #ddd', marginBottom: 20 }}>
                    {canManageRoles && (
                        <button
                            style={{ padding: '10px 20px', background: 'none', border: 'none', borderBottom: activeTab === 'roles' ? '2px solid var(--primary)' : 'none', fontWeight: activeTab === 'roles' ? 600 : 400, cursor: 'pointer' }}
                            onClick={() => setActiveTab('roles')}
                        >
                            Role Management
                        </button>
                    )}
                    {canManageUsers && (
                        <button
                            style={{ padding: '10px 20px', background: 'none', border: 'none', borderBottom: activeTab === 'users' ? '2px solid var(--primary)' : 'none', fontWeight: activeTab === 'users' ? 600 : 400, cursor: 'pointer' }}
                            onClick={() => setActiveTab('users')}
                        >
                            User Management
                        </button>
                    )}
                </div>

                {activeTab === 'roles' && (
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 15 }}>
                            <button className="btn-primary" onClick={handleAddRole} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                <Plus size={16} /> Add Role
                            </button>
                        </div>
                        <div className="glass-panel">
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ background: 'rgba(0,0,0,0.02)', textAlign: 'left' }}>
                                        <th style={{ padding: 15 }}>Role Name</th>
                                        <th style={{ padding: 15 }}>Description</th>
                                        <th style={{ padding: 15 }}>Permissions</th>
                                        <th style={{ padding: 15 }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {roles.map(role => (
                                        <tr key={role.id} style={{ borderBottom: '1px solid #eee' }}>
                                            <td style={{ padding: 15, fontWeight: 500 }}>{role.name}</td>
                                            <td style={{ padding: 15, color: '#666' }}>{role.description}</td>
                                            <td style={{ padding: 15 }}>
                                                <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: 4, fontSize: 12 }}>
                                                    {Array.isArray(role.permissions) ? (role.permissions.includes('*') ? 'ALL ACCESS' : `${role.permissions.length} Permissions`) : '0'}
                                                </span>
                                            </td>
                                            <td style={{ padding: 15 }}>
                                                <button onClick={() => handleEditRole(role)} style={{ marginRight: 10, background: 'none', border: 'none', cursor: 'pointer', color: '#3b82f6' }}><Edit size={16} /></button>
                                                <button onClick={() => handleDeleteRole(role.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}><Trash2 size={16} /></button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === 'users' && (
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 15 }}>
                            {(hasPerm('users_create') || hasPerm('users_manage')) && (
                                <button className="btn-primary" onClick={handleAddUser} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                    <Plus size={16} /> Add User
                                </button>
                            )}
                        </div>
                        <div className="glass-panel">
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ background: 'rgba(0,0,0,0.02)', textAlign: 'left' }}>
                                        <th style={{ padding: 15 }}>User</th>
                                        <th style={{ padding: 15 }}>Email</th>
                                        <th style={{ padding: 15 }}>Role</th>
                                        <th style={{ padding: 15 }}>Status</th>
                                        <th style={{ padding: 15 }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map(user => (
                                        <tr key={user.id} style={{ borderBottom: '1px solid #eee' }}>
                                            <td style={{ padding: 15, fontWeight: 500 }}>{user.name}</td>
                                            <td style={{ padding: 15, color: '#666' }}>{user.email}</td>
                                            <td style={{ padding: 15 }}>
                                                {user.user_role ? (
                                                    <span style={{ background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>{user.user_role.name}</span>
                                                ) : (
                                                    <span style={{ background: '#f3f4f6', color: '#666', padding: '2px 8px', borderRadius: 4, fontSize: 12 }}>{user.role} (Legacy)</span>
                                                )}
                                            </td>
                                            <td style={{ padding: 15 }}>
                                                {user.isActive ? <span style={{ color: 'green' }}>Active</span> : <span style={{ color: 'red' }}>Inactive</span>}
                                            </td>
                                            <td style={{ padding: 15 }}>
                                                {hasPerm('users_edit') && (
                                                    <button onClick={() => handleEditUser(user)} style={{ marginRight: 10, background: 'none', border: 'none', cursor: 'pointer', color: '#3b82f6' }}><Edit size={16} /></button>
                                                )}
                                                {hasPerm('users_delete') && (
                                                    <button onClick={() => handleDeleteUser(user.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}><Trash2 size={16} /></button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Role Modal */}
                {showRoleModal && (
                    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                        <div style={{ background: 'white', padding: 25, borderRadius: 8, width: 500, maxHeight: '90vh', overflowY: 'auto' }}>
                            <h3>{editingRole ? 'Edit Role' : 'Add Role'}</h3>
                            <form onSubmit={handleSaveRole}>
                                <div style={{ marginBottom: 15 }}>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 5 }}>Role Name</label>
                                    <input className="input-field" value={roleForm.name} onChange={e => setRoleForm({ ...roleForm, name: e.target.value })} required />
                                </div>
                                <div style={{ marginBottom: 15 }}>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 5 }}>Description</label>
                                    <input className="input-field" value={roleForm.description} onChange={e => setRoleForm({ ...roleForm, description: e.target.value })} />
                                </div>
                                <div style={{ marginBottom: 15 }}>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 8, fontWeight: 600, color: '#475569' }}>Permissions Access</label>
                                    <div style={{ maxHeight: 400, overflowY: 'auto', border: '1px solid #e2e8f0', padding: 15, borderRadius: 8, background: '#f8fafc' }}>
                                        {Object.entries(groupedPermissions).map(([groupName, perms]) => (
                                            perms.length > 0 && (
                                                <div key={groupName} style={{ marginBottom: 20 }}>
                                                    <h4 style={{ fontSize: 13, color: 'var(--primary)', marginBottom: 10, borderBottom: '1px solid #f0f0f0', paddingBottom: 5 }}>{groupName}</h4>
                                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 15px' }}>
                                                        {perms.map(perm => (
                                                            <label key={perm.key} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                                                                <input
                                                                    type="checkbox"
                                                                    checked={roleForm.permissions.includes(perm.key) || roleForm.permissions.includes('*')}
                                                                    onChange={() => togglePermission(perm.key)}
                                                                    disabled={roleForm.permissions.includes('*')}
                                                                />
                                                                {perm.label}
                                                            </label>
                                                        ))}
                                                    </div>
                                                </div>
                                            )
                                        ))}
                                    </div>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginTop: 10, fontWeight: 600 }}>
                                        <input
                                            type="checkbox"
                                            checked={roleForm.permissions.includes('*')}
                                            onChange={() => togglePermission('*')}
                                        />
                                        Administrator (Grant All Access)
                                    </label>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                                    <button type="button" onClick={() => setShowRoleModal(false)} style={{ padding: '8px 16px', border: '1px solid #ddd', background: 'none', borderRadius: 4, cursor: 'pointer' }}>Cancel</button>
                                    <button type="submit" className="btn-primary">Save Role</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* User Modal */}
                {showUserModal && (
                    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                        <div style={{ background: 'white', padding: 25, borderRadius: 8, width: 400 }}>
                            <h3>{editingUser ? 'Edit User' : 'Add User'}</h3>
                            <form onSubmit={handleSaveUser}>
                                <div style={{ marginBottom: 15 }}>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 5 }}>Name</label>
                                    <input className="input-field" value={userForm.name} onChange={e => setUserForm({ ...userForm, name: e.target.value })} required={!editingUser} disabled={!!editingUser} />
                                </div>
                                <div style={{ marginBottom: 15 }}>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 5 }}>Email</label>
                                    <input className="input-field" type="email" value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })} required disabled={!!editingUser} />
                                </div>
                                <div style={{ marginBottom: 15 }}>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 5 }}>Role</label>
                                    <select className="input-field" value={userForm.roleId} onChange={e => setUserForm({ ...userForm, roleId: e.target.value })} required>
                                        <option value="">Select Role</option>
                                        {roles.map(r => (
                                            <option key={r.id} value={r.id}>{r.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div style={{ marginBottom: 15 }}>
                                    <label style={{ display: 'block', fontSize: 13, marginBottom: 5 }}>{editingUser ? 'New Password (Optional)' : 'Password'}</label>
                                    <input
                                        type="password"
                                        className="input-field"
                                        value={userForm.password}
                                        onChange={e => setUserForm({ ...userForm, password: e.target.value })}
                                        placeholder={editingUser ? "Leave blank to keep current" : "Enter password"}
                                        required={!editingUser}
                                    />
                                </div>
                                <div style={{ marginBottom: 15 }}>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                        <input type="checkbox" checked={userForm.isActive} onChange={e => setUserForm({ ...userForm, isActive: e.target.checked })} />
                                        Active Account
                                    </label>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                                    <button type="button" onClick={() => setShowUserModal(false)} style={{ padding: '8px 16px', border: '1px solid #ddd', background: 'none', borderRadius: 4, cursor: 'pointer' }}>Cancel</button>
                                    <button type="submit" className="btn-primary">{editingUser ? 'Update User' : 'Create User'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
};

export default Settings;
