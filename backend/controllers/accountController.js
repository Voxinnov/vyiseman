const db = require('../models');
const Transaction = db.Transaction;

exports.create = (req, res) => {
    const payload = { ...req.body, organizationId: req.organizationId };
    Transaction.create(payload)
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message }));
};

exports.findAll = (req, res) => {
    let whereClause = {};
    if (req.organizationId) {
        whereClause.organizationId = req.organizationId;
    }
    
    Transaction.findAll({ 
        where: whereClause,
        order: [['date', 'DESC']] 
    })
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message }));
};

exports.getSummary = async (req, res) => {
    try {
        let whereClause = {};
        if (req.organizationId) {
            whereClause.organizationId = req.organizationId;
        }

        const income = await Transaction.sum('amount', { 
            where: { ...whereClause, type: 'income' } 
        }) || 0;
        
        const expense = await Transaction.sum('amount', { 
            where: { ...whereClause, type: 'expense' } 
        }) || 0;

        res.send({ income, expense, balance: income - expense });
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.delete = (req, res) => {
    const id = req.params.id;
    let whereClause = { id: id };
    if (req.organizationId) {
        whereClause.organizationId = req.organizationId;
    }

    Transaction.destroy({ where: whereClause })
        .then(num => {
            if (num == 1) res.send({ message: "Transaction deleted successfully!" });
            else res.send({ message: `Cannot delete Transaction with id=${id}. Maybe not found or not authorized!` });
        })
        .catch(err => res.status(500).send({ message: "Could not delete Transaction with id=" + id }));
};

exports.getCategories = (req, res) => {
    const TransactionCategory = db.TransactionCategory;
    TransactionCategory.findAll()
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message }));
};

exports.addCategory = (req, res) => {
    const TransactionCategory = db.TransactionCategory;
    TransactionCategory.create(req.body)
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message }));
};
