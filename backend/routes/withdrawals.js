const express = require("express");
const router = express.Router();

const authentification = require("../middleware/auth");

const {
    demanderRetrait,
    historiqueRetraits
} = require("../controllers/withdrawalController");

router.post("/", authentification, demanderRetrait);
router.get("/", authentification, historiqueRetraits);

module.exports = router;
