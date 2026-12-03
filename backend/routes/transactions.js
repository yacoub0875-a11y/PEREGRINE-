const express = require("express");
const router = express.Router();

const authentification = require("../middleware/auth");

const {
    historiqueTransactions
} = require("../controllers/transactionController");

// Historique personnel sécurisé
router.get("/", authentification, historiqueTransactions);

module.exports = router;
