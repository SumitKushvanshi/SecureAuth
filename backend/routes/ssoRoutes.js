
const express = require("express");

const router = express.Router();

const ssoController = require("../controllers/ssoController");

// SSO Authorization Endpoint
router.get("/authorize", ssoController.authorize);

// SSO Token Exchange Endpoint
router.post("/token", ssoController.exchangeToken);

// SSO Global Single Logout Endpoint
router.get("/logout", ssoController.logout);

module.exports = router;
