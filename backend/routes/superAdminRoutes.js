const { authJwt } = require("../middleware");
const controller = require("../controllers/superAdminController");

module.exports = function(app) {
    app.use(function(req, res, next) {
        res.header(
            "Access-Control-Allow-Headers",
            "x-access-token, Origin, Content-Type, Accept"
        );
        next();
    });

    // Organizations
    app.get(
        "/api/superadmin/organizations",
        [authJwt.verifyToken, authJwt.isSuperAdmin],
        controller.getAllOrganizations
    );
    app.post(
        "/api/superadmin/organizations",
        [authJwt.verifyToken, authJwt.isSuperAdmin],
        controller.createOrganization
    );
    app.put(
        "/api/superadmin/organizations/:id",
        [authJwt.verifyToken, authJwt.isSuperAdmin],
        controller.updateOrganization
    );
    app.delete(
        "/api/superadmin/organizations/:id",
        [authJwt.verifyToken, authJwt.isSuperAdmin],
        controller.deleteOrganization
    );

    // Users
    app.get(
        "/api/superadmin/users",
        [authJwt.verifyToken, authJwt.isSuperAdmin],
        controller.getAllUsers
    );
    app.post(
        "/api/superadmin/users",
        [authJwt.verifyToken, authJwt.isSuperAdmin],
        controller.createUser
    );

    // Roles
    app.get(
        "/api/superadmin/roles",
        [authJwt.verifyToken, authJwt.isSuperAdmin],
        controller.getAllRoles
    );

    // Billing
    app.get(
        "/api/superadmin/billing/payments",
        [authJwt.verifyToken, authJwt.isSuperAdmin],
        controller.getAllPayments
    );
    app.post(
        "/api/superadmin/billing/payments",
        [authJwt.verifyToken, authJwt.isSuperAdmin],
        controller.createPayment
    );
};
