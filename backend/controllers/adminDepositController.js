const {
    confirmerDepot,
    echouerDepot
} = require("../services/depositService");

// CONFIRMER UN DEPOT
async function confirmerDepotAdmin(req, res) {
    try {
        const resultat = await confirmerDepot({
            reference: req.body.reference,
            referencePrestataire: req.body.referencePrestataire,
            moyenPaiement: req.body.moyenPaiement,
            montant: req.body.montant,
            devise: req.body.devise
        });

        return res.status(200).json({
            success: true,
            message: "Dépôt confirmé",
            depot: resultat
        });

    } catch (error) {
        console.error("Erreur confirmation dépôt :", error.message);

        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
}

// ECHOUER OU ANNULER UN DEPOT
async function echouerDepotAdmin(req, res) {
    try {
        const resultat = await echouerDepot({
            reference: req.body.reference,
            statutFinal: req.body.statutFinal
        });

        return res.status(200).json({
            success: true,
            message: "Dépôt traité",
            depot: resultat
        });

    } catch (error) {
        console.error("Erreur traitement dépôt :", error.message);

        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
}

module.exports = {
    confirmerDepotAdmin,
    echouerDepotAdmin
};
