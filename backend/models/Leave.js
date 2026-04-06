module.exports = (sequelize, Sequelize) => {
    const Leave = sequelize.define("leaves", {
        type: {
            type: Sequelize.ENUM('CL', 'ECL', 'ML', 'PV'),
            allowNull: false
        },
        duration: {
            type: Sequelize.ENUM('Full Day', 'Half Day'),
            defaultValue: 'Full Day'
        },
        startDate: {
            type: Sequelize.DATEONLY,
            allowNull: false
        },
        endDate: {
            type: Sequelize.DATEONLY,
            allowNull: false
        },
        reason: {
            type: Sequelize.TEXT
        },
        status: {
            type: Sequelize.ENUM('Pending', 'Approved', 'Rejected'),
            defaultValue: 'Pending'
        },
        adminRemarks: {
            type: Sequelize.STRING
        },

        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true
        }
    });

    return Leave;
};
