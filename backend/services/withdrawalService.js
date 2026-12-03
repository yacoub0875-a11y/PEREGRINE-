const mongoose = require("mongoose");
const crypto = require("crypto");

const Withdrawal = require("../models/Withdrawal");
const Wallet = require("../models/Wallet");
const Transaction = require("../models/Transaction");

const MOYENS_PAIEMENT = [
    "orange_money",
    "mtn_money",
    "moov_money",
    "wave"
];

async function demanderRetrait({
    utilisateur,
    montant,
    moyenPaiement,
    numeroDestination
}) {
    if (
        !mongoose.isValidObjectId(utilisateur) ||
        !Number.isSafeInteger(montant) ||
        montant < 100 ||
        montant > 1000000 ||
        !MOYENS_PAIEMENT.includes(moyenPaiement) ||
        typeof numeroDestination !== "string" ||
        numeroDestination.trim().length < 8 ||
        numeroDestination.trim().length > 20
    ) {
        throw new Error("DONNEES_RETRAIT_INVALIDES");
    }

    const session = await mongoose.startSession();

    try {
        let resultat = null;

        await session.withTransaction(async () => {
            const wallet = await Wallet.findOne({
                utilisateur,
                statut: "actif",
                devise: "XOF"
            }).session(session);

            if (!wallet) {
                throw new Error("PORTEFEUILLE_INDISPONIBLE");
            }

            if (wallet.solde < montant) {
                throw new Error("SOLDE_INSUFFISANT");
            }

            const nouveauSolde = wallet.solde - montant;

            const debit = await Wallet.updateOne(
                {
                    _id: wallet._id,
                    statut: "actif",
                    solde: wallet.solde
                },
                {
                    $inc: { solde: -montant }
                },
                { session }
            );

            if (debit.modifiedCount !== 1) {
                throw new Error("DEBIT_IMPOSSIBLE");
            }

            const reference = "RET-" + crypto.randomUUID();

            const [retrait] = await Withdrawal.create([{
                utilisateur,
                wallet: wallet._id,
                reference,
                montant,
                devise: "XOF",
                moyenPaiement,
                numeroDestination: numeroDestination.trim(),
                statut: "en_attente"
            }], { session });

            await Transaction.create([{
                wallet: wallet._id,
                utilisateur,
                reference,
                type: "retrait",
                montant,
                devise: "XOF",
                statut: "en_attente",
                description: "Réservation de fonds pour une demande de retrait"
            }], { session });

            resultat = {
                reference: retrait.reference,
                montant: retrait.montant,
                devise: retrait.devise,
                moyenPaiement: retrait.moyenPaiement,
                numeroDestination: retrait.numeroDestination,
                statut: retrait.statut,
                nouveauSolde
            };
        });

        return resultat;

    } catch (error) {
        if (error.code === 11000) {
            throw new Error("REFERENCE_PRESTATAIRE_DEJA_UTILISEE");
        }

        throw error;

    } finally {
        await session.endSession();
    }
}

module.exports = { demanderRetrait };

// REMBOURSER UN RETRAIT ECHOUE OU ANNULE
async function traiterEchecRetrait({ reference, statutFinal }) {
    if (
        typeof reference !== "string" ||
        !reference.trim() ||
        !["echoue", "annule"].includes(statutFinal)
    ) {
        throw new Error("DONNEES_REMBOURSEMENT_INVALIDES");
    }

    const session = await mongoose.startSession();

    try {
        let resultat = null;

        await session.withTransaction(async () => {
            const retrait = await Withdrawal.findOne({
                reference: reference.trim()
            }).session(session);

            if (!retrait) {
                throw new Error("RETRAIT_INTROUVABLE");
            }

            if (["echoue", "annule"].includes(retrait.statut)) {
                resultat = {
                    dejaTraite: true,
                    reference: retrait.reference,
                    statut: retrait.statut
                };
                return;
            }

            if (!["en_attente", "en_traitement"].includes(retrait.statut)) {
                throw new Error("RETRAIT_NON_REMBOURSABLE");
            }

            const wallet = await Wallet.findOne({
                _id: retrait.wallet,
                utilisateur: retrait.utilisateur,
                devise: "XOF"
            }).session(session);

            if (!wallet) {
                throw new Error("PORTEFEUILLE_INTROUVABLE");
            }

            const nouveauSolde = wallet.solde + retrait.montant;

            if (!Number.isSafeInteger(nouveauSolde)) {
                throw new Error("SOLDE_INVALIDE");
            }

            const miseAJour = await Withdrawal.updateOne(
                {
                    _id: retrait._id,
                    statut: { $in: ["en_attente", "en_traitement"] }
                },
                {
                    $set: {
                        statut: statutFinal,
                        dateTraitement: new Date()
                    }
                },
                { session }
            );

            if (miseAJour.modifiedCount !== 1) {
                throw new Error("RETRAIT_DEJA_TRAITE");
            }

            const remboursement = await Wallet.updateOne(
                {
                    _id: wallet._id,
                    solde: wallet.solde
                },
                {
                    $inc: { solde: retrait.montant }
                },
                { session }
            );

            if (remboursement.modifiedCount !== 1) {
                throw new Error("REMBOURSEMENT_IMPOSSIBLE");
            }

            const statutTransaction =
                statutFinal === "echoue" ? "echouee" : "annulee";

            const transaction = await Transaction.updateOne(
                {
                    reference: retrait.reference,
                    wallet: wallet._id,
                    utilisateur: retrait.utilisateur,
                    type: "retrait",
                    statut: "en_attente"
                },
                {
                    $set: { statut: statutTransaction }
                },
                { session }
            );

            if (transaction.modifiedCount !== 1) {
                throw new Error("TRANSACTION_RETRAIT_INTROUVABLE");
            }

            resultat = {
                dejaTraite: false,
                reference: retrait.reference,
                statut: statutFinal,
                montantRembourse: retrait.montant,
                nouveauSolde
            };
        });

        return resultat;

    } finally {
        await session.endSession();
    }
}

