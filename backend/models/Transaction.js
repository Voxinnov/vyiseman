module.exports = (sequelize, Sequelize) => {
    const Transaction = sequelize.define("transactions", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        type: {
            type: Sequelize.ENUM('income', 'expense'),
            allowNull: false
        },
        description: {
            type: Sequelize.STRING,
            allowNull: false
        },
        amount: {
            type: Sequelize.DECIMAL(10, 2),
            allowNull: false
        },
        date: {
            type: Sequelize.DATEONLY,
            defaultValue: Sequelize.NOW
        },
        category: {
            type: Sequelize.STRING // e.g., Advertisement, Office Expense
        },
        paymentMode: {
            type: Sequelize.STRING // Cash, Online, etc.
        },
        reference: {
            type: Sequelize.STRING
        },
        studentName: {
            type: Sequelize.STRING
        },
        course: {
            type: Sequelize.STRING
        },

        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true
        }
    });

    return Transaction;
};

