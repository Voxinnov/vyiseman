const db = require('../models');
const User = db.User;
const bcrypt = require('bcryptjs');

exports.findAll = (req, res) => {
    let whereClause = { isSuperAdmin: false };
    if (req.organizationId) {
        whereClause.organizationId = req.organizationId;
    }
    
    User.findAll({
        where: whereClause,
        attributes: { exclude: ['password'] }
    })
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message }));
};

exports.create = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        const hashedPassword = await bcrypt.hash(password, 8);
        const user = await User.create({ 
            name, 
            email, 
            password: hashedPassword, 
            role, 
            organizationId: req.organizationId,
            isSuperAdmin: false
        });
        res.send({ message: "Staff created successfully", user: { id: user.id, name, email, role } });
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

// Add update/delete as needed similarly
