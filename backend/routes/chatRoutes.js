const { authJwt } = require("../middleware");
const controller = require("../controllers/chatController");

module.exports = function(app) {
    app.use(function(req, res, next) {
        res.header(
            "Access-Control-Allow-Headers",
            "x-access-token, Origin, Content-Type, Accept"
        );
        next();
    });

    app.get("/api/chat/users", [authJwt.verifyToken], controller.getUsers);
    app.get("/api/chat/history/:userId", [authJwt.verifyToken], controller.getHistory);
    app.post("/api/chat/send", [authJwt.verifyToken], controller.sendMessage);
    app.put("/api/chat/read/:senderId", [authJwt.verifyToken], controller.markRead);

    // Group Chat Routes
    app.post("/api/chat/groups", [authJwt.verifyToken], controller.createGroup);
    app.get("/api/chat/groups", [authJwt.verifyToken], controller.getGroups);
    app.get("/api/chat/groups/:groupId/history", [authJwt.verifyToken], controller.getGroupHistory);
    app.post("/api/chat/groups/send", [authJwt.verifyToken], controller.sendGroupMessage);
};
