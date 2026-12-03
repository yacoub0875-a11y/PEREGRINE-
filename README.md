PEREGRINE – FinTech Wallet

PEREGRINE est un projet de portefeuille numérique conçu pour faciliter la gestion des transactions financières en francs CFA (XOF).

Fonctionnalités développées

- Inscription et connexion des utilisateurs.
- Authentification sécurisée avec JWT.
- Gestion des portefeuilles numériques.
- Consultation du solde et des transactions.
- Demandes de dépôts via Wave, Orange Money, MTN Money et Moov Money.
- Demandes de retraits.
- Gestion administrative des dépôts et retraits.
- Contrôle des opérations et validation des transactions.
- Protection des routes avec authentification et autorisation administrateur.

Technologies utilisées

Backend

- Node.js
- Express.js
- JavaScript (CommonJS)

Base de données

- MongoDB
- Mongoose

Sécurité

- JSON Web Token (JWT)
- bcryptjs
- Helmet
- Express Rate Limit
- Zod

Installation

Cloner le projet :

git clone https://github.com/yacoub0875-a11y/PEREGRINE.git
cd PEREGRINE/backend

Installer les dépendances :

npm install

Créer un fichier ".env" avec les variables nécessaires :

MONGODB_URI=your_mongodb_connection
JWT_SECRET=your_secret_key
PORT=3000

Démarrer le serveur :

npm run dev

Architecture

PEREGRINE/
├── admin/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   └── server.js
├── mobile/
├── web/
├── .gitignore
└── README.md

État du projet

Le backend comprend les fonctionnalités principales de gestion des utilisateurs, portefeuilles, dépôts et retraits.

Les intégrations réelles avec les prestataires de paiement restent à finaliser. Les interfaces web et mobile sont prévues dans l'architecture du projet.

Auteur

Doumbia Yacouba

Développeur Web Full Stack autodidacte

GitHub : https://github.com/yacoub0875-a11y

---

PEREGRINE – Digital Wallet in XOF (FCFA).
