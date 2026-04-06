const controller = require("../controllers/whatsappController");

module.exports = function (app) {
    app.use(function (req, res, next) {
        res.header("Access-Control-Allow-Headers", "x-access-token, Origin, Content-Type, Accept");
        next();
    });

    // Webhook endpoints for WhatsApp Business API
    app.get("/api/whatsapp/webhook", controller.verifyWebhook);
    app.post("/api/whatsapp/webhook", controller.receiveMessage);
};
