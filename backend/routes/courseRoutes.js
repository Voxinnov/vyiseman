const { authJwt } = require("../middleware");
const controller = require("../controllers/courseController");

module.exports = function (app) {
    app.use(function (req, res, next) {
        res.header(
            "Access-Control-Allow-Headers",
            "x-access-token, Origin, Content-Type, Accept"
        );
        next();
    });

    app.get("/api/courses", [authJwt.verifyToken], controller.findAll);
    app.get("/api/courses/:id", [authJwt.verifyToken], controller.findOne);
    app.post("/api/courses", [authJwt.verifyToken, authJwt.isAdmin], controller.create);
    app.put("/api/courses/:id", [authJwt.verifyToken, authJwt.isAdmin], controller.update);
    app.delete("/api/courses/:id", [authJwt.verifyToken, authJwt.isAdmin], controller.delete);
};
