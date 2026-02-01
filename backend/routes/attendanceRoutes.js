const { authJwt } = require("../middleware");
const controller = require("../controllers/attendanceController");

module.exports = function (app) {
    app.use(function (req, res, next) {
        res.header("Access-Control-Allow-Headers", "x-access-token, Origin, Content-Type, Accept");
        next();
    });

    app.post("/api/attendance/action", [authJwt.verifyToken], controller.action);
    app.get("/api/attendance/today", [authJwt.verifyToken], controller.getToday);
    app.get("/api/attendance/my-history", [authJwt.verifyToken], controller.getMyHistory);
    app.get("/api/attendance/all", [authJwt.verifyToken, authJwt.isAdmin], controller.getAll);
};
