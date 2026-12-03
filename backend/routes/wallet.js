const express = require("express");
const router = express.Router();

const authentification = require("../middleware/auth");
const { consulterWallet } = require("../controllers/walletController");

// Consulter son portefeuille
router.get("/", authentification, consulterWallet);

module.exports = router;
