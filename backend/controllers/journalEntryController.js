const db = require("../models");
const JournalEntry = db.JournalEntry;
const AccountLedger = db.AccountLedger;
const Bank = db.Bank;
const { Op } = require("sequelize");

exports.create = async (req, res) => {
    try {
        const { voucherType, transactionType, amount, bankId, openingBalance, debitLedgerId, creditLedgerId } = req.body;
        const entryAmount = parseFloat(amount || 0);
        const openingBal = parseFloat(openingBalance || 0);

        // Compute closing balance
        const closingBalance = transactionType === 'Receipt'
            ? openingBal + entryAmount
            : openingBal - entryAmount;

        const entry = await JournalEntry.create({ ...req.body, closingBalance, organizationId: req.organizationId });

        // Update Bank table balance if bankId is present
        if (bankId) {
            const bank = await Bank.findOne({ where: { id: bankId, organizationId: req.organizationId } });
            if (bank) {
                const currentBalance = parseFloat(bank.balance || 0);
                const newBalance = transactionType === 'Receipt'
                    ? currentBalance + entryAmount
                    : currentBalance - entryAmount;
                await bank.update({ balance: newBalance });
            }
        }

        // Update Ledger balances
        if (debitLedgerId) {
            const debitLedger = await AccountLedger.findOne({ where: { id: debitLedgerId, organizationId: req.organizationId } });
            if (debitLedger) {
                let newBal = parseFloat(debitLedger.balance || 0);
                // Assets/Expenses: Debit increases balance
                // Liability/Equity/Income: Debit decreases balance
                if (['Asset', 'Expense'].includes(debitLedger.type)) {
                    newBal += entryAmount;
                } else {
                    newBal -= entryAmount;
                }
                await debitLedger.update({ balance: newBal });
            }
        }

        if (creditLedgerId) {
            const creditLedger = await AccountLedger.findOne({ where: { id: creditLedgerId, organizationId: req.organizationId } });
            if (creditLedger) {
                let newBal = parseFloat(creditLedger.balance || 0);
                // Assets/Expenses: Credit decreases balance
                // Liability/Equity/Income: Credit increases balance
                if (['Asset', 'Expense'].includes(creditLedger.type)) {
                    newBal -= entryAmount;
                } else {
                    newBal += entryAmount;
                }
                await creditLedger.update({ balance: newBal });
            }
        }

        res.status(201).send(entry);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.findAll = async (req, res) => {
    try {
        const entries = await JournalEntry.findAll({
            where: { organizationId: req.organizationId },
            include: [
                { model: AccountLedger, as: 'debitLedger' },
                { model: AccountLedger, as: 'creditLedger' }
            ],
            order: [['date', 'DESC'], ['id', 'DESC']]
        });
        res.send(entries);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.findOne = async (req, res) => {
    try {
        const id = req.params.id;
        const entry = await JournalEntry.findOne({
            where: { id: id, organizationId: req.organizationId },
            include: [
                { model: AccountLedger, as: 'debitLedger' },
                { model: AccountLedger, as: 'creditLedger' }
            ]
        });
        if (!entry) return res.status(404).send({ message: "Journal entry not found" });
        res.send(entry);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.delete = async (req, res) => {
    try {
        const id = req.params.id;
        const deleted = await JournalEntry.destroy({
            where: { id: id, organizationId: req.organizationId }
        });
        if (deleted) res.send({ message: "Journal entry deleted successfully" });
        else res.status(404).send({ message: "Journal entry not found" });
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.getDayBook = async (req, res) => {
    try {
        const { date, fromDate, toDate } = req.query;
        let filter = { organizationId: req.organizationId };
        if (fromDate && toDate) {
            filter.date = { [Op.between]: [fromDate, toDate] };
        } else if (fromDate) {
            filter.date = { [Op.gte]: fromDate };
        } else if (toDate) {
            filter.date = { [Op.lte]: toDate };
        } else if (date) {
            filter.date = date;
        }
        const entries = await JournalEntry.findAll({
            where: filter,
            include: [
                { model: AccountLedger, as: 'debitLedger' },
                { model: AccountLedger, as: 'creditLedger' }
            ],
            order: [['date', 'ASC'], ['id', 'ASC']]
        });
        res.send(entries);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
}

exports.getNextVoucher = async (req, res) => {
    try {
        const { type } = req.query; // 'Payment' or 'Receipt'
        const prefix = type === 'Receipt' ? 'RV' : (type === 'Payment' ? 'PV' : 'JV');
        
        const lastEntry = await JournalEntry.findOne({
            where: type ? { transactionType: type, organizationId: req.organizationId } : { organizationId: req.organizationId },
            order: [['id', 'DESC']]
        });

        let nextNo = 1;
        if (lastEntry && lastEntry.voucherNo) {
            // Match PV/001, RV/001 or legacy JV/001
            const match = lastEntry.voucherNo.match(/(?:PV|RV|JV)\/(\d+)/);
            if (match) {
                nextNo = parseInt(match[1]) + 1;
            } else {
                nextNo = lastEntry.id + 1;
            }
        }

        res.send({ voucherNo: `${prefix}/${String(nextNo).padStart(3, '0')}` });
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

// Unified Day Book: journal entries + student fee payments merged & sorted by date
exports.getAllWithFees = async (req, res) => {
    try {
        const { from, to } = req.query;

        // 1. Fetch voucher/journal entries
        const whereJournal = { organizationId: req.organizationId };
        if (from && to) whereJournal.date = { [Op.between]: [from, to] };
        else if (from) whereJournal.date = { [Op.gte]: from };
        else if (to) whereJournal.date = { [Op.lte]: to };

        const journalEntries = await JournalEntry.findAll({
            where: whereJournal,
            include: [
                { model: AccountLedger, as: 'debitLedger' },
                { model: AccountLedger, as: 'creditLedger' }
            ],
            order: [['date', 'DESC'], ['id', 'DESC']]
        });

        // 2. Fetch lead fee payments with student name
        const LeadFee = db.LeadFee;
        const LeadPayment = db.LeadPayment;
        const Lead = db.Lead;

        const wherePayments = { organizationId: req.organizationId };
        if (from && to) wherePayments.paymentDate = { [Op.between]: [from, to] };
        else if (from) wherePayments.paymentDate = { [Op.gte]: from };
        else if (to) wherePayments.paymentDate = { [Op.lte]: to };

        const feePayments = await LeadPayment.findAll({
            where: wherePayments,
            include: [{
                model: LeadFee,
                as: 'feeAccount',
                include: [{ model: Lead, as: 'lead', attributes: ['id', 'name', 'preferredCourse'] }]
            }],
            order: [['paymentDate', 'DESC'], ['id', 'DESC']]
        });

        // 3. Normalise journal entries
        const journalNorm = journalEntries.map(e => ({
            id: `J-${e.id}`,
            source: 'voucher',
            date: e.date,
            voucherNo: e.voucherNo,
            voucherType: e.voucherType,
            transactionType: e.transactionType || e.category || 'Payment',
            transactionMode: e.transactionMode || e.bankDetails || '',
            toWhom: e.toWhom || '',
            narration: e.narration || '',
            amount: parseFloat(e.amount || 0),
            openingBalance: parseFloat(e.openingBalance || 0),
            closingBalance: parseFloat(e.closingBalance || 0),
            debitLedger: e.debitLedger,
            creditLedger: e.creditLedger,
        }));

        // 4. Normalise fee payments
        const feeNorm = feePayments.map(p => {
            const lead = p.feeAccount?.lead;
            const studentName = lead?.name || 'Unknown Student';
            const course = lead?.preferredCourse || '';
            return {
                id: `F-${p.id}`,
                source: 'fee',
                date: p.paymentDate,
                voucherNo: `FEE-${String(p.id).padStart(3, '0')}`,
                voucherType: 'Cash',
                transactionType: 'Receipt',
                transactionMode: p.mode || 'Cash',
                toWhom: studentName,
                narration: p.remarks || (course ? `Course: ${course}` : 'Student Fee Payment'),
                amount: parseFloat(p.amount || 0),
                openingBalance: 0,
                closingBalance: 0,
                debitLedger: null,
                creditLedger: null,
            };
        });

        // 5. Merge and sort by date desc
        const all = [...journalNorm, ...feeNorm].sort((a, b) => {
            if (b.date > a.date) return 1;
            if (b.date < a.date) return -1;
            return 0;
        });

        res.send(all);
    } catch (err) {
        console.error(err);
        res.status(500).send({ message: err.message });
    }
};
