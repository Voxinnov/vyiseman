const { authJwt } = require("../middleware");
const controller = require("../controllers/roleController");

module.exports = function (app) {
    app.use(function (req, res, next) {
        res.header(
            "Access-Control-Allow-Headers",
            "x-access-token, Origin, Content-Type, Accept"
        );
        next();
    });

    app.get("/api/roles/permissions", [authJwt.verifyToken], controller.getPermissions);
    app.post("/api/roles", [authJwt.verifyToken, authJwt.isAdmin], controller.create);
    app.get("/api/roles", [authJwt.verifyToken], controller.findAll);
    app.get("/api/roles/:id", [authJwt.verifyToken], controller.findOne);
    app.put("/api/roles/:id", [authJwt.verifyToken, authJwt.isAdmin], controller.update);
    app.delete("/api/roles/:id", [authJwt.verifyToken, authJwt.isAdmin], controller.delete);
};
