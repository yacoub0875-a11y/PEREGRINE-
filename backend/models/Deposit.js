const mongoose = require("mongoose");

const depositSchema = new mongoose.Schema({

    utilisateur: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },

    wallet: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Wallet",
        required: true
    },

    reference: {
        type: String,
        required: true,
        unique: true
    },

    montant: {
        type: Number,
        required: true,
        min: 100,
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

    moyenPaiement: {
        type: String,
        enum: [
            "orange_money",
            "mtn_money",
            "moov_money",
            "wave"
        ],
        required: true
    },

    statut: {
        type: String,
        enum: [
            "en_attente",
            "confirme",
            "echoue",
            "annule"
        ],
        default: "en_attente"
    },

    referencePrestataire: {
        type: String,
        default: null,
        trim: true
    },

    portefeuilleCredite: {
        type: Boolean,
        default: false
    },

    dateConfirmation: {
        type: Date,
        default: null
    }

}, {
    timestamps: true
});

// Une référence prestataire ne peut pas être utilisée
// pour confirmer deux dépôts différents.
depositSchema.index(
    { moyenPaiement: 1, referencePrestataire: 1 },
    {
        unique: true,
        partialFilterExpression: {
            referencePrestataire: { $type: "string" }
        }
    }
);

module.exports = mongoose.model("Deposit", depositSchema);
