
const User = require("../models/User");
const Wallet = require("../models/Wallet");
const jwt = require("jsonwebtoken");
const { z } = require("zod");

const inscriptionSchema = z.object({
    nom: z.string().trim().min(2).max(50),
    prenom: z.string().trim().min(2).max(50),
    telephone: z.string().trim().min(8).max(20),
    email: z.string().trim().email().max(254),
    password: z.string().min(8).max(128)
});

const connexionSchema = z.object({
    identifiant: z.string().trim().min(3),
    password: z.string().min(8).max(128)
});

function genererToken(user) {
    return jwt.sign(
        {
            id: user._id.toString(),
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );
}

// INSCRIPTION
exports.inscription = async (req, res) => {
    try {
        const resultat = inscriptionSchema.safeParse(req.body);

        if (!resultat.success) {
            return res.status(400).json({
                success: false,
                message: "Informations invalides",
                erreurs: resultat.error.issues.map(e => e.message)
            });
        }

        const { nom, prenom, telephone, email, password } = resultat.data;

        const existe = await User.findOne({
            $or: [
                { telephone },
                { email }
            ]
        });

        if (existe) {
            return res.status(409).json({
                success: false,
                message: "Téléphone ou e-mail déjà utilisé"
            });
        }

        const user = await User.create({
    nom,
    prenom,
    telephone,
    email,
    password
});

// Création automatique du portefeuille
const wallet = await Wallet.create({
    utilisateur: user._id,
    solde: 0,
    devise: "XOF"
});

        const token = genererToken(user);

        return res.status(201).json({
            success: true,
            message: "Compte Peregrine créé",
            token,
              utilisateur: {
    id: user._id,
    nom: user.nom,
    prenom: user.prenom,
    telephone: user.telephone,
    email: user.email,
    role: user.role
},

wallet: {
    id: wallet._id,
    solde: wallet.solde,
    devise: wallet.devise,
    statut: wallet.statut
}

        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Téléphone ou e-mail déjà utilisé"
            });
        }

        console.error("Erreur inscription :", error.message);

        return res.status(500).json({
            success: false,
            message: "Erreur lors de la création du compte"
        });
    }
};

// CONNEXION
exports.connexion = async (req, res) => {
    try {
        const resultat = connexionSchema.safeParse(req.body);

        if (!resultat.success) {
            return res.status(400).json({
                success: false,
                message: "Identifiants invalides"
            });
        }

        const { identifiant, password } = resultat.data;

        const user = await User.findOne({
            $or: [
                { email: identifiant.toLowerCase() },
                { telephone: identifiant }
            ]
        }).select("+password");

        if (!user || !(await user.verifierMotDePasse(password))) {
            return res.status(401).json({
                success: false,
                message: "Identifiants incorrects"
            });
        }

        if (user.statut !== "actif") {
            return res.status(403).json({
                success: false,
                message: "Compte suspendu"
            });
        }

        const token = genererToken(user);

        return res.json({
            success: true,
            message: "Connexion réussie",
            token,
            utilisateur: {
                id: user._id,
                nom: user.nom,
                prenom: user.prenom,
                telephone: user.telephone,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Erreur connexion :", error.message);

        return res.status(500).json({
            success: false,
            message: "Erreur lors de la connexion"
        });
    }
};
