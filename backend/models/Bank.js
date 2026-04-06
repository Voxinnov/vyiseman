module.exports = (sequelize, Sequelize) => {
    const Bank = sequelize.define("banks", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        accountName: {
            type: Sequelize.STRING,
            allowNull: false
        },
        bankName: {
            type: Sequelize.STRING,
            allowNull: false
        },
        accountNumber: {
            type: Sequelize.STRING,
            allowNull: false,
            unique: true
        },
        ifscCode: {
            type: Sequelize.STRING
        },
        branch: {
            type: Sequelize.STRING
        },
        balance: {
            type: Sequelize.DECIMAL(15, 2),
            allowNull: false,
            defaultValue: 0
        },
        status: {
            type: Sequelize.ENUM('Active', 'Inactive'),
            defaultValue: 'Active'
        },

        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true
        }
    });

    return Bank;
};
