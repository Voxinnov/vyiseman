const db = require('../models');
const Lead = db.Lead;
const Transaction = db.Transaction;
const User = db.User;
const Attendance = db.Attendance;
const LeadFee = db.LeadFee;
const LeadPayment = db.LeadPayment;
const Leave = db.Leave;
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
        const leads = await Lead.findAll({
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

        const income = await Transaction.sum('amount', { where: { type: 'income' } }) || 0;
        const expense = await Transaction.sum('amount', { where: { type: 'expense' } }) || 0;

        const totalAgreedFees = await LeadFee.sum('totalFee') || 0;
        const totalCollectedFees = await LeadPayment.sum('amount') || 0;
        const pendingFees = totalAgreedFees - totalCollectedFees;

        const totalStaff = await User.count({ where: { role: 'staff' } });

        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);

        const presentToday = await Attendance.count({
            where: {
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
            }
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

        const whereClause = {};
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
        const whereClause = {};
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
            where: whereClause,
            attributes: ['id', 'name']
        });

        const leadDateFilter = getDateFilter(startDate, endDate, 'createdAt');

        const reportData = await Promise.all(staffList.map(async (user) => {
            const totalLeads = await Lead.count({
                where: { assignedTo: user.id, ...leadDateFilter }
            });

            const convertedLeads = await Lead.count({
                where: {
                    assignedTo: user.id,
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
        const whereClause = { type: 'expense' };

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
    // Returning combined summary for the dashboard
    await exports.getSummary(req, res);
};

exports.getStaffReport = async (req, res) => {
    // Enhanced Staff List
    try {
        const staff = await User.findAll({ where: { role: 'staff' } });
        res.status(200).send(staff);
    } catch (e) { res.status(500).send({ message: e.message }); }
};

exports.getAttendanceReport = async (req, res) => {
    try {
        const { staffId, startDate, endDate } = req.query;
        const whereClause = {};
        if (staffId) whereClause.userId = staffId;
        if (startDate || endDate) Object.assign(whereClause, getDateFilter(startDate, endDate, 'date'));

        const attendance = await Attendance.findAll({
            where: whereClause,
            include: [{ model: User, as: 'user', attributes: ['name'] }],
            order: [['date', 'DESC']]
        });

        const data = attendance.map(a => ({
            date: a.date,
            name: a.user?.name,
            loginTime: '09:00 AM', // Placeholder if not strictly tracked
            logoutTime: '06:00 PM', // Placeholder
            totalHours: (a.totalWorkMinutes / 60).toFixed(2),
            status: a.currentStatus
        }));

        res.status(200).send(data);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};

// Detailed Leads Report

