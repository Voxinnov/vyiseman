const db = require("../models");
const AccountLedger = db.AccountLedger;
const JournalEntry = db.JournalEntry;
const { Op } = require("sequelize");
const emailService = require("../utils/emailService");
const crypto = require("crypto");

// In-memory store for OTPs (for production, use Redis or DB)
const otpStore = new Map();

exports.create = async (req, res) => {
    try {
        const ledger = await AccountLedger.create({ ...req.body, organizationId: req.organizationId });
        res.status(201).send(ledger);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.findAll = async (req, res) => {
    try {
        const ledgers = await AccountLedger.findAll({ where: { organizationId: req.organizationId } });
        res.send(ledgers);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.findOne = async (req, res) => {
    try {
        const id = req.params.id;
        const ledger = await AccountLedger.findOne({ where: { id: id, organizationId: req.organizationId } });
        if (!ledger) {
            return res.status(404).send({ message: "Ledger not found" });
        }
        res.send(ledger);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.update = async (req, res) => {
    try {
        const id = req.params.id;
        const ledger = await AccountLedger.findByPk(id);
        
        if (!ledger) {
            return res.status(404).send({ message: "Ledger not found" });
        }

        const isInitialBalanceChanged = req.body.initialBalance !== undefined && 
            Number(req.body.initialBalance) !== Number(ledger.initialBalance) && 
            Number(ledger.initialBalance) !== 0;

        if (isInitialBalanceChanged) {
            if (!req.body.otp) {
                return res.status(400).send({ message: "OTP required for editing opening balance.", requireOtp: true });
            }

            const storedOtpData = otpStore.get(`ledger_${id}`);
            if (!storedOtpData) {
                return res.status(400).send({ message: "OTP expired or not requested" });
            }

            if (Date.now() > storedOtpData.expiry) {
                otpStore.delete(`ledger_${id}`);
                return res.status(400).send({ message: "OTP has expired" });
            }

            if (req.body.otp !== storedOtpData.otp) {
                return res.status(400).send({ message: "Invalid OTP" });
            }

            // OTP is valid, proceed and consume OTP
            otpStore.delete(`ledger_${id}`);
        }

        const [updated] = await AccountLedger.update(req.body, {
            where: { id: id, organizationId: req.organizationId }
        });
        if (updated) {
            const updatedLedger = await AccountLedger.findOne({ where: { id: id, organizationId: req.organizationId } });
            res.send(updatedLedger);
        } else {
            res.status(404).send({ message: "Ledger not found" });
        }
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.sendEditOtp = async (req, res) => {
    try {
        const { ledgerId } = req.body;
        
        if (!ledgerId) {
            return res.status(400).send({ message: "Ledger ID is required" });
        }

        const ledger = await AccountLedger.findByPk(ledgerId);
        if (!ledger) {
            return res.status(404).send({ message: "Ledger not found" });
        }

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        
        otpStore.set(`ledger_${ledgerId}`, {
            otp,
            expiry: Date.now() + 10 * 60 * 1000 // 10 minutes
        });

        const adminEmail = process.env.ADMIN_EMAIL;
        
        if (!adminEmail) {
            console.log(`[DEV ONLY] OTP for editing Ledger ${ledgerId}: ${otp}`);
            return res.send({ message: "OTP sent (logged to console due to missing email config)" });
        }

        const subject = "OTP for Editing Ledger Opening Balance";
        const text = `You are attempting to edit the Opening Balance for ledger account "${ledger.name}".\n\nYour OTP is: ${otp}\n\nThis OTP will expire in 10 minutes.`;

        await emailService.sendMail(adminEmail, subject, text);
        res.send({ message: "OTP sent to admin email" });
    } catch (error) {
        console.error("OTP Error:", error);
        res.status(500).send({ message: "Error sending OTP" });
    }
};

exports.getStatement = async (req, res) => {
    try {
        const id = req.params.id;
        const ledger = await AccountLedger.findOne({ where: { id: id, organizationId: req.organizationId } });
        if (!ledger) return res.status(404).send({ message: "Ledger not found" });

        const entries = await JournalEntry.findAll({
            where: {
                organizationId: req.organizationId,
                [Op.or]: [
                    { debitLedgerId: id },
                    { creditLedgerId: id }
                ]
            },
            order: [['date', 'ASC'], ['id', 'ASC']],
            include: [
                { model: AccountLedger, as: 'debitLedger' },
                { model: AccountLedger, as: 'creditLedger' }
            ]
        });

        let balance = parseFloat(ledger.initialBalance);
        const report = entries.map(entry => {
            const isDebit = entry.debitLedgerId == id;
            const amount = parseFloat(entry.amount);

            // Asset/Expense: Debit increases, Credit decreases
            // Liability/Equity/Income: Credit increases, Debit decreases
            if (['Asset', 'Expense'].includes(ledger.type)) {
                balance = isDebit ? balance + amount : balance - amount;
            } else {
                balance = isDebit ? balance - amount : balance + amount;
            }

            return {
                id: entry.id,
                date: entry.date,
                voucherNo: entry.voucherNo,
                voucherType: entry.voucherType,
                particulars: isDebit ? `To ${entry.creditLedger.name}` : `By ${entry.debitLedger.name}`,
                debit: isDebit ? amount : null,
                credit: isDebit ? null : amount,
                balance: balance,
                narration: entry.narration
            };
        });

        res.send({
            ledger,
            initialBalance: ledger.initialBalance,
            entries: report,
            closingBalance: balance
        });
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};
