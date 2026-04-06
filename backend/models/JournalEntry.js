module.exports = (sequelize, Sequelize) => {
    const JournalEntry = sequelize.define("journal_entries", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        date: {
            type: Sequelize.DATEONLY,
            allowNull: false,
            defaultValue: Sequelize.NOW
        },
        voucherNo: {
            type: Sequelize.STRING,
            allowNull: false
        },
        voucherType: {
            type: Sequelize.ENUM('Journal', 'Contra', 'Payment', 'Receipt', 'Sales', 'Purchase', 'Cash', 'Bank'),
            allowNull: false,
            defaultValue: 'Cash'
        },
        bankDetails: {
            type: Sequelize.STRING
        },
        bankId: {
            type: Sequelize.INTEGER
        },
        amount: {
            type: Sequelize.DECIMAL(10, 2),
            allowNull: false
        },
        narration: {
            type: Sequelize.TEXT
        },
        gstNumber: {
            type: Sequelize.STRING
        },
        category: {
            type: Sequelize.STRING
        },
        transactionType: {
            type: Sequelize.ENUM('Payment', 'Receipt'),
            defaultValue: 'Payment'
        },
        transactionMode: {
            type: Sequelize.ENUM('Cash', 'IMPS', 'NEFT', 'RTGS', 'UPI', 'Cheque', 'Demand Draft', 'Other'),
            defaultValue: 'Cash'
        },
        toWhom: {
            type: Sequelize.STRING
        },
        closingBalance: {
            type: Sequelize.DECIMAL(10, 2),
            defaultValue: 0
        },
        debitLedgerId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            references: {
                model: 'account_ledgers',
                key: 'id'
            }
        },
        creditLedgerId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            references: {
                model: 'account_ledgers',
                key: 'id'
            }
        },

        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true
        }
    });

    return JournalEntry;
};
