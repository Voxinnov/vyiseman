const { verifyToken } = require("../middleware/authJwt");
const controller = require("../controllers/leadController");

module.exports = function (app) {
    app.use(function (req, res, next) {
        res.header("Access-Control-Allow-Headers", "x-access-token, Origin, Content-Type, Accept");
        next();
    });

    app.post("/api/leads", [verifyToken], controller.create);
    app.get("/api/leads", [verifyToken], controller.findAll);
    app.get("/api/leads/students", [verifyToken], controller.getStudents);
    app.get("/api/leads/:id", [verifyToken], controller.findOne);
    app.put("/api/leads/:id", [verifyToken], controller.update);
    app.delete("/api/leads/:id", [verifyToken], controller.delete);
};
