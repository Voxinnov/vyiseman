module.exports = (sequelize, Sequelize) => {
    const Lead = sequelize.define("leads", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        // Personal Details
        name: {
            type: Sequelize.STRING,
            allowNull: false
        },
        phone: {
            type: Sequelize.STRING,
            allowNull: false
        },
        alternativePhone: {
            type: Sequelize.STRING
        },
        address: {
            type: Sequelize.TEXT
        },
        pincode: { // Added
            type: Sequelize.STRING
        },
        fathersName: {
            type: Sequelize.STRING
        },
        mothersName: {
            type: Sequelize.STRING
        },
        economicallyBackward: {
            type: Sequelize.STRING
        },
        dob: {
            type: Sequelize.DATEONLY
        },
        religion: {
            type: Sequelize.STRING
        },
        caste: { // Added
            type: Sequelize.STRING
        },
        maritalStatus: {
            type: Sequelize.STRING
        },
        bloodGroup: { // Added
            type: Sequelize.STRING
        },
        aadharNumber: {
            type: Sequelize.STRING
        },
        aadharLinkedPhone: {
            type: Sequelize.STRING
        },
        gender: {
            type: Sequelize.STRING
        },

        // Course Details
        preferredCourse: {
            type: Sequelize.STRING
        },
        followUpStatus: {
            type: Sequelize.STRING,
            defaultValue: 'Pending'
        },
        admissionStatus: {
            type: Sequelize.STRING,
            defaultValue: 'Pending'
        },
        college: {
            type: Sequelize.STRING
        },
        university: {
            type: Sequelize.STRING
        },
        batch: {
            type: Sequelize.STRING
        },
        registerNumber: {
            type: Sequelize.STRING
        },
        paidToCollege: {
            type: Sequelize.DECIMAL(10, 2),
            defaultValue: 0.00
        },
        telecallerIncentive: {
            type: Sequelize.DECIMAL(10, 2),
            defaultValue: 0.00
        },
        receivedOriginalCertificate: {
            type: Sequelize.BOOLEAN,
            defaultValue: false
        },

        // Dynamic Qualifications stored as JSON string
        qualificationsList: {
            type: Sequelize.TEXT
        },

        // Legacy/Direct Access Fields
        lastQualificationBoard: {
            type: Sequelize.STRING
        },

        // System Fields
        location: {
            type: Sequelize.STRING
        },
        interest: {
            type: Sequelize.STRING
        },
        source: {
            type: Sequelize.STRING
        },
        status: {
            type: Sequelize.ENUM('New', 'Contacted', 'Interested', 'Not Interested', 'Follow-up', 'Converted', 'Closed'),
            defaultValue: 'New'
        },
        remarks: {
            type: Sequelize.TEXT
        },
        assignedTo: {
            type: Sequelize.INTEGER
        },
        state: {
            type: Sequelize.STRING
        },

        organizationId: {
            type: Sequelize.INTEGER,
            allowNull: true
        }
    });

    return Lead;
};
