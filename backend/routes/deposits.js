const express = require("express");
const router = express.Router();

const authentification = require("../middleware/auth");

const {
    demanderDepot,
    historiqueDepots
} = require("../controllers/depositController");

// Créer une demande de dépôt
router.post("/", authentification, demanderDepot);

// Consulter l'historique des dépôts
router.get("/", authentification, historiqueDepots);

module.exports = router;
