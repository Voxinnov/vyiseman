const db = require('../models');
const Lead = db.Lead;
const Transaction = db.Transaction;
const User = db.User;
const Attendance = db.Attendance;
const LeadFee = db.LeadFee;
const LeadPayment = db.LeadPayment;
const { Op } = require('sequelize');

exports.getSummary = async (req, res) => {
    try {
        // --- FETCH RAW DATA ---
        // Fetch all leads with minimal attributes to aggregate in JS app-layer
        // This avoids strict SQL GROUP BY issues and is performant enough for < 10k records
        const leads = await Lead.findAll({
            attributes: ['id', 'status', 'source', 'preferredCourse']
        });

        const totalLeads = leads.length;

        // JS Aggregation helpers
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


        // --- FINANCIAL STATISTICS ---
        const income = await Transaction.sum('amount', { where: { type: 'income' } }) || 0;
        const expense = await Transaction.sum('amount', { where: { type: 'expense' } }) || 0;

        const totalAgreedFees = await LeadFee.sum('totalFee') || 0;
        const totalCollectedFees = await LeadPayment.sum('amount') || 0;
        const pendingFees = totalAgreedFees - totalCollectedFees;


        // --- STAFF STATISTICS ---
        const totalStaff = await User.count({ where: { role: 'staff' } });

        // Present Today
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);

        const presentToday = await Attendance.count({
            where: {
                date: {
                    [Op.between]: [startOfDay, endOfDay]
                },
                currentStatus: { [Op.ne]: 'Offline' } // Count users who are Working, Lunch, Meeting, etc.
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

// Detailed Leads Report
exports.getLeadsReport = async (req, res) => {
    try {
        const leads = await Lead.findAll({
            include: [{ model: User, as: 'assignee', attributes: ['id', 'name', 'email'] }],
            order: [['createdAt', 'DESC']]
        });

        const reportData = leads.map(lead => ({
            id: lead.id,
            name: lead.name,
            phone: lead.phone,
            alternativePhone: lead.alternativePhone,
            email: lead.email || '',
            address: lead.address,
            pincode: lead.pincode,
            preferredCourse: lead.preferredCourse,
            status: lead.status,
            followUpStatus: lead.followUpStatus,
            source: lead.source,
            assignedTo: lead.assignee?.name || 'Unassigned',
            fathersName: lead.fathersName,
            mothersName: lead.mothersName,
            dob: lead.dob,
            religion: lead.religion,
            caste: lead.caste,
            economicallyBackward: lead.economicallyBackward,
            createdAt: lead.createdAt,
            updatedAt: lead.updatedAt
        }));

        res.status(200).send(reportData);
    } catch (error) {
        console.error("Leads Report Error:", error);
        res.status(500).send({ message: error.message || "Internal Server Error" });
    }
};

// Detailed Financial Report
exports.getFinancialReport = async (req, res) => {
    try {
        const transactions = await Transaction.findAll({
            order: [['createdAt', 'DESC']]
        });

        const leadFees = await LeadFee.findAll({
            include: [
                {
                    model: Lead,
                    as: 'lead',
                    attributes: ['id', 'name', 'preferredCourse']
                },
                {
                    model: LeadPayment,
                    as: 'payments',
                    attributes: ['id', 'amount', 'paymentDate', 'mode', 'remarks']
                }
            ]
        });

        const feeReport = leadFees.map(fee => {
            const totalPaid = fee.payments ? fee.payments.reduce((sum, p) => sum + parseFloat(p.amount), 0) : 0;
            return {
                leadId: fee.leadId,
                studentName: fee.lead?.name || 'N/A',
                course: fee.lead?.preferredCourse || 'N/A',
                totalFee: parseFloat(fee.totalFee),
                paidAmount: totalPaid,
                balanceAmount: parseFloat(fee.totalFee) - totalPaid,
                remarks: fee.remarks || '',
                payments: fee.payments || []
            };
        });

        res.status(200).send({
            transactions,
            feeDetails: feeReport
        });
    } catch (error) {
        console.error("Financial Report Error:", error);
        res.status(500).send({ message: error.message || "Internal Server Error" });
    }
};

// Detailed Staff Report
exports.getStaffReport = async (req, res) => {
    try {
        const staff = await User.findAll({
            where: { role: 'staff' },
            attributes: ['id', 'name', 'email', 'role', 'isActive', 'createdAt']
        });

        const reportData = await Promise.all(staff.map(async (user) => {
            const totalLeads = await Lead.count({ where: { assignedTo: user.id } });

            // Count attendance days for current month
            const startOfMonth = new Date();
            startOfMonth.setDate(1);
            startOfMonth.setHours(0, 0, 0, 0);

            const attendanceDays = await Attendance.count({
                where: {
                    userId: user.id,
                    date: { [Op.gte]: startOfMonth }
                }
            });

            return {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                isActive: user.isActive,
                assignedLeads: totalLeads,
                attendanceDaysThisMonth: attendanceDays,
                joinedDate: user.createdAt
            };
        }));

        res.status(200).send(reportData);
    } catch (error) {
        console.error("Staff Report Error:", error);
        res.status(500).send({ message: error.message || "Internal Server Error" });
    }
};

// Detailed Attendance Report
exports.getAttendanceReport = async (req, res) => {
    try {
        const { month, year } = req.query;

        let startDate = new Date();
        let endDate = new Date();

        if (month && year) {
            startDate = new Date(year, month - 1, 1);
            endDate = new Date(year, month, 0, 23, 59, 59);
        } else {
            // Current month
            startDate.setDate(1);
            startDate.setHours(0, 0, 0, 0);
            endDate.setDate(endDate.getDate());
            endDate.setHours(23, 59, 59, 999);
        }

        const attendance = await Attendance.findAll({
            where: {
                date: {
                    [Op.between]: [startDate, endDate]
                }
            },
            include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email'] }],
            order: [['date', 'DESC'], ['userId', 'ASC']]
        });

        const reportData = attendance.map(record => ({
            date: record.date,
            userId: record.userId,
            userName: record.user?.name || 'Unknown',
            userEmail: record.user?.email || '',
            currentStatus: record.currentStatus,
            totalWorkMinutes: record.totalWorkMinutes,
            workHours: (record.totalWorkMinutes / 60).toFixed(2),
            createdAt: record.createdAt
        }));

        res.status(200).send(reportData);
    } catch (error) {
        console.error("Attendance Report Error:", error);
        res.status(500).send({ message: error.message || "Internal Server Error" });
    }
};
