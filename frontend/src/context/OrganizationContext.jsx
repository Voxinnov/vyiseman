import React, { createContext, useState, useEffect, useContext } from 'react';
import { OrganizationService } from '../services/api';

const OrganizationContext = createContext();

export const OrganizationProvider = ({ children }) => {
    const [organization, setOrganization] = useState(null);
    const [loading, setLoading] = useState(true);

    const refreshOrganization = async () => {
        try {
            const res = await OrganizationService.get();
            setOrganization(res.data);
        } catch (error) {
            console.error("Error loading organization in Context", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        refreshOrganization();
    }, []);

    return (
        <OrganizationContext.Provider value={{ organization, loading, refreshOrganization }}>
            {children}
        </OrganizationContext.Provider>
    );
};

export const useOrganization = () => {
    const context = useContext(OrganizationContext);
    if (!context) {
        throw new Error('useOrganization must be used within an OrganizationProvider');
    }
    return context;
};
