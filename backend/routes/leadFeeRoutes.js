const { verifyToken } = require("../middleware/authJwt");
const controller = require("../controllers/leadFeeController");

module.exports = function (app) {
    app.use(function (req, res, next) {
        res.header(
            "Access-Control-Allow-Headers",
            "x-access-token, Origin, Content-Type, Accept"
        );
        next();
    });

    // Lead Fee Endpoints
    app.get("/api/lead-fee/:leadId", [verifyToken], controller.getDetails);
    app.post("/api/lead-fee/:leadId/update", [verifyToken], controller.updateFee);
    app.post("/api/lead-fee/:leadId/payment", [verifyToken], controller.addPayment);
    app.delete("/api/lead-fee/payment/:id", [verifyToken], controller.deletePayment);
};
