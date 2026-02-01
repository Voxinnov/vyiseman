const { authJwt } = require("../middleware");
const controller = require("../controllers/userController");

module.exports = function (app) {
    app.use(function (req, res, next) {
        res.header(
            "Access-Control-Allow-Headers",
            "x-access-token, Origin, Content-Type, Accept"
        );
        next();
    });

    app.get("/api/users", [authJwt.verifyToken, authJwt.isAdmin], controller.findAll);
    app.get("/api/users/:id", [authJwt.verifyToken, authJwt.isAdmin], controller.findOne);
    app.put("/api/users/:id", [authJwt.verifyToken, authJwt.isAdmin], controller.update);
    app.delete("/api/users/:id", [authJwt.verifyToken, authJwt.isAdmin], controller.delete);
};
