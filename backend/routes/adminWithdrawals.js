const express = require("express");
const router = express.Router();

const authentification = require("../middleware/auth");
const administrateur = require("../middleware/admin");

const {
    confirmerRetrait,
    echouerRetrait
} = require("../controllers/adminWithdrawalController");

router.post(
    "/confirmer",
    authentification,
    administrateur,
    confirmerRetrait
);

router.post(
    "/echouer",
    authentification,
    administrateur,
    echouerRetrait
);

module.exports = router;
