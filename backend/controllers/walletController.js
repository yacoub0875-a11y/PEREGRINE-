const Wallet = require("../models/Wallet");

// CONSULTER LE PORTEFEUILLE
exports.consulterWallet = async (req, res) => {
    try {
        const wallet = await Wallet.findOne({
            utilisateur: req.user._id
        });

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: "Portefeuille introuvable"
            });
        }

        return res.json({
            success: true,
            message: "Portefeuille récupéré avec succès",
            wallet: {
                id: wallet._id,
                solde: wallet.solde,
                devise: wallet.devise,
                statut: wallet.statut
            }
        });

    } catch (error) {
        console.error("Erreur portefeuille :", error.message);

        return res.status(500).json({
            success: false,
            message: "Erreur lors de la consultation du portefeuille"
        });
    }
};
