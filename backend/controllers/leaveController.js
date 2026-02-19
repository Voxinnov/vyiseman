const db = require("../models");
const Leave = db.Leave;
const User = db.User;

exports.create = (req, res) => {
    if (!req.body.type || !req.body.startDate || !req.body.endDate) {
        return res.status(400).send({ message: "Content can not be empty!" });
    }

    const leave = {
        userId: req.userId,
        type: req.body.type,
        duration: req.body.duration || 'Full Day',
        startDate: req.body.startDate,
        endDate: req.body.endDate,
        reason: req.body.reason
    };

    Leave.create(leave)
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message }));
};

exports.findAll = (req, res) => {
    User.findByPk(req.userId, { include: ["user_role"] }).then(user => {
        let isAdmin = false;
        // Check for admin role or specific permission if implemented
        if (user && user.user_role && (user.user_role.name === 'admin' || user.user_role.name === 'Manager')) isAdmin = true;

        const where = isAdmin ? {} : { userId: req.userId };

        Leave.findAll({
            where: where,
            include: [{ model: User, as: "user", attributes: ["name", "email"] }],
            order: [['createdAt', 'DESC']]
        })
            .then(data => res.send(data))
            .catch(err => res.status(500).send({ message: err.message }));
    });
};

exports.updateStatus = (req, res) => {
    const id = req.params.id;
    Leave.update(req.body, { where: { id: id } })
        .then(num => {
            if (num == 1) res.send({ message: "Leave updated successfully." });
            else res.send({ message: `Cannot update Leave with id=${id}.` });
        })
        .catch(err => res.status(500).send({ message: "Error updating Leave." }));
};
