module.exports = (sequelize, Sequelize) => {
    const User = sequelize.define("users", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: Sequelize.STRING,
            allowNull: false
        },
        email: {
            type: Sequelize.STRING,
            unique: true,
            allowNull: false
        },
        password: {
            type: Sequelize.STRING,
            allowNull: false
        },
        role: {
            type: Sequelize.STRING,
            defaultValue: 'staff'
        },
        isActive: {
            type: Sequelize.BOOLEAN,
            defaultValue: true
        },
        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true // SuperAdmin might not belong to a specific org, or we can have a default one
        },
        isSuperAdmin: {
            type: Sequelize.BOOLEAN,
            defaultValue: false
        }
    });

    return User;
};
