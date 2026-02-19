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
db.Entry = require('./Entry.js')(sequelize, Sequelize);

// Define Relationships
db.Role.hasMany(db.User, { as: "users", foreignKey: "roleId" });
db.User.belongsTo(db.Role, { as: "user_role", foreignKey: "roleId" });

// User has many Leads
db.User.hasMany(db.Lead, { as: 'leads', foreignKey: 'assignedTo' });
db.Lead.belongsTo(db.User, { as: 'assignee', foreignKey: 'assignedTo' });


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

module.exports = db;
