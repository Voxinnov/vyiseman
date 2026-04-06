module.exports = (sequelize, Sequelize) => {
    const Entry = sequelize.define("entries", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        type: {
            type: Sequelize.ENUM('IN', 'OUT'),
            allowNull: false
        },
        category: {
            type: Sequelize.STRING, // Courier, Staff, Visitor
            allowNull: false
        },
        name: {
            type: Sequelize.STRING, // Name of person or courier company
            allowNull: false
        },
        description: {
            type: Sequelize.STRING
        },
        time: {
            type: Sequelize.DATE,
            defaultValue: Sequelize.NOW
        },
        remarks: {
            type: Sequelize.TEXT
        },
        documentFiles: {
            type: Sequelize.TEXT, // JSON array of file paths
            defaultValue: '[]'
        },

        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true
        }
    });

    return Entry;
};

