const db = require("../models");
const User = db.User;
const Role = db.Role;
const bcrypt = require("bcryptjs");

exports.findAll = (req, res) => {
    User.findAll({
        where: { organizationId: req.organizationId },
        attributes: { exclude: ['password'] },
        include: [{
            model: Role,
            as: "user_role",
            attributes: ['id', 'name', 'permissions']
        }]
    })
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message }));
};

exports.findOne = (req, res) => {
    const id = req.params.id;
    User.findOne({
        where: { id: id, organizationId: req.organizationId },
        attributes: { exclude: ['password'] },
        include: [{
            model: Role,
            as: "user_role"
        }]
    })
        .then(data => {
            if (data) res.send(data);
            else res.status(404).send({ message: "User not found" });
        })
        .catch(err => res.status(500).send({ message: err.message }));
};

exports.update = async (req, res) => {
    const id = req.params.id;
    const { name, email, roleId, password, isActive } = req.body;

    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (roleId) updateData.roleId = roleId;
    if (isActive !== undefined) updateData.isActive = isActive;

    if (password) {
        updateData.password = await bcrypt.hash(password, 8);
    }

    User.update(updateData, { where: { id: id, organizationId: req.organizationId } })
        .then(num => {
            if (num == 1) res.send({ message: "User updated successfully." });
            else res.send({ message: "Cannot update User. Maybe User not found or req.body is empty!" });
        })
        .catch(err => res.status(500).send({ message: "Error updating User with id=" + id }));
};

exports.delete = (req, res) => {
    const id = req.params.id;
    if (req.userId == id) { // Access logic from authJwt middleware usually puts userId in req
        return res.status(400).send({ message: "Cannot delete yourself!" });
    }

    User.destroy({ where: { id: id, organizationId: req.organizationId } })
        .then(num => {
            if (num == 1) res.send({ message: "User deleted successfully!" });
            else res.send({ message: "Cannot delete User. Maybe User not found!" });
        })
        .catch(err => res.status(500).send({ message: "Could not delete User with id=" + id }));
};
