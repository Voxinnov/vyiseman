const db = require('../models');
const Lead = db.Lead;
const Transaction = db.Transaction;
const User = db.User;
const Attendance = db.Attendance;
const LeadFee = db.LeadFee;
const LeadPayment = db.LeadPayment;
const Leave = db.Leave;
const Bank = db.Bank;
const JournalEntry = db.JournalEntry;
const AccountLedger = db.AccountLedger;
const { Op } = require('sequelize');

// Helper for date filtering
const getDateFilter = (startDate, endDate, dateField = 'createdAt') => {
    if (!startDate && !endDate) return {};
    const filter = {};
    if (startDate) filter[Op.gte] = new Date(startDate);
    if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter[Op.lte] = end;
    }
    if (startDate && endDate) {
        filter[Op.between] = [new Date(startDate), new Date(endDate).setHours(23, 59, 59, 999)];
    }
    return { [dateField]: filter };
};
exports.getSummary = async (req, res) => {
    try {
        // Enforce data isolation: if not super admin, must have organizationId
        if (!req.isSuperAdmin && !req.organizationId) {
            return res.status(403).send({ message: "Organization ID is required" });
        }

        const whereLead = req.isSuperAdmin ? {} : { organizationId: req.organizationId };
        const whereFinance = req.isSuperAdmin ? {} : { organizationId: req.organizationId };
        const whereStaff = req.isSuperAdmin ? { role: 'staff' } : { role: 'staff', organizationId: req.organizationId };

        const leads = await Lead.findAll({
            where: whereLead,
            attributes: ['id', 'status', 'source', 'preferredCourse']
        });

        const totalLeads = leads.length;

        const groupByCount = (arr, key) => {
            const map = {};
            arr.forEach(item => {
                const val = item[key] || 'Unknown';
                map[val] = (map[val] || 0) + 1;
            });
            return Object.keys(map).map(k => ({ [key]: k, count: map[k] }));
        };

        const statusBreakdown = groupByCount(leads, 'status').map(i => ({ status: i.status, count: i.count }));
        const courseBreakdown = groupByCount(leads, 'preferredCourse').map(i => ({ preferredCourse: i.preferredCourse, count: i.count }));
        const sourceBreakdown = groupByCount(leads, 'source').map(i => ({ source: i.source, count: i.count }));

        const income = await Transaction.sum('amount', { where: { ...whereFinance, type: 'income' } }) || 0;
        const expense = await Transaction.sum('amount', { where: { ...whereFinance, type: 'expense' } }) || 0;

        const totalAgreedFees = await LeadFee.sum('totalFee', { where: whereFinance }) || 0;
        const totalCollectedFees = await LeadPayment.sum('amount', { where: whereFinance }) || 0;
        const pendingFees = totalAgreedFees - totalCollectedFees;

        const totalStaff = await User.count({ where: whereStaff });

        const followUps = await db.FollowUp.findAll({
            where: whereFinance,
            include: [{ model: Lead, as: 'lead', attributes: ['id', 'name'] }],
            limit: 10,
            order: [['nextFollowUpDate', 'ASC']]
        });

        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);

        const presentToday = await Attendance.count({
            where: {
                organizationId: req.organizationId,
                date: {
                    [Op.between]: [startOfDay, endOfDay]
                },
                currentStatus: { [Op.ne]: 'Offline' }
            },
            distinct: true,
            col: 'userId'
        });

        res.status(200).send({
            leads: {
                total: totalLeads,
                byStatus: statusBreakdown,
                byCourse: courseBreakdown,
                bySource: sourceBreakdown
            },
            finance: {
                income,
                expense,
                totalAgreedFees,
                collectedFees: totalCollectedFees,
                pendingFees
            },
            staff: {
                total: totalStaff,
                presentToday
            },
            followUps: followUps.map(f => ({
                id: f.id,
                title: f.title,
                date: f.nextFollowUpDate,
                leadName: f.lead?.name || 'Unknown',
                leadId: f.lead?.id
            }))
        });

    } catch (error) {
        console.error("Report Error:", error);
        res.status(500).send({ message: error.message || "Internal Server Error" });
    }
};

