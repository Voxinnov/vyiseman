const db = require('./models');

async function makeSuperAdmin(email) {
    try {
        const user = await db.User.findOne({ where: { email } });
        if (!user) {
            console.error(`User with email ${email} not found.`);
            return;
        }

        user.isSuperAdmin = true;
        // Also ensure they have the superadmin role id if possible
        const role = await db.Role.findOne({ where: { name: 'superadmin' } });
        if (role) {
            user.roleId = role.id;
        }
        
        await user.save();
        console.log(`User ${email} is now a Super Admin.`);
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

const email = process.argv[2];
if (!email) {
    console.log("Please provide an email: node makeSuperAdmin.js <email>");
    process.exit();
}

makeSuperAdmin(email);
