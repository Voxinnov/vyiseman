const { verifyToken, isAdmin } = require("../middleware/authJwt");
const controller = require("../controllers/accountController");

module.exports = function (app) {
    app.post("/api/accounts", [verifyToken], controller.create);
    app.get("/api/accounts", [verifyToken], controller.findAll);
    app.get("/api/accounts/summary", [verifyToken], controller.getSummary);
    app.delete("/api/accounts/:id", [verifyToken], controller.delete);
    app.get("/api/accounts/categories", [verifyToken], controller.getCategories);
    app.post("/api/accounts/categories", [verifyToken, isAdmin], controller.addCategory);
};
