const { verifyToken } = require("../middleware/authJwt");
const controller = require("../controllers/reportController");

module.exports = function (app) {
    app.use(function (req, res, next) {
        res.header(
            "Access-Control-Allow-Headers",
            "x-access-token, Origin, Content-Type, Accept"
        );
        next();
    });

    app.get("/api/reports/summary", [verifyToken], controller.getSummary);
    app.get("/api/reports/leads", [verifyToken], controller.getLeadsReport);
    app.get("/api/reports/financial", [verifyToken], controller.getFinancialReport);
    app.get("/api/reports/staff", [verifyToken], controller.getStaffReport);
    app.get("/api/reports/attendance", [verifyToken], controller.getAttendanceReport);

    // New Reporting Routes
    app.get("/api/reports/staff-leave", [verifyToken], controller.getStaffLeaveReport);
    app.get("/api/reports/staff-performance", [verifyToken], controller.getStaffPerformanceReport);
    app.get("/api/reports/fee-pending", [verifyToken], controller.getFeePendingReport);
    app.get("/api/reports/expense", [verifyToken], controller.getExpenseReport);
    app.get("/api/reports/accounts-overview", [verifyToken], controller.getAccountsOverview);
};
