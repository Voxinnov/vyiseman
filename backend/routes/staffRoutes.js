const { verifyToken, isAdmin } = require("../middleware/authJwt");
const controller = require("../controllers/staffController");

module.exports = function (app) {
    app.get("/api/staff", [verifyToken], controller.findAll);
    app.post("/api/staff", [verifyToken, isAdmin], controller.create);
};
