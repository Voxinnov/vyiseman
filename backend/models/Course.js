module.exports = (sequelize, Sequelize) => {
    const Course = sequelize.define("courses", {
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
        status: {
            type: Sequelize.ENUM('Active', 'Inactive'),
            defaultValue: 'Active'
        },

        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true
        }
    });

    return Course;
};
