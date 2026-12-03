const mongoose = require("mongoose");
const Deposit = require("../models/Deposit");
const Wallet = require("../models/Wallet");
const Transaction = require("../models/Transaction");
const { z } = require("zod");
const crypto = require("crypto");

const depotSchema = z.object({
    montant: z.number().int().min(100).max(1000000),
    moyenPaiement: z.enum([
        "orange_money",
        "mtn_money",
        "moov_money",
        "wave"
    ])
});

// DEMANDER UN DEPOT
exports.demanderDepot = async (req, res) => {
    const resultat = depotSchema.safeParse(req.body);

    if (!resultat.success) {
        return res.status(400).json({
            success: false,
            message: "Informations de dépôt invalides"
        });
    }

    const session = await mongoose.startSession();

    try {
        let depotCree = null;

        await session.withTransaction(async () => {
            const wallet = await Wallet.findOne({
                utilisateur: req.user._id,
                statut: "actif",
                devise: "XOF"
            }).session(session);

            if (!wallet) {
                throw new Error("PORTEFEUILLE_INDISPONIBLE");
            }

            const reference = "DEP-" + crypto.randomUUID();

            const [depot] = await Deposit.create([{
                utilisateur: req.user._id,
                wallet: wallet._id,
                reference,
                montant: resultat.data.montant,
                devise: "XOF",
                moyenPaiement: resultat.data.moyenPaiement,
                statut: "en_attente"
            }], { session });

            await Transaction.create([{
                wallet: wallet._id,
                utilisateur: req.user._id,
                reference,
                type: "depot",
                montant: resultat.data.montant,
                devise: "XOF",
                statut: "en_attente",
                description: "Demande de dépôt en attente de paiement"
            }], { session });

            depotCree = depot;
        });

        return res.status(201).json({
            success: true,
            message: "Demande de dépôt créée",
            depot: {
                reference: depotCree.reference,
                montant: depotCree.montant,
                devise: depotCree.devise,
                moyenPaiement: depotCree.moyenPaiement,
                statut: depotCree.statut
            }
        });

    } catch (error) {
        console.error("Erreur dépôt :", error.message);

        if (error.message === "PORTEFEUILLE_INDISPONIBLE") {
            return res.status(404).json({
                success: false,
                message: "Portefeuille introuvable ou bloqué"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Impossible de créer la demande de dépôt"
        });

    } finally {
        await session.endSession();
    }
};

// HISTORIQUE DES DEPOTS
exports.historiqueDepots = async (req, res) => {
    try {
        const depots = await Deposit.find({
            utilisateur: req.user._id
        })
        .sort({ createdAt: -1 })
        .limit(50)
        .select("-__v");

        return res.json({
            success: true,
            nombre: depots.length,
            depots
        });

    } catch (error) {
        console.error("Erreur historique dépôts :", error.message);

        return res.status(500).json({
            success: false,
            message: "Impossible de récupérer les dépôts"
        });
    }
};
