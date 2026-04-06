const db = require("../models");
const FollowUp = db.FollowUp;
const User = db.User;

exports.create = (req, res) => {
    if (!req.body.leadId || !req.body.title) {
        res.status(400).send({ message: "Content can not be empty!" });
        return;
    }

    const followUp = {
        title: req.body.title,
        remarks: req.body.remarks,
        nextFollowUpDate: req.body.nextFollowUpDate,
        leadId: req.body.leadId,
        userId: req.userId,
        organizationId: req.organizationId
    };

    FollowUp.create(followUp)
        .then(data => {
            res.send(data);
        })
        .catch(err => {
            res.status(500).send({ message: err.message || "Error creating FollowUp." });
        });
};

exports.findAllByLead = (req, res) => {
    const leadId = req.params.leadId;
    FollowUp.findAll({
        where: { leadId: leadId, organizationId: req.organizationId },
        include: [{ model: User, as: "submittedBy", attributes: ["name"] }],
        order: [['createdAt', 'DESC']]
    })
        .then(data => res.send(data))
        .catch(err => {
            console.error("Error finding followups:", err);
            res.status(500).send({ message: "Error retrieving FollowUps" });
        });
};