// CONFIRMER UN RETRAIT REUSSI

async function traiterSuccesRetrait({
    reference,
    referencePrestataire,
    montantConfirme,
    deviseConfirmee,
    moyenPaiementConfirme
}) {
    if (
        typeof reference !== "string" ||
        !reference.trim() ||
        typeof referencePrestataire !== "string" ||
        !referencePrestataire.trim() ||
        !Number.isSafeInteger(montantConfirme) ||
        typeof deviseConfirmee !== "string" ||
        typeof moyenPaiementConfirme !== "string"
    ) {
        throw new Error("DONNEES_CONFIRMATION_INVALIDES");
    }

    const session = await mongoose.startSession();

    try {
        let resultat = null;

        await session.withTransaction(async () => {
            const retrait = await Withdrawal.findOne({
                reference: reference.trim()
            }).session(session);

            if (!retrait) {
                throw new Error("RETRAIT_INTROUVABLE");
            }

            if (
                montantConfirme !== retrait.montant ||
                deviseConfirmee !== retrait.devise ||
                moyenPaiementConfirme !== retrait.moyenPaiement
            ) {
                throw new Error("DONNEES_PAIEMENT_NON_CONFORMES");
            }

            if (retrait.statut === "confirme") {
                if (retrait.referencePrestataire !== referencePrestataire.trim()) {
                    throw new Error("REFERENCE_PRESTATAIRE_DIFFERENTE");
                }

                resultat = {
                    dejaTraite: true,
                    reference: retrait.reference,
                    statut: retrait.statut
                };
                return;
            }

            if (!["en_attente", "en_traitement"].includes(retrait.statut)) {
                throw new Error("RETRAIT_NON_CONFIRMABLE");
            }

            const miseAJour = await Withdrawal.updateOne(
                {
                    _id: retrait._id,
                    statut: { $in: ["en_attente", "en_traitement"] }
                },
                {
                    $set: {
                        statut: "confirme",
                        referencePrestataire: referencePrestataire.trim(),
                        dateTraitement: new Date()
                    }
                },
                { session }
            );

            if (miseAJour.modifiedCount !== 1) {
                throw new Error("RETRAIT_DEJA_TRAITE");
            }

            const transaction = await Transaction.updateOne(
                {
                    reference: retrait.reference,
                    wallet: retrait.wallet,
                    utilisateur: retrait.utilisateur,
                    type: "retrait",
                    statut: "en_attente"
                },
                {
                    $set: { statut: "confirmee" }
                },
                { session }
            );

            if (transaction.modifiedCount !== 1) {
                throw new Error("TRANSACTION_RETRAIT_INTROUVABLE");
            }

            resultat = {
                dejaTraite: false,
                reference: retrait.reference,
                referencePrestataire: referencePrestataire.trim(),
                statut: "confirme",
                montant: retrait.montant,
                devise: retrait.devise
            };
        });

        return resultat;

    } finally {
        await session.endSession();
    }
}

module.exports = {
    demanderRetrait,
    traiterEchecRetrait,
    traiterSuccesRetrait
};
