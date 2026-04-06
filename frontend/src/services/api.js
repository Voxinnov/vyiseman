import axios from "axios";

const API_URL = "/api";

const api = axios.create({
    baseURL: API_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 403) {
            const code = error.response.data.code;
            if (code === "SUBSCRIPTION_EXPIRED" || code === "ORG_SUSPENDED") {
                // If the user isn't on login, redirect to a subscription notice page
                if (!window.location.pathname.includes("/login")) {
                    window.location.href = `/subscription-notice?message=${encodeURIComponent(error.response.data.message)}`;
                }
            }
        }
        return Promise.reject(error);
    }
);

api.interceptors.request.use(
    (config) => {
        let user = null;
        try {
            const storedUser = localStorage.getItem("user");
            if (storedUser) {
                user = JSON.parse(storedUser);
            }
        } catch (e) {
            console.error("Error parsing user from local storage", e);
            localStorage.removeItem("user"); // Clear bad data
        }

        if (user && user.accessToken) {
            config.headers["x-access-token"] = user.accessToken;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

const AuthService = {
    login: (email, password) => {
        return api.post("/auth/login", { email, password })
            .then(response => {
                if (response.data.accessToken) {
                    localStorage.setItem("user", JSON.stringify(response.data));
                }
                return response.data;
            });
    },
    logout: () => {
        localStorage.removeItem("user");
    },
    getCurrentUser: () => {
        return JSON.parse(localStorage.getItem("user"));
    },
    isSuperAdmin: () => {
        try {
            const user = JSON.parse(localStorage.getItem("user"));
            return user && user.isSuperAdmin;
        } catch (e) {
            return false;
        }
    },
    hasPerm: (required) => {
        try {
            const user = JSON.parse(localStorage.getItem("user"));
            if (!user) return false;
            if (user.isSuperAdmin) return true; // Super admin has all permissions
            const perms = user.permissions || [];
            const role = user.role?.toLowerCase();
            if (role === 'admin' || (Array.isArray(perms) && perms.includes('*'))) return true;
            if (!required) return true;
            return Array.isArray(perms) && perms.includes(required);
        } catch (e) {
            return false;
        }
    }
};

const SuperAdminService = {
    getOrganizations: () => api.get("/superadmin/organizations"),
    createOrganization: (data) => api.post("/superadmin/organizations", data),
    updateOrganization: (id, data) => api.put(`/superadmin/organizations/${id}`, data),
    deleteOrganization: (id) => api.delete(`/superadmin/organizations/${id}`),
    
    getUsers: () => api.get("/superadmin/users"),
    createUser: (data) => api.post("/superadmin/users", data),
    getRoles: () => api.get("/superadmin/roles"),
    getPayments: () => api.get("/superadmin/billing/payments"),
    recordPayment: (data) => api.post("/superadmin/billing/payments", data)
};

const LeadService = {
    getAll: () => api.get("/leads"),
    getStudents: () => api.get("/leads/students"),
    get: (id) => api.get(`/leads/${id}`),
    create: (data) => api.post("/leads", data),
    update: (id, data) => api.put(`/leads/${id}`, data),
    delete: (id) => api.delete(`/leads/${id}`),
};

const StaffService = {
    getAll: () => api.get("/staff"),
    create: (data) => api.post("/staff", data),
};

const AccountService = {
    getAll: () => api.get("/accounts"),
    getSummary: () => api.get("/accounts/summary"),
    create: (data) => api.post("/accounts", data),
    delete: (id) => api.delete(`/accounts/${id}`),
};

const EntryService = {
    getAll: () => api.get("/entries"),
    create: (formData) => api.post("/entries", formData, {
        headers: { "Content-Type": "multipart/form-data" }
    }),
    sendOtp: (data) => api.post("/entries/send-otp", data),
    verifyOtp: (data) => api.post("/entries/verify-otp", data),
};

const RoleService = {
    getAll: () => api.get("/roles"),
    get: (id) => api.get(`/roles/${id}`),
    create: (data) => api.post("/roles", data),
    update: (id, data) => api.put(`/roles/${id}`, data),
    delete: (id) => api.delete(`/roles/${id}`),
    getPermissions: () => api.get("/roles/permissions")
};

const UserService = {
    getAll: () => api.get("/users"),
    get: (id) => api.get(`/users/${id}`),
    create: (data) => api.post("/auth/register", data),
    update: (id, data) => api.put(`/users/${id}`, data),
    delete: (id) => api.delete(`/users/${id}`)
};


const FollowUpService = {
    create: (data) => api.post("/followups", data),
    getByLead: (leadId) => api.get(`/leads/${leadId}/followups`)
};

const AttendanceService = {
    action: (data) => api.post("/attendance/action", data),
    getToday: () => api.get("/attendance/today"),
    getMyHistory: (month, year) => api.get("/attendance/my-history", { params: { month, year } }),
    getAll: (params) => api.get("/attendance/all", { params })
};

const LeaveService = {
    create: (data) => api.post("/leaves", data),
    getAll: () => api.get("/leaves"),
    updateStatus: (id, status) => api.put(`/leaves/${id}`, { status })
};

const LeadFeeService = {
    getDetails: (leadId) => api.get(`/lead-fee/${leadId}`),
    updateTotalFee: (leadId, data) => api.post(`/lead-fee/${leadId}/update`, data),
    addPayment: (leadId, data) => api.post(`/lead-fee/${leadId}/payment`, data),
    deletePayment: (id) => api.delete(`/lead-fee/payment/${id}`)
};

const ReportService = {
    getSummary: () => api.get("/reports/summary"),
    getLeadsReport: (params) => api.get("/reports/leads", { params }),
    getFinancialReport: () => api.get("/reports/financial"),
    getStaffReport: (params) => api.get("/reports/staff", { params }),
    getAttendanceReport: (params) => api.get("/reports/attendance", { params }),
    getStaffLeaveReport: (params) => api.get("/reports/staff-leave", { params }),
    getStaffPerformanceReport: (params) => api.get("/reports/staff-performance", { params }),
    getAccountsOverview: () => api.get("/reports/accounts-overview")
};

const LedgerService = {
    getAll: () => api.get("/ledgers"),
    get: (id) => api.get(`/ledgers/${id}`),
    create: (data) => api.post("/ledgers", data),
    update: (id, data) => api.put(`/ledgers/${id}`, data),
    getStatement: (id) => api.get(`/ledgers/${id}/statement`),
    sendEditOtp: (data) => api.post("/ledgers/send-edit-otp", data)
};

const JournalService = {
    getAll: () => api.get("/journal"),
    getNextVoucher: (type) => api.get("/journal/next-voucher", { params: { type } }),
    getDayBook: (fromDate, toDate) => {
        if (!toDate) return api.get("/daybook", { params: { date: fromDate } });
        return api.get("/daybook", { params: { fromDate, toDate } });
    },
    getAllWithFees: (from, to) => api.get("/daybook/all", { params: { from, to } }),
    create: (data) => api.post("/journal", data),
    get: (id) => api.get(`/journal/${id}`),
    delete: (id) => api.delete(`/journal/${id}`)
};

const BankService = {
    getAll: () => api.get("/banks"),
    get: (id) => api.get(`/banks/${id}`),
    create: (data) => api.post("/banks", data),
    update: (id, data) => api.put(`/banks/${id}`, data),
    delete: (id) => api.delete(`/banks/${id}`),
    sendEditOtp: (data) => api.post("/banks/send-edit-otp", data)
};

const ChatService = {
    getUsers: () => api.get("/chat/users"),
    getHistory: (userId) => api.get(`/chat/history/${userId}`),
    sendMessage: (data) => api.post("/chat/send", data, {
        headers: { "Content-Type": "multipart/form-data" }
    }),

    markRead: (senderId) => api.put(`/chat/read/${senderId}`),
    getGroups: () => api.get("/chat/groups"),
    createGroup: (data) => api.post("/chat/groups", data),
    getGroupHistory: (groupId) => api.get(`/chat/groups/${groupId}/history`),
    sendGroupMessage: (data) => api.post("/chat/groups/send", data, {
        headers: { "Content-Type": "multipart/form-data" }
    })

};

const CourseService = {
    getAll: () => api.get("/courses"),
    get: (id) => api.get(`/courses/${id}`),
    create: (data) => api.post("/courses", data),
    update: (id, data) => api.put(`/courses/${id}`, data),
    delete: (id) => api.delete(`/courses/${id}`)
};

const OrganizationService = {
    get: () => api.get("/organization"),
    getPublic: () => api.get("/organization/public"),
    update: (formData) => api.put("/organization", formData, {
        headers: { "Content-Type": "multipart/form-data" }
    })
};

const StatusService = {
    getAll: () => api.get("/statuses"),
    get: (id) => api.get(`/statuses/${id}`),
    create: (data) => api.post("/statuses", data),
    update: (id, data) => api.put(`/statuses/${id}`, data),
    delete: (id) => api.delete(`/statuses/${id}`)
};

export {
    AuthService,
    LeadService,
    StaffService,
    AccountService,
    EntryService,
    RoleService,
    UserService,
    FollowUpService,
    AttendanceService,
    LeaveService,
    LeadFeeService,
    ReportService,
    LedgerService,
    JournalService,
    BankService,
    ChatService,
    OrganizationService,
    CourseService,
    StatusService,
    SuperAdminService
};
export default api;
