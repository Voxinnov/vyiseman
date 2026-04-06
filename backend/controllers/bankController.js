const db = require("../models");
const Bank = db.Bank;
const { sendMail } = require("../utils/emailService");

// Simple in-memory store for OTPs
const otpStore = {};

exports.create = async (req, res) => {
    try {
        const bank = await Bank.create({ ...req.body, organizationId: req.organizationId });
        res.status(201).send(bank);
    } catch (err) {
        res.status(500).send({ message: err.message || "Some error occurred while creating the Bank account." });
    }
};

exports.findAll = async (req, res) => {
    try {
        const banks = await Bank.findAll({ where: { organizationId: req.organizationId } });
        res.send(banks);
    } catch (err) {
        res.status(500).send({ message: err.message || "Some error occurred while retrieving bank accounts." });
    }
};

exports.findOne = async (req, res) => {
    try {
        const id = req.params.id;
        const bank = await Bank.findOne({ where: { id: id, organizationId: req.organizationId } });
        if (!bank) {
            return res.status(404).send({ message: "Bank account not found" });
        }
        res.send(bank);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.sendEditOtp = async (req, res) => {
    try {
        const { bankId } = req.body;
        if (!bankId) return res.status(400).send({ message: "Bank ID is required." });
        
        const bank = await Bank.findOne({ where: { id: bankId, organizationId: req.organizationId } });
        if (!bank) return res.status(404).send({ message: "Bank account not found." });

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        
        otpStore[bankId] = {
            otp: otp,
            expiresAt: Date.now() + 10 * 60 * 1000 // 10 minutes expiry
        };

        const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
        const subject = `OTP for Editing Bank Account Balance: ${bank.bankName}`;
        const text = `You have requested to change the Current Balance for bank account "${bank.bankName} - ${bank.accountNumber}".\n\nYour OTP is: ${otp}\n\nThis OTP is valid for 10 minutes.`;

        await sendMail(adminEmail, subject, text);
        
        res.send({ message: "OTP sent successfully to Admin Email." });
    } catch (error) {
        console.error("Error sending Edit OTP:", error);
        res.status(500).send({ message: error.message || "An error occurred while sending OTP." });
    }
};

exports.update = async (req, res) => {
    try {
        const id = req.params.id;
        const bank = await Bank.findByPk(id);
        if (!bank) {
            return res.status(404).send({ message: "Bank account not found" });
        }

        const currentBalance = Number(bank.balance);
        const newBalance = req.body.balance !== undefined ? Number(req.body.balance) : currentBalance;

        // Check if balance is changed and original balance was not 0
        if (newBalance !== currentBalance && currentBalance !== 0) {
            if (!req.body.otp) {
                return res.status(400).send({ message: "OTP is required to change a non-zero balance.", requireOtp: true });
            }
            
            const record = otpStore[id];
            if (!record) {
                return res.status(400).send({ message: "No OTP sent, or it has expired." });
            }
            if (Date.now() > record.expiresAt) {
                delete otpStore[id];
                return res.status(400).send({ message: "OTP has expired." });
            }
            if (record.otp !== req.body.otp) {
                return res.status(400).send({ message: "Invalid OTP." });
            }
            
            // OTP is valid, clear it
            delete otpStore[id];
        }

        const [updated] = await Bank.update(req.body, {
            where: { id: id, organizationId: req.organizationId }
        });
        if (updated) {
            const updatedBank = await Bank.findOne({ where: { id: id, organizationId: req.organizationId } });
            res.send(updatedBank);
        } else {
            res.status(404).send({ message: `Cannot update Bank account with id=${id}. Maybe req.body is empty!` });
        }
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.delete = async (req, res) => {
    try {
        const id = req.params.id;
        const deleted = await Bank.destroy({
            where: { id: id, organizationId: req.organizationId }
        });
        if (deleted) {
            res.send({ message: "Bank account was deleted successfully!" });
        } else {
            res.status(404).send({ message: `Cannot delete Bank account with id=${id}. Maybe Bank account was not found!` });
        }
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};
