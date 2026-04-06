const { authJwt } = require("../middleware");
const banks = require("../controllers/bankController.js");

module.exports = function (app) {
    app.use(function (req, res, next) {
        res.header(
            "Access-Control-Allow-Headers",
            "x-access-token, Origin, Content-Type, Accept"
        );
        next();
    });

    app.post("/api/banks", [authJwt.verifyToken, authJwt.hasPermission('banks_add')], banks.create);
    app.post("/api/banks/send-edit-otp", [authJwt.verifyToken], banks.sendEditOtp);
    app.get("/api/banks", [authJwt.verifyToken, authJwt.hasPermission('banks_view')], banks.findAll);
    app.get("/api/banks/:id", [authJwt.verifyToken, authJwt.hasPermission('banks_view')], banks.findOne);
    app.put("/api/banks/:id", [authJwt.verifyToken, authJwt.hasPermission('banks_edit')], banks.update);
    app.delete("/api/banks/:id", [authJwt.verifyToken, authJwt.hasPermission('banks_delete')], banks.delete);
};
