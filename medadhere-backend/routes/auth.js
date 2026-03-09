const express = require("express");
const router = express.Router();
const { db, auth, COLLECTIONS } = require("../config/firebase");
const { asyncHandler } = require("../middleware/errorHandler");

/**
 * POST /auth/login
 * Body: { id, password, role }
 * role: "nurse" | "patient"
 *
 * Flow:
 * 1. Look up the user by their custom nurseId/patientId field
 * 2. Firebase Auth requires email — we stored a fallback email at creation
 * 3. Return a custom token that Flutter exchanges for an ID token
 *
 * Note: The supervisor logs in directly via the web portal using
 * Firebase Auth email/password — no custom endpoint needed.
 */
router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const t = req.t;
    const { id, password, role } = req.body;

    if (!id || !password || !["nurse", "patient"].includes(role)) {
      return res.status(400).json({ message: t("auth.invalid_credentials") });
    }

    // Find user by their hospital ID in Firestore
    const collection = role === "nurse" ? COLLECTIONS.NURSES : COLLECTIONS.PATIENTS;
    const idField    = role === "nurse" ? "nurseId" : "patientId";

    const snap = await db
      .collection(collection)
      .where(idField, "==", id)
      .limit(1)
      .get();

    if (snap.empty) {
      return res.status(401).json({ message: t("auth.invalid_credentials") });
    }

    const userDoc  = snap.docs[0];
    const userData = userDoc.data();

    if (!userData.active) {
      return res.status(403).json({ message: t("auth.account_inactive") });
    }

    // Derive the email we stored at creation
    const email = userData.email || `${id}@medadhere.internal`;

    // We verify identity by attempting Firebase sign-in via REST API.
    // The client (Flutter) should normally do this — but for server-verified
    // login we use the Firebase Auth REST endpoint.
    const FIREBASE_API_KEY = process.env.FIREBASE_WEB_API_KEY;

    if (!FIREBASE_API_KEY) {
      // Fallback: generate a custom token (client must verify password themselves)
      const customToken = await auth.createCustomToken(userDoc.id, { role });
      return res.json({
        customToken,
        uid: userDoc.id,
        role,
        preferredLang: userData.preferredLang || "en",
        message: "Use this customToken with Firebase signInWithCustomToken()",
      });
    }

    // With FIREBASE_WEB_API_KEY set, verify password via Firebase Auth REST
    const fetch = (...args) => import("node-fetch").then(({ default: f }) => f(...args));
    const signInRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      }
    );

    const signInData = await signInRes.json();

    if (!signInRes.ok || signInData.error) {
      return res.status(401).json({ message: t("auth.invalid_credentials") });
    }

    res.json({
      idToken:      signInData.idToken,
      refreshToken: signInData.refreshToken,
      expiresIn:    signInData.expiresIn,
      uid:          userDoc.id,
      role,
      preferredLang: userData.preferredLang || "en",
    });
  })
);

/**
 * POST /auth/refresh
 * Body: { refreshToken }
 * Exchanges a Firebase refresh token for a new ID token.
 */
router.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    const t = req.t;
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ message: t("auth.token_missing") });

    const FIREBASE_API_KEY = process.env.FIREBASE_WEB_API_KEY;
    if (!FIREBASE_API_KEY) {
      return res.status(501).json({ message: "Token refresh must be done client-side via Firebase SDK." });
    }

    const fetch = (...args) => import("node-fetch").then(({ default: f }) => f(...args));
    const refreshRes = await fetch(
      `https://securetoken.googleapis.com/v1/token?key=${FIREBASE_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grant_type: "refresh_token", refresh_token: refreshToken }),
      }
    );

    const data = await refreshRes.json();
    if (!refreshRes.ok || data.error) {
      return res.status(401).json({ message: t("auth.token_invalid") });
    }

    res.json({ idToken: data.id_token, refreshToken: data.refresh_token, expiresIn: data.expires_in });
  })
);

module.exports = router;

