
const mongoose = require("mongoose");

const walletSchema = new mongoose.Schema({

    // Propriétaire du portefeuille
    utilisateur: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true
    },

    // Solde disponible en FCFA
    solde: {
        type: Number,
        required: true,
        default: 0,
        min: 0,
        validate: {
            validator: Number.isSafeInteger,
            message: "Le solde doit être un nombre entier sécurisé"
        }
    },

    // Devise du portefeuille
    devise: {
        type: String,
        enum: ["XOF"],
        default: "XOF",
        required: true
    },

    // État du portefeuille
    statut: {
        type: String,
        enum: ["actif", "bloque", "suspendu"],
        default: "actif"
    }

}, {
    timestamps: true
});

// Index pour retrouver rapidement un portefeuille

module.exports = mongoose.model("Wallet", walletSchema);
