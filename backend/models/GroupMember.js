module.exports = (sequelize, Sequelize) => {
    const GroupMember = sequelize.define("group_members", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },

        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true
        }
    });

    return GroupMember;
};
