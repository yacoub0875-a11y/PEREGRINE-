
const express = require("express");
const router = express.Router();

const {
    inscription,
    connexion
} = require("../controllers/authController");

const rateLimit = require("express-rate-limit");

// Limiter les tentatives d'authentification
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Trop de tentatives. Réessayez dans 15 minutes."
    }
});

// Inscription
router.post("/inscription", authLimiter, inscription);

// Connexion
router.post("/connexion", authLimiter, connexion);

module.exports = router;
