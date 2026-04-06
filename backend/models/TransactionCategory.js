module.exports = (sequelize, Sequelize) => {
    const TransactionCategory = sequelize.define("transaction_categories", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: Sequelize.STRING,
            allowNull: false,
            unique: true
        },
        type: {
            type: Sequelize.ENUM('income', 'expense'),
            defaultValue: 'expense'
        },

        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true
        }
    });

    return TransactionCategory;
};
