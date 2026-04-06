module.exports = (sequelize, Sequelize) => {
    const Message = sequelize.define("messages", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        content: {
            type: Sequelize.TEXT,
            allowNull: false
        },
        isRead: {
            type: Sequelize.BOOLEAN,
            defaultValue: false
        },
        groupId: {
            type: Sequelize.INTEGER,
            allowNull: true
        },
        attachmentUrl: {
            type: Sequelize.STRING,
            allowNull: true
        },
        attachmentType: {
            type: Sequelize.STRING, // e.g., 'image/png', 'application/pdf'
            allowNull: true
        },
        replyToId: {
            type: Sequelize.INTEGER,
            allowNull: true
        },

        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true
        }
    });



    return Message;
};
