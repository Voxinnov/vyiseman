const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

const { authJwt } = require("../middleware");

router.post('/register', [authJwt.verifyToken], authController.register);
router.post('/login', authController.login);
router.post('/change-password', [authJwt.verifyToken], authController.changePassword);

module.exports = router;
