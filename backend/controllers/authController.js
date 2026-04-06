const db = require('../models');
const User = db.User;
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

exports.register = async (req, res) => {
    try {
        const { name, email, password, role, roleId } = req.body;
        
        // 1. Check User Limit for this Organization
        if (req.organizationId) {
            const org = await db.Organization.findByPk(req.organizationId);
            if (org) {
                const userCount = await User.count({ where: { organizationId: req.organizationId } });
                if (userCount >= org.maxUsers) {
                    return res.status(403).send({ message: `User limit reached (${org.maxUsers}). Please contact support to upgrade your plan.` });
                }
            }
        }

        // Check if user exists
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ message: "User already exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 8);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role: role || 'staff', // Legacy support
            roleId: roleId || null,
            organizationId: req.body.organizationId || req.organizationId // Use provided or inherit
        });

        res.status(201).json({ message: "User registered successfully" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({
            where: { email },
            include: [{ model: db.Role, as: 'user_role', required: false }]
        });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const passwordIsValid = await bcrypt.compare(password, user.password);
        if (!passwordIsValid) {
            return res.status(401).json({ accessToken: null, message: "Invalid Password!" });
        }

        // Resolve Role and Permissions
        let roleName = user.role;
        let permissions = [];

        if (user.user_role) {
            roleName = user.user_role.name;
            permissions = user.user_role.permissions || [];
        } else {
            // Fallback for legacy static roles -> map string to permission sets if needed
            // For now, assume legacy 'admin' has all, others have limited?
            // Actually, best to rely on Role DB.
        }

        const token = jwt.sign({ 
            id: user.id, 
            role: roleName, 
            permissions: permissions,
            isSuperAdmin: user.isSuperAdmin,
            organizationId: user.organizationId
        }, process.env.JWT_SECRET, {
            expiresIn: 86400 // 24 hours
        });
        
        res.status(200).json({
            id: user.id,
            name: user.name,
            email: user.email,
            role: roleName,
            permissions: permissions,
            isSuperAdmin: user.isSuperAdmin,
            organizationId: user.organizationId,
            accessToken: token
        });
    } catch (error) { // Ensure console logging
        console.error(error);
        res.status(500).json({ message: error.message });
    }
};

exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.userId; // From authJwt

        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const passwordIsValid = await bcrypt.compare(currentPassword, user.password);
        if (!passwordIsValid) {
            return res.status(401).json({ message: "Invalid Current Password!" });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 8);
        user.password = hashedPassword;
        await user.save();

        res.status(200).json({ message: "Password changed successfully!" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
