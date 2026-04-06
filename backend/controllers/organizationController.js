const db = require("../models");
const Organization = db.Organization;
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join(__dirname, '../uploads/logo');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, 'logo-' + uniqueSuffix + ext);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

exports.uploadLogo = upload.single('logo');

exports.getOrganization = async (req, res) => {
    try {
        let organization = await Organization.findByPk(req.organizationId);
        if (!organization) {
             return res.status(404).send({ message: "Organization not found" });
        }
        res.status(200).send(organization);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};

exports.updateOrganization = async (req, res) => {
    try {
        let organization = await Organization.findByPk(req.organizationId);
        const updateData = {
            name: req.body.name,
            address: req.body.address,
            contactNumber: req.body.contactNumber,
            email: req.body.email,
            website: req.body.website,
            gstNumber: req.body.gstNumber
        };

        if (req.file) {
            updateData.logo = `/uploads/logo/${req.file.filename}`;
        }

        if (organization) {
            await organization.update(updateData);
        } else {
             return res.status(404).send({ message: "Organization not found" });
        }

        res.status(200).send({ message: "Organization updated successfully!", organization });
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};
exports.getPublicOrganization = async (req, res) => {
    try {
        // Return the main organization (usually ID 1) for the login page
        const organization = await Organization.findByPk(1, {
            attributes: ['name', 'logo']
        });
        if (!organization) {
             return res.status(404).send({ message: "Organization not found" });
        }
        res.status(200).send(organization);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};
