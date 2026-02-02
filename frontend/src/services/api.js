import axios from "axios";

const API_URL = "http://127.0.0.1:5001/api";

const api = axios.create({
    baseURL: API_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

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
    }
};

const LeadService = {
    getAll: () => api.get("/leads"),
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
    create: (data) => api.post("/entries", data),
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
    getLeadsReport: () => api.get("/reports/leads"),
    getFinancialReport: () => api.get("/reports/financial"),
    getStaffReport: () => api.get("/reports/staff"),
    getAttendanceReport: (params) => api.get("/reports/attendance", { params })
};

export { AuthService, LeadService, StaffService, AccountService, EntryService, RoleService, UserService, FollowUpService, AttendanceService, LeaveService, LeadFeeService, ReportService };
export default api;
