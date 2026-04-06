const db = require('../models');
const Lead = db.Lead;

exports.create = async (req, res) => {
    try {
        const payload = { ...req.body, organizationId: req.organizationId };
        
        // Security: Check if user has permission to assign staff
        const user = await db.User.findByPk(req.userId, {
            include: [{ model: db.Role, as: 'user_role' }]
        });
        
        const perms = user?.user_role?.permissions || [];
        const hasAssignPerm = perms.includes('*') || perms.includes('leads_assigned_staff') || user?.role === 'admin';
        
        if (!hasAssignPerm) {
            payload.assignedTo = req.userId;
        }
        if (!payload.gender) {
            return res.status(400).send({ message: "Gender is required" });
        }

        const data = await Lead.create(payload);

        res.send(data);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.getStudents = async (req, res) => {
    try {
        const user = await db.User.findByPk(req.userId, {
            include: [{ model: db.Role, as: 'user_role' }]
        });
        const perms = user?.user_role?.permissions || [];
        const isSelfOnly = perms.includes('leads_view_self');
        const isFullAccess = perms.includes('*') || user?.role === 'admin';

        let whereClause = {
            organizationId: req.organizationId,
            [db.Sequelize.Op.or]: [
                { followUpStatus: 'Completed' },
                { status: 'Converted' }
            ]
        };

        if (isSelfOnly && !isFullAccess) {
            whereClause.assignedTo = req.userId;
        }

        const students = await Lead.findAll({
            where: whereClause,
            order: [['updatedAt', 'DESC']],
            include: [
                { model: db.User, as: 'assignee', attributes: ['id', 'name'] },
                { 
                    model: db.LeadFee, 
                    as: 'feeDetails',
                    include: [{ model: db.LeadPayment, as: 'payments' }]
                }
            ]
        });

        const ObjectStudents = students.map(s => s.toJSON());
        
        const collegeEntries = await db.JournalEntry.findAll({
            where: {
                narration: {
                    [db.Sequelize.Op.like]: `%College Fees%`
                }
            }
        });

        ObjectStudents.forEach(student => {
            const studentEntries = collegeEntries.filter(e => e.narration.includes(`College Fees - ${student.name}`));
            student.calculatedCollegeFees = studentEntries.reduce((acc, e) => acc + parseFloat(e.amount), 0);
        });

        res.send(ObjectStudents);
    } catch(err) {
        res.status(500).send({message: err.message});
    }
};

exports.findAll = async (req, res) => {
    try {
        const user = await db.User.findByPk(req.userId, {
            include: [{ model: db.Role, as: 'user_role' }]
        });
        const perms = user?.user_role?.permissions || [];
        const isSelfOnly = perms.includes('leads_view_self');
        const isFullAccess = perms.includes('*') || user?.role === 'admin';

        let whereClause = { organizationId: req.organizationId };
        if (isSelfOnly && !isFullAccess) {
            whereClause.assignedTo = req.userId;
        }

        const data = await Lead.findAll({
            where: whereClause,
            order: [['id', 'DESC']],
            include: [{ model: db.User, as: 'assignee', attributes: ['id', 'name'] }]
        });
        res.send(data);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.findOne = async (req, res) => {
    try {
        const id = req.params.id;
        const user = await db.User.findByPk(req.userId, {
            include: [{ model: db.Role, as: 'user_role' }]
        });
        const perms = user?.user_role?.permissions || [];
        const isSelfOnly = perms.includes('leads_view_self');
        const isFullAccess = perms.includes('*') || user?.role === 'admin';

        const lead = await Lead.findOne({
            where: { id: id, organizationId: req.organizationId },
            include: [{ model: db.User, as: 'assignee', attributes: ['id', 'name'] }]
        });

        if (!lead) {
            return res.status(404).send({ message: `Cannot find Lead with id=${id}.` });
        }

        if (isSelfOnly && !isFullAccess && lead.assignedTo != req.userId) {
            return res.status(403).send({ message: "You do not have permission to view this lead." });
        }

        res.send(lead);
    } catch (err) {
        res.status(500).send({ message: "Error retrieving Lead with id=" + req.params.id });
    }
};

exports.update = async (req, res) => {
    try {
        const id = req.params.id;
        const payload = { ...req.body };

        // Security check
        const user = await db.User.findByPk(req.userId, {
            include: [{ model: db.Role, as: 'user_role' }]
        });
        
        const perms = user?.user_role?.permissions || [];
        const hasAssignPerm = perms.includes('*') || perms.includes('leads_assigned_staff') || user?.role === 'admin';
        const isSelfOnly = perms.includes('leads_view_self');
        const isFullAccess = perms.includes('*') || user?.role === 'admin';

        const currentLead = await Lead.findOne({ where: { id: id, organizationId: req.organizationId } });
        if (!currentLead) {
            return res.status(404).send({ message: `Cannot find Lead with id=${id}.` });
        }

        if (isSelfOnly && !isFullAccess && currentLead.assignedTo != req.userId) {
            return res.status(403).send({ message: "You do not have permission to update this lead." });
        }
        
        if (!hasAssignPerm) {
            // Preservation logic: if trying to change assignment, block it by setting it to current user
            if (payload.assignedTo && payload.assignedTo != currentLead.assignedTo) {
                 payload.assignedTo = currentLead.assignedTo; // Reject change
            }
        }
        if (payload.gender === "") {
            return res.status(400).send({ message: "Gender is required" });
        }

        const [num] = await Lead.update(payload, { where: { id: id, organizationId: req.organizationId } });

        if (num == 1) res.send({ message: "Lead was updated successfully." });
        else res.send({ message: `Cannot update Lead with id=${id}.` });
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.delete = async (req, res) => {
    try {
        const id = req.params.id;
        const user = await db.User.findByPk(req.userId, {
            include: [{ model: db.Role, as: 'user_role' }]
        });
        const perms = user?.user_role?.permissions || [];
        const isSelfOnly = perms.includes('leads_view_self');
        const isFullAccess = perms.includes('*') || user?.role === 'admin';

        const lead = await Lead.findByPk(id);
        if (!lead) {
            return res.status(404).send({ message: `Cannot find Lead with id=${id}.` });
        }

        if (isSelfOnly && !isFullAccess && lead.assignedTo != req.userId) {
            return res.status(403).send({ message: "You do not have permission to delete this lead." });
        }

        const num = await Lead.destroy({ where: { id: id, organizationId: req.organizationId } });
        if (num == 1) res.send({ message: "Lead was deleted successfully!" });
        else res.send({ message: `Cannot delete Lead with id=${id}. Maybe Lead was not found!` });
    } catch (err) {
        res.status(500).send({ message: "Could not delete Lead with id=" + req.params.id });
    }
};

