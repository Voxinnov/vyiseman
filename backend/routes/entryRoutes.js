const { verifyToken } = require("../middleware/authJwt");
const controller = require("../controllers/entryController");

module.exports = function (app) {
    app.post("/api/entries", [verifyToken], controller.create);
    app.get("/api/entries", [verifyToken], controller.findAll);
};
