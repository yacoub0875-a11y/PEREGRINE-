const Withdrawal = require("../models/Withdrawal");
const { z } = require("zod");
const {
    demanderRetrait
} = require("../services/withdrawalService");

const retraitSchema = z.object({
    montant: z.number().int().min(100).max(1000000),
    moyenPaiement: z.enum([
        "orange_money",
        "mtn_money",
        "moov_money",
        "wave"
    ]),
    numeroDestination: z.string().trim().min(8).max(20)
});

// DEMANDER UN RETRAIT
exports.demanderRetrait = async (req, res) => {
    try {
        const validation = retraitSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Informations de retrait invalides"
            });
        }

        const retrait = await demanderRetrait({
            utilisateur: req.user._id,
            ...validation.data
        });

        return res.status(201).json({
            success: true,
            message: "Demande de retrait créée",
            retrait
        });

    } catch (error) {
        console.error("Erreur retrait :", error.message);

        const erreurs = {
            DONNEES_RETRAIT_INVALIDES: 400,
            PORTEFEUILLE_INDISPONIBLE: 404,
            SOLDE_INSUFFISANT: 400,
            DEBIT_IMPOSSIBLE: 409
        };

        const status = erreurs[error.message] || 500;

        return res.status(status).json({
            success: false,
            message: status === 500
                ? "Impossible de créer la demande de retrait"
                : error.message
        });
    }
};

// HISTORIQUE DES RETRAITS
exports.historiqueRetraits = async (req, res) => {
    try {
        const retraits = await Withdrawal.find({
            utilisateur: req.user._id
        })
        .sort({ createdAt: -1 })
        .limit(50)
        .select("-__v");

        return res.json({
            success: true,
            nombre: retraits.length,
            retraits
        });

    } catch (error) {
        console.error("Erreur historique retraits :", error.message);

        return res.status(500).json({
            success: false,
            message: "Impossible de récupérer les retraits"
        });
    }
};
