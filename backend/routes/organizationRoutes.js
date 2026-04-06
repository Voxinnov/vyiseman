const { authJwt } = require("../middleware");
const controller = require("../controllers/organizationController");

module.exports = function(app) {
    app.use(function(req, res, next) {
        res.header(
            "Access-Control-Allow-Headers",
            "x-access-token, Origin, Content-Type, Accept"
        );
        next();
    });

    app.get("/api/organization", [authJwt.verifyToken], controller.getOrganization);

    app.put(
        "/api/organization",
        [authJwt.verifyToken, authJwt.isAdmin],
        controller.uploadLogo,
        controller.updateOrganization
    );
    app.get("/api/organization/public", controller.getPublicOrganization);
};
