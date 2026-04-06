const db = require("../models");
const Role = db.Role;

const PERMISSIONS = [
    { key: "dashboard_view", label: "View Dashboard" },
    
    // Lead
    { key: "leads_view", label: "View Leads" },
    { key: "leads_create", label: "Add New Lead" },
    { key: "leads_edit", label: "Edit Lead" },
    { key: "leads_delete", label: "Delete Lead" },
    { key: "leads_contact", label: "Call & WhatsApp" },
    { key: "leads_followup", label: "Follow up History" },
    { key: "leads_fees", label: "Fee Management" },
    { key: "leads_college_fees", label: "College Fee Management" },
    { key: "leads_status", label: "Lead Status" },
    { key: "leads_search", label: "Search (Leads)" },
    { key: "leads_filter", label: "Filter (Leads)" },
    { key: "leads_telecaller_incentive", label: "Telecaller Incentive" },
    { key: "leads_assigned_staff", label: "Assigned Staff" },
    { key: "leads_view_self", label: "View self lead only" },

    // Student
    { key: "students_view", label: "View Students" },
    { key: "students_search", label: "Search (Students)" },
    { key: "students_filter", label: "Filter (Students)" },
    { key: "students_export", label: "Download Excel & PDF" },

    // Chat
    { key: "chat_view", label: "Access Chat" },

    // In-Out Register
    { key: "inout_view", label: "View In-Out Register" },
    { key: "inout_in", label: "In Entry" },
    { key: "inout_out", label: "Out Entry" },

    // Attendance & Leaves
    { key: "attendance_my_history", label: "My History (Attendance)" },
    { key: "leaves_apply", label: "Apply Leave" },
    { key: "leaves_approve", label: "Leave Approval" },
    { key: "attendance_all", label: "All Staff Attendance (Daily)" },

    // Accounts
    { key: "accounts_vouchers_view", label: "Vouchers View All" },
    { key: "accounts_vouchers_create", label: "Vouchers Create" },
    { key: "accounts_vouchers_edit", label: "Vouchers Edit" },
    { key: "accounts_vouchers_delete", label: "Vouchers Delete" },
    { key: "accounts_daybook_view", label: "Day Book View" },
    { key: "accounts_daybook_filter", label: "Day Book Filter" },
    { key: "accounts_ledger_create", label: "Create Ledger" },
    { key: "accounts_ledger_statement", label: "View Ledger Statement" },
    { key: "accounts_ledger_delete", label: "Delete Ledger" },
    { key: "accounts_print", label: "Print (Accounts)" },
    { key: "accounts_export", label: "Export (Accounts)" },

    // Report
    { key: "reports_overview_view", label: "Reports Overview" },
    { key: "reports_leads_view", label: "Leads Report View" },
    { key: "reports_leads_filter", label: "Leads Report Filter" },
    { key: "reports_leads_export", label: "Leads Report Export" },
    { key: "reports_financial_view", label: "Financial Report View" },
    { key: "reports_financial_filter", label: "Financial Report Filter" },
    { key: "reports_financial_export", label: "Financial Report Export" },
    { key: "reports_staff_list", label: "Staff Report - Staff List" },
    { key: "reports_staff_leaves", label: "Staff Report - Leave Report" },
    { key: "reports_staff_performance", label: "Staff Report - Performance" },
    { key: "reports_staff_export", label: "Staff Report - Export" },
    { key: "reports_attendance_view", label: "Attendance Report View" },
    { key: "reports_attendance_filter", label: "Attendance Report Filter" },
    { key: "reports_attendance_export", label: "Attendance Report Export" },

    // Administration
    { key: "roles_manage", label: "Role Management" },
    { key: "roles_add", label: "Add Role" },
    { key: "users_view", label: "User Management" },
    { key: "users_create", label: "Add User" },
    { key: "users_edit", label: "Edit User" },
    { key: "users_delete", label: "Delete User" },
    { key: "banks_view", label: "Banks - View" },
    { key: "banks_add", label: "Banks - Add" },
    { key: "banks_edit", label: "Banks - Edit" },
    { key: "banks_delete", label: "Banks - Delete" },
    { key: "cash_view", label: "Cash - View" },
    { key: "cash_add", label: "Cash - Add" },
    { key: "cash_edit", label: "Cash - Edit" },
    { key: "cash_delete", label: "Cash - Delete" },
    { key: "courses_view", label: "Courses View" }
];

exports.getPermissions = (req, res) => {
    res.send(PERMISSIONS);
};

exports.create = async (req, res) => {
    try {
        if (!req.body.name) {
            return res.status(400).send({ message: "Role Name is required" });
        }

        // Check if role name already exists for this organization
        const existing = await Role.findOne({
            where: {
                name: req.body.name,
                organizationId: req.organizationId
            }
        });

        if (existing) {
            return res.status(400).send({ message: `A role named '${req.body.name}' already exists in your organization.` });
        }

        const role = {
            name: req.body.name,
            description: req.body.description,
            permissions: req.body.permissions || [],
            organizationId: req.organizationId
        };

        const data = await Role.create(role);
        res.send(data);
    } catch (err) {
        console.error("Save Role Error:", err);
        const msg = err.errors ? err.errors.map(e => e.message).join(", ") : err.message;
        res.status(500).send({ message: msg || "Some error occurred while creating the Role." });
    }
};

exports.findAll = (req, res) => {
    // Determine which roles to show based on the user's context
    let condition = {};

    if (req.isSuperAdmin) {
        // Superadmins see roles for their own org OR global roles if not tied to an org
        condition = {
            [db.Sequelize.Op.or]: [
                { organizationId: req.organizationId || null },
                { organizationId: null }
            ]
        };
    } else if (req.organizationId) {
        // Vendor staff see only their organization's roles
        condition = { organizationId: req.organizationId };
    } else {
        // Fallback: If no organizationId is found and not a superadmin, show nothing
        return res.send([]);
    }

    Role.findAll({
        where: condition,
        order: [['name', 'ASC']]
    })
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message || "Some error occurred while retrieving roles." }));
};

exports.findOne = (req, res) => {
    const id = req.params.id;
    Role.findOne({ where: { id: id, organizationId: req.organizationId } })
        .then(data => {
            if (data) res.send(data);
            else res.status(404).send({ message: `Cannot find Role with id=${id}.` });
        })
        .catch(err => res.status(500).send({ message: "Error retrieving Role with id=" + id }));
};

exports.update = (req, res) => {
    const id = req.params.id;
    Role.update(req.body, { where: { id: id, organizationId: req.organizationId } })
        .then(num => {
            if (num == 1) res.send({ message: "Role was updated successfully." });
            else res.send({ message: `Cannot update Role with id=${id}. Maybe Role was not found or req.body is empty!` });
        })
        .catch(err => res.status(500).send({ message: "Error updating Role with id=" + id }));
};

exports.delete = (req, res) => {
    const id = req.params.id;
    Role.destroy({ where: { id: id, organizationId: req.organizationId } })
        .then(num => {
            if (num == 1) res.send({ message: "Role was deleted successfully!" });
            else res.send({ message: `Cannot delete Role with id=${id}. Maybe Role was not found!` });
        })
        .catch(err => res.status(500).send({ message: "Could not delete Role with id=" + id }));
};
