const mongoose = require("mongoose");
const Deposit = require("../models/Deposit");
const Wallet = require("../models/Wallet");
const Transaction = require("../models/Transaction");

const MOYENS_PAIEMENT = [
    "orange_money",
    "mtn_money",
    "moov_money",
    "wave"
];

async function confirmerDepot({
    reference,
    referencePrestataire,
    moyenPaiement,
    montant,
    devise
}) {
    // 1. Vérification des données
    if (
        typeof reference !== "string" ||
        !reference.trim() ||
        typeof referencePrestataire !== "string" ||
        !referencePrestataire.trim() ||
        !MOYENS_PAIEMENT.includes(moyenPaiement) ||
        !Number.isSafeInteger(montant) ||
        montant < 100 ||
        devise !== "XOF"
    ) {
        throw new Error("DONNEES_PAIEMENT_INVALIDES");
    }

    const session = await mongoose.startSession();

    try {
        let resultat = null;

        await session.withTransaction(async () => {

            // 2. Vérifier si ce dépôt a déjà été confirmé
            const dejaConfirme = await Deposit.findOne({
                reference,
                moyenPaiement,
                montant,
                devise,
                statut: "confirme",
                portefeuilleCredite: true,
                referencePrestataire
            }).session(session);

            if (dejaConfirme) {
                resultat = {
                    dejaTraite: true,
                    reference,
                    montant,
                    message: "Ce dépôt a déjà été confirmé"
                };
                return;
            }

            // 3. Retrouver un dépôt en attente
            const depot = await Deposit.findOne({
                reference,
                moyenPaiement,
                montant,
                devise,
                statut: "en_attente",
                portefeuilleCredite: false
            }).session(session);

            if (!depot) {
                throw new Error("DEPOT_INTROUVABLE_OU_INVALIDE");
            }

            // 4. Vérifier le portefeuille
            const wallet = await Wallet.findOne({
                _id: depot.wallet,
                utilisateur: depot.utilisateur,
                statut: "actif",
                devise: "XOF"
            }).session(session);

            if (!wallet) {
                throw new Error("PORTEFEUILLE_INDISPONIBLE");
            }

            const nouveauSolde = wallet.solde + depot.montant;

            if (!Number.isSafeInteger(nouveauSolde)) {
                throw new Error("SOLDE_INVALIDE");
            }

            // 5. Marquer le dépôt comme confirmé
            const miseAJour = await Deposit.updateOne(
                {
                    _id: depot._id,
                    statut: "en_attente",
                    portefeuilleCredite: false
                },
                {
                    $set: {
                        statut: "confirme",
                        portefeuilleCredite: true,
                        referencePrestataire,
                        dateConfirmation: new Date()
                    }
                },
                { session }
            );

            if (miseAJour.modifiedCount !== 1) {
                throw new Error("DEPOT_DEJA_TRAITE");
            }

            // 6. Créditer le portefeuille
            const credit = await Wallet.updateOne(
                {
                    _id: wallet._id,
                    statut: "actif",
                    solde: wallet.solde
                },
                {
                    $inc: {
                        solde: depot.montant
                    }
                },
                { session }
            );

            if (credit.modifiedCount !== 1) {
                throw new Error("CREDIT_PORTEFEUILLE_IMPOSSIBLE");
            }

            // 7. Mettre à jour la transaction déjà créée
            const transaction = await Transaction.updateOne(
                {
                    reference: depot.reference,
                    wallet: wallet._id,
                    utilisateur: depot.utilisateur,
                    type: "depot",
                    statut: "en_attente"
                },
                {
                    $set: {
                        statut: "confirmee",
                        description: "Dépôt confirmé par le prestataire"
                    }
                },
                { session }
            );

            if (transaction.modifiedCount !== 1) {
                throw new Error("TRANSACTION_DEPOT_INTROUVABLE");
            }

            resultat = {
                dejaTraite: false,
                reference: depot.reference,
                montant: depot.montant,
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



async function echouerDepot({ reference, statutFinal }) {
    if (
        typeof reference !== "string" ||
        !reference.trim() ||
        !["echoue", "annule"].includes(statutFinal)
    ) {
        throw new Error("DONNEES_ECHEC_INVALIDES");
    }

    const session = await mongoose.startSession();

    try {
        let resultat = null;

        await session.withTransaction(async () => {
            const depot = await Deposit.findOne({
                reference: reference.trim()
            }).session(session);

            if (!depot) {
                throw new Error("DEPOT_INTROUVABLE");
            }

            if (depot.statut === "confirme" || depot.portefeuilleCredite) {
                throw new Error("DEPOT_DEJA_CONFIRME");
            }

            if (depot.statut === statutFinal) {
                resultat = {
                    dejaTraite: true,
                    reference: depot.reference,
                    statut: depot.statut
                };
                return;
            }

            if (depot.statut !== "en_attente") {
                throw new Error("DEPOT_DEJA_TRAITE");
            }

            const miseAJour = await Deposit.updateOne(
                {
                    _id: depot._id,
                    statut: "en_attente",
                    portefeuilleCredite: false
                },
                {
                    $set: {
                        statut: statutFinal
                    }
                },
                { session }
            );

            if (miseAJour.modifiedCount !== 1) {
                throw new Error("DEPOT_DEJA_TRAITE");
            }

            const statutTransaction =
                statutFinal === "echoue" ? "echouee" : "annulee";

            const transaction = await Transaction.updateOne(
                {
                    reference: depot.reference,
                    wallet: depot.wallet,
                    utilisateur: depot.utilisateur,
                    type: "depot",
                    statut: "en_attente"
                },
                {
                    $set: {
                        statut: statutTransaction
                    }
                },
                { session }
            );

            if (transaction.modifiedCount !== 1) {
                throw new Error("TRANSACTION_DEPOT_INTROUVABLE");
            }

            resultat = {
                dejaTraite: false,
                reference: depot.reference,
                statut: statutFinal
            };
        });

        return resultat;

    } finally {
        await session.endSession();
    }
}

module.exports = { confirmerDepot, echouerDepot };
