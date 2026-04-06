const db = require('../models');
const LeadStatus = db.LeadStatus;

exports.create = (req, res) => {
    LeadStatus.create({ ...req.body, organizationId: req.organizationId })
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message }));
};

exports.findAll = (req, res) => {
    LeadStatus.findAll({
        where: { organizationId: req.organizationId },
        order: [['name', 'ASC']]
    })
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message }));
};

exports.findOne = (req, res) => {
    const id = req.params.id;
    LeadStatus.findOne({ where: { id: id, organizationId: req.organizationId } })
        .then(data => {
            if (data) res.send(data);
            else res.status(404).send({ message: `Cannot find LeadStatus with id=${id}.` });
        })
        .catch(err => res.status(500).send({ message: "Error retrieving LeadStatus with id=" + id }));
};

exports.update = (req, res) => {
    const id = req.params.id;
    LeadStatus.update(req.body, { where: { id: id, organizationId: req.organizationId } })
        .then(num => {
            if (num == 1) res.send({ message: "LeadStatus was updated successfully." });
            else res.send({ message: `Cannot update LeadStatus with id=${id}.` });
        })
        .catch(err => res.status(500).send({ message: "Error updating LeadStatus with id=" + id }));
};

exports.delete = (req, res) => {
    const id = req.params.id;
    LeadStatus.destroy({ where: { id: id, organizationId: req.organizationId } })
        .then(num => {
            if (num == 1) res.send({ message: "LeadStatus was deleted successfully!" });
            else res.send({ message: `Cannot delete LeadStatus with id=${id}.` });
        })
        .catch(err => res.status(500).send({ message: "Could not delete LeadStatus with id=" + id }));
};
