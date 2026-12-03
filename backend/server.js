
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const connectDB = require("./config/database");
const authRoutes = require("./routes/auth");
const walletRoutes = require("./routes/wallet");
const transactionRoutes = require("./routes/transactions");
const depositRoutes = require("./routes/deposits");
const withdrawalRoutes = require("./routes/withdrawals");
const adminWithdrawalRoutes = require("./routes/adminWithdrawals");
const adminDepositRoutes = require("./routes/adminDeposits");

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-7",
    legacyHeaders: false
});

app.use("/api", limiter);

// Accueil
app.get("/", (req, res) => {
    res.json({
        application: "PEREGRINE",
        description: "Fintech Wallet",
        currency: "XOF",
        status: "running"
    });
});

// Santé API
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "API PEREGRINE opérationnelle"
    });
});

// Authentification
app.use("/api/auth", authRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/deposits", depositRoutes);
app.use("/api/withdrawals", withdrawalRoutes);
app.use("/api/admin/withdrawals", adminWithdrawalRoutes);
app.use("/api/admin/deposits", adminDepositRoutes);

// Routes inconnues
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route introuvable"
    });
});

const PORT = process.env.PORT || 3000;

async function startServer() {
    await connectDB();

    app.listen(PORT, "0.0.0.0", () => {
        console.log("==============================");
        console.log("       PEREGRINE");
        console.log("==============================");
        console.log(`Serveur : http://localhost:${PORT}`);
        console.log("==============================");
    });
}

startServer();
