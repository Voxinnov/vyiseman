require('dotenv').config();
const db = require("./models");
const Organization = db.Organization;

const checkLogo = async () => {
    try {
        const organization = await Organization.findByPk(1);
        if (organization) {
            console.log("Current Organization Name:", organization.name);
            console.log("Current Organization Logo:", organization.logo);
        } else {
            console.log("Organization ID 1 not found.");
        }
        process.exit();
    } catch (error) {
        console.error("Error checking logo:", error);
        process.exit(1);
    }
};

checkLogo();
