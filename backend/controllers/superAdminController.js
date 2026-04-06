const db = require("../models");
const Organization = db.Organization;
const User = db.User;
const Role = db.Role;
const bcrypt = require("bcryptjs");

// Organization Management
exports.getAllOrganizations = async (req, res) => {
    try {
        const orgs = await Organization.findAll();
        res.send(orgs);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.createOrganization = async (req, res) => {
    try {
        // Use provided expiryDate or default to 30 days from now
        let expiryDate = req.body.expiryDate;
        if (!expiryDate) {
            expiryDate = new Date();
            expiryDate.setDate(expiryDate.getDate() + 30);
        }
        
        const org = await Organization.create({ 
            ...req.body, 
            expiryDate, 
            status: req.body.status || 'Active' 
        });
        
        // Seed default ledgers for the NEW organization
        const defaultLedgers = [
            { name: 'Cash', type: 'Asset', initialBalance: 0, organizationId: org.id },
            { name: 'Bank', type: 'Asset', initialBalance: 0, organizationId: org.id },
            { name: 'Petty Cash', type: 'Asset', initialBalance: 0, organizationId: org.id },
            { name: 'Sales', type: 'Income', initialBalance: 0, organizationId: org.id },
            { name: 'Purchases', type: 'Expense', initialBalance: 0, organizationId: org.id },
            { name: 'Office Expenses', type: 'Expense', initialBalance: 0, organizationId: org.id }
        ];
        
        for (const ledger of defaultLedgers) {
            await db.AccountLedger.create(ledger).catch(err => console.error("Ledger seed error:", err));
        }

        res.status(201).send(org);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.updateOrganization = async (req, res) => {
    try {
        await Organization.update(req.body, { where: { id: req.params.id } });
        res.send({ message: "Organization updated successfully." });
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.deleteOrganization = async (req, res) => {
    try {
        await Organization.destroy({ where: { id: req.params.id } });
        res.send({ message: "Organization deleted." });
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

// User Management (Global)
exports.getAllUsers = async (req, res) => {
    try {
        const users = await User.findAll({
            attributes: { exclude: ['password'] },
            include: [
                { model: Role, as: "user_role", attributes: ['name'] },
                { model: Organization, as: "organization", attributes: ['name'] }
            ]
        });
        res.send(users);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.createUser = async (req, res) => {
    try {
        const { name, email, password, roleId, organizationId, isSuperAdmin } = req.body;

        // Check limit if organizationId is provided
        if (organizationId) {
            const org = await Organization.findByPk(organizationId);
            if (org) {
                const userCount = await User.count({ where: { organizationId } });
                if (userCount >= org.maxUsers) {
                    return res.status(403).send({ message: `Vendor limit reached (${org.maxUsers}). Cannot add more users.` });
                }
            }
        }

        const hashedPassword = await bcrypt.hash(password, 8);
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            roleId,
            organizationId,
            isSuperAdmin: isSuperAdmin || false
        });
        res.status(201).send({ message: "User created successfully", userId: user.id });
    } catch (err) {
        if (err.name === 'SequelizeUniqueConstraintError' || (err.errors && err.errors.some(e => e.message.includes('unique')))) {
            return res.status(400).send({ message: "Email already exists in the system." });
        }
        res.status(500).send({ message: err.message });
    }
};

// Billing Management
exports.getAllPayments = async (req, res) => {
    try {
        const payments = await db.SubscriptionPayment.findAll({
            include: [{ model: Organization, as: "organization", attributes: ['name'] }],
            order: [['paymentDate', 'DESC']]
        });
        res.send(payments);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.createPayment = async (req, res) => {
    try {
        const { organizationId, amount, months, userCount, paymentMethod, transactionRef, planName, ratePerUser } = req.body;
        
        const org = await Organization.findByPk(organizationId);
        if (!org) return res.status(404).send({ message: "Organization not found" });

        // Calculate New Expiry
        let currentExpiry = org.expiryDate ? new Date(org.expiryDate) : new Date();
        if (currentExpiry < new Date()) currentExpiry = new Date();
        
        const newExpiry = new Date(currentExpiry);
        newExpiry.setMonth(newExpiry.getMonth() + Number(months));

        const receiptNumber = `REC-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

        const payment = await db.SubscriptionPayment.create({
            organizationId,
            amount,
            months,
            userCount,
            ratePerUser: ratePerUser || 0,
            paymentMethod,
            transactionRef,
            receiptNumber,
            planName: planName || `${userCount} Users / ${months} Month(s)`
        });

        // Update Org
        await Organization.update({ 
            expiryDate: newExpiry,
            status: 'Active' // Re-activate if suspended
        }, { where: { id: organizationId } });

        res.status(201).send({ message: "Payment recorded and subscription extended", payment });
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

// Role Management (Global)
exports.getAllRoles = async (req, res) => {
    try {
        const roles = await Role.findAll({
            include: [{
                model: db.User,
                as: 'users',
                attributes: ['id'],
                required: false
            }]
        });
        res.send(roles);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};
