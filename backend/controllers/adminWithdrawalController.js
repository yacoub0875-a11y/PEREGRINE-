const {
    traiterSuccesRetrait,
    traiterEchecRetrait
} = require("../services/withdrawalService");

async function confirmerRetrait(req, res) {
    try {
        const resultat = await traiterSuccesRetrait({
            reference: req.body.reference,
            referencePrestataire: req.body.referencePrestataire,
            montantConfirme: req.body.montantConfirme,
            deviseConfirmee: req.body.deviseConfirmee,
            moyenPaiementConfirme: req.body.moyenPaiementConfirme
        });

        return res.status(200).json({
            success: true,
            message: "Retrait confirmé",
            retrait: resultat
        });

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
}

async function echouerRetrait(req, res) {
    try {
        const resultat = await traiterEchecRetrait({
            reference: req.body.reference,
            statutFinal: req.body.statutFinal
        });

        return res.status(200).json({
            success: true,
            message: "Traitement du retrait effectué",
            retrait: resultat
        });

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
}

module.exports = {
    confirmerRetrait,
    echouerRetrait
};
