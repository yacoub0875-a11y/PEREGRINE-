const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema({

    wallet: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Wallet",
        required: true,
        index: true
    },

    utilisateur: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },

    reference: {
        type: String,
        required: true,
        unique: true
    },

    type: {
        type: String,
        enum: [
            "depot",
            "retrait",
            "transfert_envoye",
            "transfert_recu",
            "frais"
        ],
        required: true
    },

    montant: {
        type: Number,
        required: true,
        min: 1,
        validate: {
            validator: Number.isSafeInteger,
            message: "Le montant doit être un nombre entier"
        }
    },

    devise: {
        type: String,
        enum: ["XOF"],
        default: "XOF"
    },

    statut: {
        type: String,
        enum: [
            "en_attente",
            "confirmee",
            "echouee",
            "annulee"
        ],
        default: "en_attente"
    },

    description: {
        type: String,
        trim: true,
        maxlength: 250
    }

}, {
    timestamps: true
});

module.exports = mongoose.model(
    "Transaction",
    transactionSchema
);
