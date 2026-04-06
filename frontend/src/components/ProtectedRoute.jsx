import React from 'react';
import { Navigate } from 'react-router-dom';
import { AuthService } from '../services/api';

const ProtectedRoute = ({ children, perm, superAdminOnly }) => {
    const user = AuthService.getCurrentUser();

    if (!user) {
        // Not logged in
        return <Navigate to="/login" replace />;
    }

    if (superAdminOnly && !AuthService.isSuperAdmin()) {
        return <Navigate to="/dashboard" replace />;
    }

    if (perm && !AuthService.hasPerm(perm)) {
        // Logged in but no permission
        return <Navigate to="/leads" replace />; 
    }

    return children;
};

export default ProtectedRoute;
