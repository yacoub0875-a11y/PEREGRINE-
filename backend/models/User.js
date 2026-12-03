
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema({

    nom: {
        type: String,
        required: true,
        trim: true
    },

    prenom: {
        type: String,
        required: true,
        trim: true
    },

    telephone: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true,
        minlength: 8,
        select: false
    },

    role: {
        type: String,
        enum: ["user", "admin"],
        default: "user"
    },

    telephoneVerifie: {
        type: Boolean,
        default: false
    },

    emailVerifie: {
        type: Boolean,
        default: false
    },

    statut: {
        type: String,
        enum: ["actif", "suspendu"],
        default: "actif"
    }

}, {
    timestamps: true
});

// Chiffrement du mot de passe
userSchema.pre("save", async function () {

    if (!this.isModified("password")) return;

    this.password = await bcrypt.hash(this.password, 12);
});

// Vérification du mot de passe
userSchema.methods.verifierMotDePasse = async function (motDePasse) {
    return bcrypt.compare(motDePasse, this.password);
};

module.exports = mongoose.model("User", userSchema);
