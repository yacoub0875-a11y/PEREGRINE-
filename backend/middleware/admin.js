function administrateur(req, res, next) {
    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Accès réservé aux administrateurs"
        });
    }

    next();
}

module.exports = administrateur;
