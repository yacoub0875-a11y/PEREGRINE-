const Transaction = require("../models/Transaction");

// HISTORIQUE DES TRANSACTIONS
exports.historiqueTransactions = async (req, res) => {
    try {
        const transactions = await Transaction.find({
            utilisateur: req.user._id
        })
        .sort({ createdAt: -1 })
        .limit(50)
        .select("-__v");

        return res.json({
            success: true,
            nombre: transactions.length,
            transactions
        });

    } catch (error) {
        console.error("Erreur historique :", error.message);

        return res.status(500).json({
            success: false,
            message: "Impossible de récupérer l'historique"
        });
    }
};
