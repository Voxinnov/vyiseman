const db = require("../models");
const Attendance = db.Attendance;
const User = db.User;

const getTodayDate = () => new Date().toISOString().split('T')[0];

exports.action = async (req, res) => {
    // Action: 'CHECK_IN', 'CHECK_OUT', 'STATUS_CHANGE'
    // Status: 'Working', 'Lunch', 'Meeting'
    const { action, status } = req.body;
    const userId = req.userId;
    const date = getTodayDate();
    const now = new Date();

    try {
        let record = await Attendance.findOne({ where: { userId, date, organizationId: req.organizationId } });

        if (!record) {
            record = await Attendance.create({
                userId, date, sessions: '[]', currentStatus: 'Offline', totalWorkMinutes: 0, organizationId: req.organizationId
            });
        }

        let sessions = [];
        try { sessions = JSON.parse(record.sessions); } catch (e) { }

        // 1. Close current session if open
        if (sessions.length > 0) {
            let last = sessions[sessions.length - 1];
            if (!last.end) {
                last.end = now;
                // Update Minutes if it was Working
                if (last.type === 'Working') {
                    const diffMs = new Date(last.end) - new Date(last.start);
                    if (diffMs > 0) record.totalWorkMinutes += Math.floor(diffMs / 60000);
                }
            }
        }

        // 2. Start new session
        if (action === 'CHECK_IN' || action === 'STATUS_CHANGE') {
            const newType = status || 'Working';
            sessions.push({ start: now, end: null, type: newType });
            record.currentStatus = newType;
        } else if (action === 'CHECK_OUT') {
            record.currentStatus = 'Offline';
        }

        record.sessions = JSON.stringify(sessions);
        await record.save();

        res.send(record);
    } catch (err) {
        console.error("Attendance Error:", err);
        res.status(500).send({ message: err.message });
    }
};

exports.getToday = (req, res) => {
    const userId = req.userId;
    const date = getTodayDate();
    Attendance.findOne({ where: { userId, date, organizationId: req.organizationId } })
        .then(data => {
            if (!data) res.send({ currentStatus: 'Offline', totalWorkMinutes: 0, sessions: '[]' });
            else res.send(data);
        })
        .catch(err => res.status(500).send({ message: err.message }));
};

const Op = db.Sequelize.Op;

// ... existing code ...

exports.getAll = (req, res) => {
    const date = req.query.date || getTodayDate();
    Attendance.findAll({
        where: { date, organizationId: req.organizationId },
        include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email'] }]
    }).then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message }));
};

exports.getMyHistory = (req, res) => {
    const userId = req.userId;
    const { month, year } = req.query;

    if (!month || !year) return res.status(400).send({ message: "Month and Year required" });

    const start = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const end = `${year}-${String(month).padStart(2, '0')}-${lastDay}`;

    Attendance.findAll({
        where: {
            userId: userId,
            organizationId: req.organizationId,
            date: { [Op.between]: [start, end] }
        },
        order: [['date', 'DESC']]
    })
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message }));
};
