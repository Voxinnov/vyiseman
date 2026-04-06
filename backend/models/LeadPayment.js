module.exports = (sequelize, Sequelize) => {
    const LeadPayment = sequelize.define("lead_payments", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        leadFeeId: {
            type: Sequelize.INTEGER,
            allowNull: false
            // Association defined in index.js
        },
        amount: {
            type: Sequelize.DECIMAL(10, 2),
            allowNull: false
        },
        paymentDate: {
            type: Sequelize.DATEONLY,
            defaultValue: Sequelize.NOW
        },
        remarks: {
            type: Sequelize.STRING
        },
        mode: {
            type: Sequelize.STRING, // Cash, UPI, Bank Transfer
            defaultValue: 'Cash'
        },

        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true
        }
    });

    return LeadPayment;
};
