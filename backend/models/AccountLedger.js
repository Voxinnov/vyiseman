module.exports = (sequelize, Sequelize) => {
    const AccountLedger = sequelize.define("account_ledgers", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: Sequelize.STRING,
            allowNull: false
        },
        type: {
            type: Sequelize.ENUM('Asset', 'Liability', 'Equity', 'Income', 'Expense'),
            allowNull: false
        },
        initialBalance: {
            type: Sequelize.DECIMAL(10, 2),
            allowNull: false,
            defaultValue: 0
        },
        balance: {
            type: Sequelize.DECIMAL(15, 2),
            allowNull: false,
            defaultValue: 0
        },
        description: {
            type: Sequelize.STRING
        },

        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true
        }
    }, {
        indexes: [
            {
                unique: true,
                fields: ['name', 'organizationId']
            }
        ]
    });

    return AccountLedger;
};
