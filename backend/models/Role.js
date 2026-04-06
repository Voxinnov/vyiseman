module.exports = (sequelize, Sequelize) => {
    const Role = sequelize.define("roles", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: Sequelize.STRING,
            allowNull: false
        },
        description: {
            type: Sequelize.STRING
        },
        permissions: {
            type: Sequelize.JSON, // Use JSON column for permissions list
            defaultValue: []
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

    return Role;
};
