const express = require("express");
const router = express.Router();

const authentification = require("../middleware/auth");
const administrateur = require("../middleware/admin");

const {
    confirmerDepotAdmin,
    echouerDepotAdmin
} = require("../controllers/adminDepositController");

// CONFIRMER UN DEPOT
router.post(
    "/confirmer",
    authentification,
    administrateur,
    confirmerDepotAdmin
);

// ECHOUER OU ANNULER UN DEPOT
router.post(
    "/echouer",
    authentification,
    administrateur,
    echouerDepotAdmin
);

module.exports = router;
