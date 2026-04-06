const db = require('../models');
const Entry = db.Entry;
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join(__dirname, '../uploads/documents');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, uniqueSuffix + ext);
    }
});

const fileFilter = (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx|ppt|pptx/;
    const ext = path.extname(file.originalname).toLowerCase().slice(1);
    if (allowed.test(ext)) cb(null, true);
    else cb(new Error('File type not allowed'), false);
};

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB per file
});

// Multer middleware for up to 20 document files (doc_0, doc_1, ...)
const uploadDocs = upload.any();

exports.create = (req, res) => {
    uploadDocs(req, res, async (err) => {
        if (err) return res.status(400).send({ message: err.message });

        try {
            // Collect uploaded file paths keyed by field name (doc_0, doc_1, ...)
            const fileMap = {};
            if (req.files && req.files.length > 0) {
                req.files.forEach(f => {
                    fileMap[f.fieldname] = `/uploads/documents/${f.filename}`;
                });
            }

            // Build documentFiles array in document order
            const documentFiles = [];
            let i = 0;
            while (fileMap[`doc_${i}`] !== undefined || req.body[`doc_${i}`] !== undefined) {
                documentFiles.push(fileMap[`doc_${i}`] || null);
                i++;
            }

            const payload = {
                type: req.body.type,
                category: req.body.category,
                name: req.body.name,
                description: req.body.description,
                remarks: req.body.remarks,
                documentFiles: JSON.stringify(documentFiles)
            };

            const data = await Entry.create(payload);
            res.send(data);
        } catch (error) {
            res.status(500).send({ message: error.message });
        }
    });
};

exports.findAll = (req, res) => {
    Entry.findAll({ order: [['time', 'DESC']] })
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message }));
};

// Simple in-memory store for OTPs (In production, use Redis or DB with expiration)
const otpStore = {};

exports.sendOtp = (req, res) => {
    const { mobile } = req.body;
    if (!mobile) return res.status(400).send({ message: "Mobile number is required." });
    
    // Generate a Random 4-digit OTP
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    
    // Store it
    otpStore[mobile] = {
        otp: otp,
        expiresAt: Date.now() + 10 * 60 * 1000 // 10 minutes expiry
    };

    // Simulate SMS Sending (You can integrate msg91 or Twilio here later)
    console.log(`[SMS MOCK] Sending OTP ${otp} to mobile ${mobile}`);

    // Returning OTP in response ONLY for testing/mock purposes 
    // (Remove it from response payload in production when an SMS gateway is integrated)
    res.send({ message: "OTP sent successfully.", mockOtp: otp });
};

exports.verifyOtp = (req, res) => {
    const { mobile, otp } = req.body;
    if (!mobile || !otp) return res.status(400).send({ message: "Mobile and OTP are required." });

    const record = otpStore[mobile];
    if (!record) {
        return res.status(400).send({ message: "No OTP sent to this mobile number, or it has expired." });
    }

    if (Date.now() > record.expiresAt) {
        delete otpStore[mobile];
        return res.status(400).send({ message: "OTP has expired." });
    }

    if (record.otp === otp) {
        // Success
        delete otpStore[mobile];
        return res.send({ message: "OTP verified successfully." });
    } else {
        return res.status(400).send({ message: "Invalid OTP." });
    }
};
