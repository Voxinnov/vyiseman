const db = require('../models');
const LeadFee = db.LeadFee;
const LeadPayment = db.LeadPayment;
const Transaction = db.Transaction;
const Lead = db.Lead;

exports.getDetails = async (req, res) => {
    try {
        const leadId = req.params.leadId;
        let feeAccount = await LeadFee.findOne({
            where: { leadId: leadId },
            include: [{ model: LeadPayment, as: 'payments' }]
        });

        if (!feeAccount) {
            // Create silently if not exists
            feeAccount = await LeadFee.create({ leadId: leadId, totalFee: 0 });
            feeAccount.dataValues.payments = [];
        }

        res.json(feeAccount);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};

exports.updateFee = async (req, res) => {
    try {
        const leadId = req.params.leadId;
        const { totalFee, remarks } = req.body;

        let feeAccount = await LeadFee.findOne({ where: { leadId: leadId } });
        if (!feeAccount) {
            feeAccount = await LeadFee.create({ leadId, totalFee, remarks });
        } else {
            await feeAccount.update({ totalFee, remarks });
        }
        res.json(feeAccount);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};

exports.addPayment = async (req, res) => {
    try {
        const leadId = req.params.leadId;
        // ensure fee account exists
        let feeAccount = await LeadFee.findOne({ where: { leadId: leadId } });
        if (!feeAccount) {
            feeAccount = await LeadFee.create({ leadId, totalFee: 0 });
        }

        const amount = parseFloat(req.body.amount);
        const paymentDate = req.body.paymentDate || new Date();

        const payment = await LeadPayment.create({
            leadFeeId: feeAccount.id,
            amount: amount,
            remarks: req.body.remarks,
            paymentDate: paymentDate,
            mode: req.body.mode
        });

        // AUTO-ADD TO ACCOUNTS
        // Fetch lead for name
        const lead = await Lead.findByPk(leadId);
        const studentName = lead ? lead.name : 'Unknown Student';

        await Transaction.create({
            type: 'income',
            description: `Fee Receipt #${payment.id} - ${studentName}`,
            amount: amount,
            date: paymentDate,
            paymentMode: req.body.mode,
            reference: `FEE-${payment.id}`,
            studentName: studentName,
            course: lead ? lead.preferredCourse : ''
        });

        res.json(payment);
    } catch (error) {
        console.error("Error adding payment:", error);
        res.status(500).send({ message: error.message });
    }
};

exports.deletePayment = async (req, res) => {
    try {
        const id = req.params.id; // payment id
        await LeadPayment.destroy({ where: { id: id } });
        res.send({ message: "Payment deleted" });
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};
