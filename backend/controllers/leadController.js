const db = require('../models');
const Lead = db.Lead;

exports.create = (req, res) => {
    Lead.create(req.body)
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message }));
};

exports.findAll = (req, res) => {
    Lead.findAll({
        order: [['id', 'DESC']],
        include: [{ model: db.User, as: 'assignee', attributes: ['id', 'name'] }]
    })
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message }));
};

exports.findOne = (req, res) => {
    const id = req.params.id;
    Lead.findByPk(id, {
        include: [{ model: db.User, as: 'assignee', attributes: ['id', 'name'] }]
    })
        .then(data => {
            if (data) res.send(data);
            else res.status(404).send({ message: `Cannot find Lead with id=${id}.` });
        })
        .catch(err => res.status(500).send({ message: "Error retrieving Lead with id=" + id }));
};

exports.update = (req, res) => {
    const id = req.params.id;
    Lead.update(req.body, { where: { id: id } })
        .then(num => {
            if (num == 1) res.send({ message: "Lead was updated successfully." });
            else res.send({ message: `Cannot update Lead with id=${id}. Maybe Lead was not found or req.body is empty!` });
        })
        .catch(err => res.status(500).send({ message: "Error updating Lead with id=" + id }));
};

exports.delete = (req, res) => {
    const id = req.params.id;
    Lead.destroy({ where: { id: id } })
        .then(num => {
            if (num == 1) res.send({ message: "Lead was deleted successfully!" });
            else res.send({ message: `Cannot delete Lead with id=${id}. Maybe Lead was not found!` });
        })
        .catch(err => res.status(500).send({ message: "Could not delete Lead with id=" + id }));
};
