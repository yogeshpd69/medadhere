const { auth, db, COLLECTIONS } = require("../config/firebase");

// ─────────────────────────────────────────────────────────────
// verifyToken
// Verifies Firebase ID token from Authorization header.
// Attaches decoded user + Firestore profile to req.user
// ─────────────────────────────────────────────────────────────
const verifyToken = async (req, res, next) => {
  const t = req.t; // i18n translate function (attached by languageMiddleware)
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: t("auth.token_missing") });
    }

    const idToken = authHeader.split("Bearer ")[1];
    const decoded = await auth.verifyIdToken(idToken);

    // Fetch the user's role profile from Firestore
    const role = decoded.role; // custom claim set at account creation
    let userDoc = null;

    if (role === "supervisor") {
      userDoc = await db.collection(COLLECTIONS.SUPERVISORS).doc(decoded.uid).get();
    } else if (role === "nurse") {
      userDoc = await db.collection(COLLECTIONS.NURSES).doc(decoded.uid).get();
    } else if (role === "patient") {
      userDoc = await db.collection(COLLECTIONS.PATIENTS).doc(decoded.uid).get();
    }

    if (!userDoc || !userDoc.exists) {
      return res.status(401).json({ message: t("auth.unauthorized") });
    }

    const userData = userDoc.data();

    // Block deactivated accounts
    if (userData.active === false) {
      return res.status(403).json({ message: t("auth.account_inactive") });
    }

    req.user = {
      uid: decoded.uid,
      role,
      ...userData,
    };

    next();
  } catch (err) {
    console.error("[verifyToken]", err.message);
    return res.status(401).json({ message: t("auth.token_invalid") });
  }
};

// ─────────────────────────────────────────────────────────────
// requireRole(...roles)
// Usage: requireRole("supervisor")
//        requireRole("supervisor", "nurse")
// ─────────────────────────────────────────────────────────────
const requireRole = (...roles) => {
  return (req, res, next) => {
    const t = req.t;
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: t("auth.unauthorized") });
    }
    next();
  };
};

module.exports = { verifyToken, requireRole };

