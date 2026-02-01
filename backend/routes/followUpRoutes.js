const { authJwt } = require("../middleware");
const controller = require("../controllers/followUpController");

module.exports = function (app) {
    app.use(function (req, res, next) {
        res.header(
            "Access-Control-Allow-Headers",
            "x-access-token, Origin, Content-Type, Accept"
        );
        next();
    });

    app.post("/api/followups", [authJwt.verifyToken], controller.create);
    app.get("/api/leads/:leadId/followups", [authJwt.verifyToken], controller.findAllByLead);
};
