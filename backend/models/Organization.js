module.exports = (sequelize, Sequelize) => {
    const Organization = sequelize.define("organizations", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: Sequelize.STRING,
            allowNull: false
        },
        address: {
            type: Sequelize.TEXT
        },
        logo: {
            type: Sequelize.STRING
        },
        contactNumber: {
            type: Sequelize.STRING
        },
        email: {
            type: Sequelize.STRING
        },
        website: {
            type: Sequelize.STRING
        },
        gstNumber: {
            type: Sequelize.STRING
        },
        maxUsers: {
            type: Sequelize.INTEGER,
            defaultValue: 5
        },
        status: {
            type: Sequelize.ENUM('Active', 'Inactive', 'Suspended'),
            defaultValue: 'Active'
        },
        expiryDate: {
            type: Sequelize.DATE
        },
        ratePerUser: {
            type: Sequelize.DECIMAL(10, 2),
            defaultValue: 0
        }
    });

    return Organization;
};
