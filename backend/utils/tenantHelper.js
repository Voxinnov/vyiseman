const addTenantFilter = (req, whereClause = {}) => {
    // Super admins can potentially bypass filters if isGlobal parameter is provided
    // For now, always filter by organizationId
    return {
        ...whereClause,
        organizationId: req.organizationId
    };
};

const injectTenant = (req, payload = {}) => {
    return {
        ...payload,
        organizationId: req.organizationId
    };
};

module.exports = {
    addTenantFilter,
    injectTenant
};
