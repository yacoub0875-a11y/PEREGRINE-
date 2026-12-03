require("dotenv").config();

const mongoose = require("mongoose");
const User = require("./models/User");

async function creerAdmin() {
    try {
        const email = "admin.peregrine@example.com";
        const password = process.env.ADMIN_PASSWORD;

        if (!password || password.length < 12) {
            throw new Error("Mot de passe invalide : 12 caractères minimum.");
        }

        if (await User.findOne({ email })) {
            throw new Error("Ce compte existe déjà.");
        }

        const user = new User({
            nom: "Administrateur",
            prenom: "Peregrine",
            telephone: "ADMIN-" + Date.now(),
            email,
            password,
            role: "admin",
            statut: "actif"
        });

        await user.save();

        console.log("Compte administrateur créé !");
        console.log("Email :", user.email);
        console.log("Rôle :", user.role);

    } catch (error) {
        console.log("Erreur :", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

mongoose.connect(process.env.MONGODB_URI)
    .then(creerAdmin)
    .catch(error => {
        console.log("Erreur MongoDB :", error.message);
        process.exitCode = 1;
    });
