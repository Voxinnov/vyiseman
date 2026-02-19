const db = require("../models");
const Role = db.Role;

const PERMISSIONS = [
    { key: "dashboard_view", label: "View Dashboard" },
    { key: "leads_view", label: "View Leads" },
    { key: "leads_create", label: "Create Leads" },
    { key: "leads_edit", label: "Edit Leads" },
    { key: "leads_delete", label: "Delete Leads" },
    { key: "staff_view", label: "View Staff" },
    { key: "staff_create", label: "Create Staff" },
    { key: "staff_edit", label: "Edit Staff" },
    { key: "staff_delete", label: "Delete Staff" },
    { key: "attendance_view", label: "View Attendance" },
    { key: "attendance_manage", label: "Manage Attendance" },
    { key: "accounts_view", label: "View Accounts" },

    { key: "accounts_manage", label: "Manage Accounts" },
    { key: "roles_manage", label: "Manage Roles" },
    { key: "users_view", label: "View Users" },
    { key: "users_create", label: "Create Users" },
    { key: "users_edit", label: "Edit Users" },
    { key: "users_delete", label: "Delete Users" }
];

exports.getPermissions = (req, res) => {
    res.send(PERMISSIONS);
};

exports.create = (req, res) => {
    if (!req.body.name) {
        return res.status(400).send({ message: "Content can not be empty!" });
    }

    const role = {
        name: req.body.name,
        description: req.body.description,
        permissions: req.body.permissions || []
    };

    Role.create(role)
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message || "Some error occurred while creating the Role." }));
};

exports.findAll = (req, res) => {
    Role.findAll()
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message || "Some error occurred while retrieving roles." }));
};

exports.findOne = (req, res) => {
    const id = req.params.id;
    Role.findByPk(id)
        .then(data => {
            if (data) res.send(data);
            else res.status(404).send({ message: `Cannot find Role with id=${id}.` });
        })
        .catch(err => res.status(500).send({ message: "Error retrieving Role with id=" + id }));
};

exports.update = (req, res) => {
    const id = req.params.id;
    Role.update(req.body, { where: { id: id } })
        .then(num => {
            if (num == 1) res.send({ message: "Role was updated successfully." });
            else res.send({ message: `Cannot update Role with id=${id}. Maybe Role was not found or req.body is empty!` });
        })
        .catch(err => res.status(500).send({ message: "Error updating Role with id=" + id }));
};

exports.delete = (req, res) => {
    const id = req.params.id;
    Role.destroy({ where: { id: id } })
        .then(num => {
            if (num == 1) res.send({ message: "Role was deleted successfully!" });
            else res.send({ message: `Cannot delete Role with id=${id}. Maybe Role was not found!` });
        })
        .catch(err => res.status(500).send({ message: "Could not delete Role with id=" + id }));
};
