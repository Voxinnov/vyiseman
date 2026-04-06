const { authJwt } = require("../middleware");
const controller = require("../controllers/statusController");

module.exports = function (app) {
    app.use(function (req, res, next) {
        res.header(
            "Access-Control-Allow-Headers",
            "x-access-token, Origin, Content-Type, Accept"
        );
        next();
    });

    app.get("/api/statuses", [authJwt.verifyToken], controller.findAll);
    app.get("/api/statuses/:id", [authJwt.verifyToken], controller.findOne);
    app.post("/api/statuses", [authJwt.verifyToken, authJwt.isAdmin], controller.create);
    app.put("/api/statuses/:id", [authJwt.verifyToken, authJwt.isAdmin], controller.update);
    app.delete("/api/statuses/:id", [authJwt.verifyToken, authJwt.isAdmin], controller.delete);
};
