module.exports = (sequelize, Sequelize) => {
    const LeadFee = sequelize.define("lead_fees", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        leadId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            references: {
                model: 'leads', // Assumes table name is 'leads'
                key: 'id'
            }
        },
        totalFee: {
            type: Sequelize.DECIMAL(10, 2),
            defaultValue: 0.00
        },
        remarks: {
            type: Sequelize.TEXT
        },

        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true
        }
    });

    return LeadFee;
};
