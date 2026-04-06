module.exports = (sequelize, Sequelize) => {
    const Attendance = sequelize.define("attendance", {
        date: {
            type: Sequelize.DATEONLY,
            allowNull: false
        },
        sessions: {
            type: Sequelize.TEXT, // Stored as JSON string
            defaultValue: "[]"
        },
        totalWorkMinutes: {
            type: Sequelize.INTEGER,
            defaultValue: 0
        },
        currentStatus: {
            type: Sequelize.STRING,
            defaultValue: 'Offline' // Working, Lunch, Meeting, Offline
        },

        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true
        }
    });

    return Attendance;
};
