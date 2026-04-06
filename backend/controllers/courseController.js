const db = require("../models");
const Course = db.Course;

exports.create = (req, res) => {
    if (!req.body.name) {
        return res.status(400).send({ message: "Course name is required!" });
    }

    const course = {
        name: req.body.name,
        status: req.body.status || 'Active',
        organizationId: req.organizationId
    };

    Course.create(course)
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message || "Error creating course." }));
};

exports.findAll = (req, res) => {
    Course.findAll({ where: { organizationId: req.organizationId } })
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message || "Error retrieving courses." }));
};

exports.findOne = (req, res) => {
    const id = req.params.id;
    Course.findOne({ where: { id: id, organizationId: req.organizationId } })
        .then(data => {
            if (data) res.send(data);
            else res.status(404).send({ message: "Course not found" });
        })
        .catch(err => res.status(500).send({ message: "Error retrieving course" }));
};

exports.update = (req, res) => {
    const id = req.params.id;
    Course.update(req.body, { where: { id: id, organizationId: req.organizationId } })
        .then(num => {
            if (num == 1) res.send({ message: "Course updated successfully." });
            else res.send({ message: "Cannot update Course." });
        })
        .catch(err => res.status(500).send({ message: "Error updating course" }));
};

exports.delete = (req, res) => {
    const id = req.params.id;
    Course.destroy({ where: { id: id, organizationId: req.organizationId } })
        .then(num => {
            if (num == 1) res.send({ message: "Course deleted successfully!" });
            else res.send({ message: "Cannot delete Course." });
        })
        .catch(err => res.status(500).send({ message: "Error deleting course" }));
};
