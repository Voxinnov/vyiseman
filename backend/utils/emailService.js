const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: process.env.SMTP_PORT == 465, // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

exports.sendMail = async (to, subject, text) => {
    try {
        if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
            console.warn('[Mock Email] SMTP credentials not fully configured. Logging email instead.');
            console.log(`\n=== EMAIL TO: ${to} ===\nSUBJECT: ${subject}\n\n${text}\n======================\n`);
            return true;
        }

        const info = await transporter.sendMail({
            from: `"Vyiseman Admin" <${process.env.SMTP_USER}>`,
            to: to,
            subject: subject,
            text: text,
        });

        console.log('Message sent: %s', info.messageId);
        return true;
    } catch (error) {
        console.error('Error sending email:', error);
        return false;
    }
};
