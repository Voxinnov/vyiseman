require('dotenv').config();
const db = require('./models');
const bcrypt = require('bcryptjs');

const seedMetadata = async () => {
    try {
        await db.sequelize.sync();

        // Create Admin User
        const adminEmail = 'admin@vyiseman.com';
        const existingAdmin = await db.User.findOne({ where: { email: adminEmail } });

        if (!existingAdmin) {
            const hashedPassword = await bcrypt.hash('admin123', 8);
            await db.User.create({
                name: 'System Admin',
                email: adminEmail,
                password: hashedPassword,
                role: 'admin',
                isActive: true
            });
            console.log('Admin user created: admin@vyiseman.com / admin123');
        } else {
            console.log('Admin user already exists.');
        }

        // Create Sample Staff
        const staffEmail = 'staff@vyiseman.com';
        const existingStaff = await db.User.findOne({ where: { email: staffEmail } });

        if (!existingStaff) {
            const hashedPassword = await bcrypt.hash('staff123', 8);
            await db.User.create({
                name: 'John Staff',
                email: staffEmail,
                password: hashedPassword,
                role: 'staff',
                isActive: true
            });
            console.log('Staff user created: staff@vyiseman.com / staff123');
        }

        process.exit();
    } catch (error) {
        console.error('Seeding failed:', error);
        process.exit(1);
    }
};

seedMetadata();
