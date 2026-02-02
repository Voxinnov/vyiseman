const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const db = require('./models');
const authRoutes = require('./routes/authRoutes');
// Import other routes later

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:5174', 'http://127.0.0.1:5174'],
  credentials: true
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to VYISEMAN API' });
});

app.use('/api/auth', authRoutes);
require('./routes/leadRoutes')(app);
require('./routes/staffRoutes')(app);
require('./routes/accountRoutes')(app);
require('./routes/entryRoutes')(app);
require('./routes/roleRoutes')(app);
require('./routes/userRoutes')(app);
require('./routes/followUpRoutes')(app);
require('./routes/attendanceRoutes')(app);
require('./routes/leaveRoutes')(app);
require('./routes/leadFeeRoutes')(app);
require('./routes/reportRoutes')(app);

// Error Handling Middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Something broke!');
});

// Sync Database and Start Server
db.sequelize.sync({ alter: { drop: false } }).then(() => {
  console.log('Database connected and synced');
  initial();
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}).catch(err => {
  console.error('Failed to sync database:', err);
});

function initial() {
  const Role = db.Role;
  Role.create({
    id: 1,
    name: "admin",
    description: "Administrator",
    permissions: ["*"]
  }).catch(() => { }); // Ignore error if exists

  Role.create({
    id: 2,
    name: "staff",
    description: "Staff",
    permissions: ["leads_view", "leads_create", "leads_edit", "dashboard_view"]
  }).catch(() => { });

  Role.create({
    id: 3,
    name: "manager",
    description: "Manager",
    permissions: ["leads_view", "leads_create", "leads_edit", "leads_delete", "dashboard_view", "staff_view"]
  }).catch(() => { });

  Role.create({
    id: 4,
    name: "accounts",
    description: "Accounts Team",
    permissions: ["accounts_view", "accounts_manage", "dashboard_view"]
  }).catch(() => { });
}
