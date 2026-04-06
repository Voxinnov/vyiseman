const { verifyToken } = require("../middleware/authJwt");
const controller = require("../controllers/entryController");

module.exports = function (app) {
    app.post("/api/entries", [verifyToken], controller.create);
    app.post("/api/entries/send-otp", [verifyToken], controller.sendOtp);
    app.post("/api/entries/verify-otp", [verifyToken], controller.verifyOtp);
    app.get("/api/entries", [verifyToken], controller.findAll);
};