// Detailed Leads Report with Filters
exports.getLeadsReport = async (req, res) => {
    try {
        const { assignedTo, status, startDate, endDate } = req.query;

        const whereClause = { organizationId: req.organizationId };
        if (assignedTo) whereClause.assignedTo = assignedTo;
        if (status) whereClause.status = status;
        if (startDate || endDate) Object.assign(whereClause, getDateFilter(startDate, endDate));

        const leads = await Lead.findAll({
            where: whereClause,
            include: [{ model: User, as: 'assignee', attributes: ['id', 'name', 'email'] }],
            order: [['createdAt', 'DESC']]
        });

        const reportData = leads.map(lead => ({
            id: lead.id,
            name: lead.name,
            phone: lead.phone,
            status: lead.status,
            source: lead.source,
            assignedTo: lead.assignee?.name || 'Unassigned',
            preferredCourse: lead.preferredCourse,
            createdAt: lead.createdAt,
            updatedAt: lead.updatedAt,
            followUpStatus: lead.followUpStatus
        }));

        res.status(200).send(reportData);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};

// Staff Leave Report
exports.getStaffLeaveReport = async (req, res) => {
    try {
        const { staffId, type, startDate, endDate } = req.query;
        const whereClause = { organizationId: req.organizationId };
        if (staffId) whereClause.userId = staffId;
        if (type) whereClause.type = type;
        if (startDate || endDate) Object.assign(whereClause, getDateFilter(startDate, endDate, 'startDate'));

        const leaves = await Leave.findAll({
            where: whereClause,
            include: [{ model: User, as: 'user', attributes: ['name', 'email'] }],
            order: [['startDate', 'DESC']]
        });

        res.status(200).send(leaves);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};

// Staff Performance Report
exports.getStaffPerformanceReport = async (req, res) => {
    try {
        const { staffId, startDate, endDate } = req.query;
        const whereClause = { role: 'staff' };
        if (staffId) whereClause.id = staffId;

        const staffList = await User.findAll({
            where: { ...whereClause, organizationId: req.organizationId },
            attributes: ['id', 'name']
        });

        const leadDateFilter = getDateFilter(startDate, endDate, 'createdAt');

        const reportData = await Promise.all(staffList.map(async (user) => {
            const totalLeads = await Lead.count({
                where: { assignedTo: user.id, organizationId: req.organizationId, ...leadDateFilter }
            });
            
            const convertedLeads = await Lead.count({
                where: {
                    assignedTo: user.id,
                    organizationId: req.organizationId,
                    status: 'Converted',
                    ...leadDateFilter
                }
            });

            const conversionRate = totalLeads > 0 ? ((convertedLeads / totalLeads) * 100).toFixed(2) : 0;

            return {
                id: user.id,
                name: user.name,
                totalLeads,
                convertedLeads,
                conversionRate
            };
        }));

        res.status(200).send(reportData);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};

// Financial Fee Pending Report
exports.getFeePendingReport = async (req, res) => {
    try {
        const leadFees = await LeadFee.findAll({
            where: { organizationId: req.organizationId },
            include: [
                { model: Lead, as: 'lead', attributes: ['id', 'name', 'phone', 'status', 'preferredCourse'] },
                { model: LeadPayment, as: 'payments' }
            ]
        });

        const report = leadFees.map(fee => {
            const paid = fee.payments.reduce((sum, p) => sum + Number(p.amount), 0);
            const pending = Number(fee.totalFee) - paid;
            return {
                leadId: fee.leadId,
                leadName: fee.lead?.name,
                status: fee.lead?.status,
                course: fee.lead?.preferredCourse,
                totalFee: fee.totalFee,
                paidAmount: paid,
                pendingAmount: pending
            };
        }).filter(item => item.pendingAmount > 0); // Only show pending

        res.status(200).send(report);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};

// Financial Expense Report
exports.getExpenseReport = async (req, res) => {
    try {
        const { category, startDate, endDate } = req.query;
        const whereClause = { type: 'expense', organizationId: req.organizationId };

        if (category) whereClause.category = category;
        if (startDate || endDate) Object.assign(whereClause, getDateFilter(startDate, endDate, 'date'));

        const expenses = await Transaction.findAll({
            where: whereClause,
            order: [['date', 'DESC']]
        });

        res.status(200).send(expenses);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};

// Original Generic Reports (kept for backward compatibility or general use)
exports.getFinancialReport = async (req, res) => {
    try {
        const leadFees = await LeadFee.findAll({
            where: { organizationId: req.organizationId },
            include: [
                { model: Lead, as: 'lead', attributes: ['id', 'name', 'phone', 'preferredCourse'] },
                { model: LeadPayment, as: 'payments' }
            ]
        });

        const feeDetails = leadFees.map(fee => {
            const paid = fee.payments.reduce((sum, p) => sum + Number(p.amount), 0);
            return {
                leadId: fee.leadId,
                studentName: fee.lead?.name,
                course: fee.lead?.preferredCourse,
                totalFee: fee.totalFee,
                paidAmount: paid,
                balanceAmount: Number(fee.totalFee) - paid,
                remarks: fee.remarks
            };
        });

        const transactions = await Transaction.findAll({
            where: { organizationId: req.organizationId },
            limit: 500,
            order: [['createdAt', 'DESC']]
        });

        res.status(200).send({
            feeDetails,
            transactions
        });
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};

exports.getStaffReport = async (req, res) => {
    // Enhanced Staff List
    try {
        const { staffId, startDate, endDate } = req.query;
        const whereClause = { role: 'staff' };
        if (staffId) whereClause.id = staffId;

        const staff = await User.findAll({
            where: { ...whereClause, organizationId: req.organizationId },
            attributes: ['id', 'name', 'email', 'role', 'isActive', 'joinedDate', 'createdAt']
        });

        const leadDateFilter = getDateFilter(startDate, endDate, 'createdAt');
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);

        const reportData = await Promise.all(staff.map(async (user) => {
            const assignedLeadsCount = await Lead.count({ 
                where: { assignedTo: user.id, organizationId: req.organizationId, ...leadDateFilter } 
            });
            const attendanceDaysThisMonth = await Attendance.count({
                where: {
                    userId: user.id,
                    organizationId: req.organizationId,
                    date: { [Op.gte]: startOfMonth }
                },
                distinct: true,
                col: 'date'
            });

            return {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                isActive: user.isActive,
                joinedDate: user.joinedDate || user.createdAt,
                assignedLeads: assignedLeadsCount,
                attendanceDaysThisMonth
            };
        }));

        res.status(200).send(reportData);
    } catch (e) { res.status(500).send({ message: e.message }); }
};

exports.getAttendanceReport = async (req, res) => {
    try {
        const { staffId, startDate, endDate, month, year } = req.query;
        const whereClause = { organizationId: req.organizationId };
        if (staffId) whereClause.userId = staffId;

        if (month && year) {
            const startOfMonth = new Date(year, month - 1, 1);
            const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);
            whereClause.date = { [Op.between]: [startOfMonth, endOfMonth] };
        } else if (startDate || endDate) {
            Object.assign(whereClause, getDateFilter(startDate, endDate, 'date'));
        }

        const attendance = await Attendance.findAll({
            where: whereClause,
            include: [{ model: User, as: 'user', attributes: ['name', 'email'] }],
            order: [['date', 'DESC']]
        });

        const data = attendance.map(a => ({
            date: a.date,
            userId: a.userId,
            userName: a.user?.name,
            userEmail: a.user?.email,
            workHours: (a.totalWorkMinutes / 60).toFixed(2),
            currentStatus: a.currentStatus
        }));

        res.status(200).send(data);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};

exports.getAccountsOverview = async (req, res) => {
    try {
        // 1. Fetch Banks
        const banks = await Bank.findAll({ where: { status: 'Active', organizationId: req.organizationId } });
        
        // 2. Fetch Cash Ledger
        const cashLedger = await AccountLedger.findOne({ where: { name: 'Cash', organizationId: req.organizationId } });
        
        // 3. Opening Balances
        const cashOpening = parseFloat(cashLedger?.initialBalance || 0);
        const bankOpeningBalances = banks.map(b => ({
            name: `${b.bankName} (${b.accountNumber.slice(-4)})`,
            balance: parseFloat(b.balance || 0)
        }));
        
        const totalBankOpening = bankOpeningBalances.reduce((sum, b) => sum + b.balance, 0);
        const totalOpeningBalance = cashOpening + totalBankOpening;

        // 4. Profit Intervals
        const now = new Date();
        const startOfToday = new Date(now.setHours(0,0,0,0));
        
        const getStartOfWeek = (d) => {
            const date = new Date(d);
            const day = date.getDay();
            const diff = date.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
            return new Date(date.setDate(diff));
        };
        const startOfWeek = getStartOfWeek(new Date()).setHours(0,0,0,0);
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfYear = new Date(now.getFullYear(), 0, 1);

        const calculateProfit = async (fromDate) => {
            const whereJournal = { organizationId: req.organizationId };
            if (fromDate) whereJournal.date = { [Op.gte]: fromDate };

            const wherePayments = { organizationId: req.organizationId };
            if (fromDate) wherePayments.paymentDate = { [Op.gte]: fromDate };

            const journalEntries = await JournalEntry.findAll({
                where: whereJournal,
                include: [
                    { model: AccountLedger, as: 'debitLedger', attributes: ['type'] },
                    { model: AccountLedger, as: 'creditLedger', attributes: ['type'] }
                ]
            });

            const feePayments = await LeadPayment.findAll({ where: wherePayments });

            let income = feePayments.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
            let expense = 0;

            journalEntries.forEach(entry => {
                const amt = parseFloat(entry.amount || 0);
                // Credit to Income ledger -> Income
                if (entry.creditLedger?.type === 'Income') income += amt;
                // Debit from Income ledger -> Refund/Reduction
                if (entry.debitLedger?.type === 'Income') income -= amt;
                // Debit to Expense ledger -> Expense
                if (entry.debitLedger?.type === 'Expense') expense += amt;
                // Credit from Expense ledger -> Refund/Reduction
                if (entry.creditLedger?.type === 'Expense') expense -= amt;
            });

            return income - expense;
        };

        const [overall, yearly, monthly, weekly, daily] = await Promise.all([
            calculateProfit(null),
            calculateProfit(startOfYear),
            calculateProfit(startOfMonth),
            calculateProfit(startOfWeek),
            calculateProfit(startOfToday)
        ]);

        res.status(200).send({
            openingBalances: {
                total: totalOpeningBalance,
                cash: cashOpening,
                totalBank: totalBankOpening,
                banks: bankOpeningBalances
            },
            profits: {
                overall,
                year: yearly,
                month: monthly,
                week: weekly,
                day: daily
            }
        });

    } catch (error) {
        console.error("Accounts Overview Error:", error);
        res.status(500).send({ message: error.message });
    }
};

// Detailed Leads Report

