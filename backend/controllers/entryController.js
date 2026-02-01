const db = require('../models');
const Entry = db.Entry;

exports.create = (req, res) => {
    Entry.create(req.body)
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message }));
};

exports.findAll = (req, res) => {
    Entry.findAll({ order: [['time', 'DESC']] })
        .then(data => res.send(data))
        .catch(err => res.status(500).send({ message: err.message }));
};
