module.exports = (sequelize, Sequelize) => {
    const LeadStatus = sequelize.define("lead_statuses", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: Sequelize.STRING,
            allowNull: false
        },
        color: {
            type: Sequelize.STRING,
            defaultValue: '#3b82f6'
        },

        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true
        }
    });

    return LeadStatus;
};
