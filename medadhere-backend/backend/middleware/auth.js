const jwt = require("jsonwebtoken");
const { auth, db, COLLECTIONS } = require("../config/firebase");

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret";

// ─────────────────────────────────────────────────────────────
// verifyToken
// Verifies EITHER a custom JWT (Nurse/Patient) OR 
// a Firebase ID token (Supervisor) from Authorization header.
// Attaches decoded user + Firestore profile to req.user
const verifyToken = async (req, res, next) => {
  const t = req.t;
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.log(`[auth] Rejecting token: missing or not Bearer (Header: ${authHeader})`);
      return res.status(401).json({ message: t("auth.token_missing") });
    }

    const token = authHeader.split("Bearer ")[1];
    if (token === "null" || token === "undefined" || !token) {
      console.log(`[auth] Rejecting token: parsed token is ${token}`);
      return res.status(401).json({ message: t("auth.token_missing") });
    }

    let decoded = null;
    let isFirebaseToken = false;

    // 1. Try verifying as Custom JWT first
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (jwtErr) {
      // 2. If JWT fails, try Firebase ID Token
      try {
        decoded = await auth.verifyIdToken(token);
        isFirebaseToken = true;
      } catch (fbErr) {
        console.log(`[auth] Rejecting token: both JWT and Firebase verification failed. Token snippet: ${token.substring(0, 10)}... fbErr: ${fbErr.message}`);
        return res.status(401).json({ message: t("auth.token_invalid") });
      }
    }

    const uid = decoded.uid || decoded.sub; // Firebase uses sub or uid
    let role = decoded.role; // custom claim in FB or payload in JWT
    let userDoc = null;

    // If it's a Firebase token without a role claim, it must be a supervisor
    if (isFirebaseToken && !role) {
      // Check if there's a doctor doc for this UID first
      const doctorSnap = await db.collection(COLLECTIONS.DOCTORS).doc(uid).get();
      if (doctorSnap.exists) {
        role = "doctor";
        console.log(`[auth] Resolved role manually: doctor for UID ${uid}`);
      } else {
        role = "supervisor";
        console.log(`[auth] Resolved role manually: supervisor for UID ${uid}`);
      }
    }

    if (role === "supervisor") {
      userDoc = await db.collection(COLLECTIONS.SUPERVISORS).doc(uid).get();
      if (!userDoc.exists) {
        req.user = { uid, role: "supervisor", name: "Supervisor", hospitalName: "MedAdhere Hospital", active: true };
        return next();
      }
    } else if (role === "doctor") {
      userDoc = await db.collection(COLLECTIONS.DOCTORS).doc(uid).get();
      if (!userDoc.exists) {
        req.user = { uid, role: "doctor", name: "Doctor", active: true };
        return next();
      }
    } else if (role === "nurse") {
      userDoc = await db.collection(COLLECTIONS.NURSES).doc(uid).get();
    } else if (role === "patient") {
      userDoc = await db.collection(COLLECTIONS.PATIENTS).doc(uid).get();
    }

    if (!userDoc || !userDoc.exists) {
      console.log(`[auth] Rejecting token: Role '${role}' but userDoc not found for UID '${uid}'`);
      return res.status(401).json({ message: t("auth.unauthorized") });
    }

    const userData = userDoc.data();

    // Block deactivated accounts
    if (userData.active === false) {
      return res.status(403).json({ message: t("auth.account_inactive") });
    }

    req.user = {
      uid,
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
  const allowedRoles = roles.flat();
  return (req, res, next) => {
    const t = req.t;
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: t("auth.unauthorized") });
    }
    next();
  };
};

module.exports = { verifyToken, requireRole, verifyRole: requireRole };

