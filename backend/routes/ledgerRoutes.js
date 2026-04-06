const { authJwt } = require("../middleware");
const accountLedger = require("../controllers/accountLedgerController.js");
const journalEntry = require("../controllers/journalEntryController.js");

module.exports = function (app) {
    app.use(function (req, res, next) {
        res.header(
            "Access-Control-Allow-Headers",
            "x-access-token, Origin, Content-Type, Accept"
        );
        next();
    });

    // Account Ledger Routes
    app.post("/api/ledgers/send-edit-otp", [authJwt.verifyToken, authJwt.hasPermission('accounts_ledger_create')], accountLedger.sendEditOtp);
    app.post("/api/ledgers", [authJwt.verifyToken, authJwt.hasPermission('accounts_ledger_create')], accountLedger.create);
    app.get("/api/ledgers", [authJwt.verifyToken], accountLedger.findAll); // Usually everyone needs to list ledegr names
    app.get("/api/ledgers/:id", [authJwt.verifyToken, authJwt.hasPermission('accounts_ledger_statement')], accountLedger.findOne);
    app.put("/api/ledgers/:id", [authJwt.verifyToken, authJwt.hasPermission('accounts_ledger_create')], accountLedger.update);
    app.get("/api/ledgers/:id/statement", [authJwt.verifyToken, authJwt.hasPermission('accounts_ledger_statement')], accountLedger.getStatement);

    // Journal Entry Routes
    app.post("/api/journal", [authJwt.verifyToken], journalEntry.create);
    app.get("/api/journal", [authJwt.verifyToken], journalEntry.findAll);
    app.get("/api/journal/next-voucher", [authJwt.verifyToken], journalEntry.getNextVoucher);
    app.get("/api/journal/:id", [authJwt.verifyToken], journalEntry.findOne);
    app.delete("/api/journal/:id", [authJwt.verifyToken], journalEntry.delete);
    app.get("/api/daybook", [authJwt.verifyToken], journalEntry.getDayBook);
    app.get("/api/daybook/all", [authJwt.verifyToken], journalEntry.getAllWithFees);
};
