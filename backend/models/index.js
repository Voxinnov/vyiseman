const Sequelize = require('sequelize');


const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASS,
    {
        host: process.env.DB_HOST,
        dialect: 'mysql',
        logging: false,
        pool: {
            max: 5,
            min: 0,
            acquire: 30000,
            idle: 10000
        }
    }
);

const db = {};

db.Sequelize = Sequelize;
db.sequelize = sequelize;

// Import models
db.Role = require('./Role.js')(sequelize, Sequelize);
db.User = require('./User.js')(sequelize, Sequelize);
db.Lead = require('./Lead.js')(sequelize, Sequelize);
db.Transaction = require('./Transaction.js')(sequelize, Sequelize);
db.TransactionCategory = require('./TransactionCategory.js')(sequelize, Sequelize);
db.AccountLedger = require('./AccountLedger.js')(sequelize, Sequelize);
db.JournalEntry = require('./JournalEntry.js')(sequelize, Sequelize);
db.Entry = require('./Entry.js')(sequelize, Sequelize);
db.Bank = require('./Bank.js')(sequelize, Sequelize);
db.Organization = require('./Organization.js')(sequelize, Sequelize);
db.Course = require('./Course.js')(sequelize, Sequelize);
db.LeadStatus = require('./LeadStatus.js')(sequelize, Sequelize);
db.Group = require('./Group.js')(sequelize, Sequelize);
db.GroupMember = require('./GroupMember.js')(sequelize, Sequelize);
db.SubscriptionPayment = require('./SubscriptionPayment.js')(sequelize, Sequelize);

// Define Relationships
db.Organization.hasMany(db.SubscriptionPayment, { as: "payments", foreignKey: "organizationId" });
db.SubscriptionPayment.belongsTo(db.Organization, { as: "organization", foreignKey: "organizationId" });

db.Role.hasMany(db.User, { as: "users", foreignKey: "roleId" });
db.User.belongsTo(db.Role, { as: "user_role", foreignKey: "roleId" });

db.Organization.hasMany(db.User, { as: "users", foreignKey: "organizationId" });
db.User.belongsTo(db.Organization, { as: "organization", foreignKey: "organizationId" });

// Global Organization Associations
const modelsToAssociateWithOrg = [
    'Lead', 'Transaction', 'TransactionCategory', 'AccountLedger', 
    'JournalEntry', 'Entry', 'Bank', 'Course', 'LeadStatus', 
    'Group', 'FollowUp', 'Attendance', 'Leave', 'LeadFee', 'LeadPayment'
];

modelsToAssociateWithOrg.forEach(modelName => {
    if (db[modelName]) {
        db.Organization.hasMany(db[modelName], { foreignKey: 'organizationId' });
        db[modelName].belongsTo(db.Organization, { foreignKey: 'organizationId' });
    }
});

// User has many Leads
db.User.hasMany(db.Lead, { as: 'leads', foreignKey: 'assignedTo' });
db.Lead.belongsTo(db.User, { as: 'assignee', foreignKey: 'assignedTo' });

// JournalEntry relationships
db.AccountLedger.hasMany(db.JournalEntry, { as: 'debitEntries', foreignKey: 'debitLedgerId' });
db.AccountLedger.hasMany(db.JournalEntry, { as: 'creditEntries', foreignKey: 'creditLedgerId' });
db.JournalEntry.belongsTo(db.AccountLedger, { as: 'debitLedger', foreignKey: 'debitLedgerId' });
db.JournalEntry.belongsTo(db.AccountLedger, { as: 'creditLedger', foreignKey: 'creditLedgerId' });

db.FollowUp = require('./FollowUp.js')(sequelize, Sequelize);

db.Lead.hasMany(db.FollowUp, { as: "followups", foreignKey: "leadId" });
db.FollowUp.belongsTo(db.Lead, { as: "lead", foreignKey: "leadId" });

db.User.hasMany(db.FollowUp, { as: "submittedFollowups", foreignKey: "userId" });
db.FollowUp.belongsTo(db.User, { as: "submittedBy", foreignKey: "userId" });

db.Attendance = require('./Attendance.js')(sequelize, Sequelize);
db.User.hasMany(db.Attendance, { as: "attendances", foreignKey: "userId" });
db.Attendance.belongsTo(db.User, { as: "user", foreignKey: "userId" });

db.Leave = require('./Leave.js')(sequelize, Sequelize);
db.User.hasMany(db.Leave, { as: "leaves", foreignKey: "userId" });
db.Leave.belongsTo(db.User, { as: "user", foreignKey: "userId" });

db.LeadFee = require('./LeadFee.js')(sequelize, Sequelize);
db.LeadPayment = require('./LeadPayment.js')(sequelize, Sequelize);

db.Lead.hasOne(db.LeadFee, { as: "feeDetails", foreignKey: "leadId" });
db.LeadFee.belongsTo(db.Lead, { as: "lead", foreignKey: "leadId" });

db.LeadFee.hasMany(db.LeadPayment, { as: "payments", foreignKey: "leadFeeId" });
db.LeadPayment.belongsTo(db.LeadFee, { as: "feeAccount", foreignKey: "leadFeeId" });

db.Message = require('./Message.js')(sequelize, Sequelize);

// Message relationships
db.Message.belongsTo(db.User, { as: 'sender', foreignKey: 'senderId' });
db.Message.belongsTo(db.User, { as: 'receiver', foreignKey: 'receiverId' });
db.Message.belongsTo(db.Group, { as: 'group', foreignKey: 'groupId' });
db.Message.belongsTo(db.Message, { as: 'replyTo', foreignKey: 'replyToId' });


db.User.hasMany(db.Message, { as: 'sentMessages', foreignKey: 'senderId' });
db.User.hasMany(db.Message, { as: 'receivedMessages', foreignKey: 'receiverId' });

// Group relationships
db.Group.belongsTo(db.User, { as: 'creator', foreignKey: 'createdBy' });
db.Group.hasMany(db.Message, { as: 'messages', foreignKey: 'groupId' });

// Many-to-Many Group/User
db.User.belongsToMany(db.Group, { through: db.GroupMember, as: 'groups', foreignKey: 'userId' });
db.Group.belongsToMany(db.User, { through: db.GroupMember, as: 'members', foreignKey: 'groupId' });
db.GroupMember.belongsTo(db.User, { as: 'user', foreignKey: 'userId' });
db.GroupMember.belongsTo(db.Group, { as: 'group', foreignKey: 'groupId' });

module.exports = db;
