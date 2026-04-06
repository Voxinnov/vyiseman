module.exports = (sequelize, Sequelize) => {
    const SubscriptionPayment = sequelize.define("subscription_payments", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: false
        },
        amount: {
            type: Sequelize.DECIMAL(10, 2),
            allowNull: false
        },
        currency: {
            type: Sequelize.STRING,
            defaultValue: 'INR'
        },
        paymentDate: {
            type: Sequelize.DATE,
            defaultValue: Sequelize.NOW
        },
        planName: {
            type: Sequelize.STRING,
            defaultValue: 'Monthly Subscription'
        },
        userCount: {
            type: Sequelize.INTEGER,
            allowNull: false
        },
        ratePerUser: {
            type: Sequelize.DECIMAL(10, 2),
            defaultValue: 0
        },
        months: {
            type: Sequelize.INTEGER,
            defaultValue: 1
        },
        paymentMethod: {
            type: Sequelize.STRING, // Cash, Bank, Online
            defaultValue: 'Bank Transfer'
        },
        transactionRef: {
            type: Sequelize.STRING
        },
        status: {
            type: Sequelize.STRING, // Completed, Pending
            defaultValue: 'Completed'
        },
        receiptNumber: {
            type: Sequelize.STRING,
            unique: true
        }
    });

    return SubscriptionPayment;
};
