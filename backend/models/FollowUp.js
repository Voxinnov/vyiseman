module.exports = (sequelize, Sequelize) => {
    const FollowUp = sequelize.define("followups", {
        title: {
            type: Sequelize.STRING,
            allowNull: false
        },
        remarks: {
            type: Sequelize.TEXT
        },
        nextFollowUpDate: {
            type: Sequelize.DATEONLY
        },

        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true
        }
    });

    return FollowUp;
};
