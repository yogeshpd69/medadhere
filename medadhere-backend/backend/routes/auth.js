const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { db, auth, COLLECTIONS } = require("../config/firebase");
const { asyncHandler } = require("../middleware/errorHandler");
const { verifyToken } = require("../middleware/auth");

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret";
const ACCESS_TOKEN_EXPIRY = "1h";
const REFRESH_TOKEN_EXPIRY = "7d";

/**
 * POST /auth/login
 * Body: { id, password, role }
 * role: "nurse" | "patient" | "supervisor" | "doctor"
 *
 * Flow:
 * 1. Look up the user by their custom nurseId/patientId field (for nurse/patient)
 * 2. Return a custom token that Flutter exchanges for an ID token
 *
 * Note: Supervisors and Doctors log in directly via the web portal using
 * Firebase Auth email/password — handled in block 2.
 */
router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const t = req.t;
    const { id, password, role } = req.body;

    if (!id || !password) {
      return res.status(400).json({ message: t("auth.invalid_credentials") });
    }

    // ─── 1. HANDLE NURSE / PATIENT / DOCTOR (Custom JWT) ───────────────────
    if (["nurse", "patient", "doctor"].includes(role)) {
      let collection, idField;
      if (role === "nurse") { collection = COLLECTIONS.NURSES; idField = "nurseId"; }
      else if (role === "patient") { collection = COLLECTIONS.PATIENTS; idField = "patientId"; }
      else if (role === "doctor") { collection = COLLECTIONS.DOCTORS; idField = "doctorId"; }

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

      // Verify Password
      const isMatch = await bcrypt.compare(password, userData.passwordHash);
      if (!isMatch) {
        return res.status(401).json({ message: t("auth.invalid_credentials") });
      }

      // Generate Tokens
      const payload = { uid: userDoc.id, role };
      const accessToken  = jwt.sign(payload, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
      const refreshToken = jwt.sign(payload, JWT_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRY });

      // Store refresh token in Firestore
      await userDoc.ref.update({ refreshToken });

      return res.json({
        accessToken,
        refreshToken,
        uid: userDoc.id,
        role,
        preferredLang: userData.preferredLang || "en",
      });
    }

    // ─── 2. HANDLE SUPERVISOR (Firebase Auth) ─────────────────────
    // If no role or role is supervisor, we use Firebase Auth REST API
    // The id here is expected to be an email for Supervisors
    const FIREBASE_API_KEY = process.env.FIREBASE_WEB_API_KEY;

    if (!FIREBASE_API_KEY) {
      return res.status(500).json({ message: "Server configuration error: Missing Firebase API Key" });
    }

    const signInRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: id, password, returnSecureToken: true }),
      }
    );

    const signInData = await signInRes.json();

    if (!signInRes.ok || signInData.error) {
      console.error("Firebase Auth Error:", signInData.error);
      return res.status(401).json({ message: t("auth.invalid_credentials") });
    }

    res.json({
      idToken:      signInData.idToken,
      refreshToken: signInData.refreshToken,
      expiresIn:    signInData.expiresIn,
      uid:          signInData.localId,
      role:         "supervisor",
      preferredLang: "en",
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
    const { refreshToken, role } = req.body;
    if (!refreshToken) return res.status(400).json({ message: t("auth.token_missing") });

    // ─── 1. HANDLE NURSE / PATIENT / DOCTOR (Custom JWT) ───────────────────
    if (["nurse", "patient", "doctor"].includes(role)) {
      try {
        const decoded = jwt.verify(refreshToken, JWT_SECRET);
        let collection;
        if (role === "nurse") collection = COLLECTIONS.NURSES;
        else if (role === "patient") collection = COLLECTIONS.PATIENTS;
        else if (role === "doctor") collection = COLLECTIONS.DOCTORS;

        const userDoc = await db.collection(collection).doc(decoded.uid).get();
        if (!userDoc.exists || userDoc.data().refreshToken !== refreshToken) {
          return res.status(401).json({ message: t("auth.token_invalid") });
        }

        const payload = { uid: decoded.uid, role };
        const newAccessToken  = jwt.sign(payload, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
        const newRefreshToken = jwt.sign(payload, JWT_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRY });

        await userDoc.ref.update({ refreshToken: newRefreshToken });

        return res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
      } catch (err) {
        return res.status(401).json({ message: t("auth.token_invalid") });
      }
    }

    // ─── 2. HANDLE SUPERVISOR (Firebase Auth) ─────────────────────
    const FIREBASE_API_KEY = process.env.FIREBASE_WEB_API_KEY;
    if (!FIREBASE_API_KEY) {
      return res.status(501).json({ message: "Token refresh must be done client-side via Firebase SDK." });
    }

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

/**
 * PATCH /auth/fcm-token
 * Body: { fcmToken }
 * Updates the FCM token for the currently authenticated user.
 */
router.patch(
  "/fcm-token",
  verifyToken,
  asyncHandler(async (req, res) => {
    const { fcmToken } = req.body;
    const { uid, role } = req.user;

    let collection;
    if (role === "nurse") collection = COLLECTIONS.NURSES;
    else if (role === "patient") collection = COLLECTIONS.PATIENTS;
    else if (role === "supervisor") collection = COLLECTIONS.SUPERVISORS;
    else if (role === "doctor") collection = COLLECTIONS.DOCTORS;

    if (!collection) {
      return res.status(400).json({ message: "Invalid role for FCM token update" });
    }

    await db.collection(collection).doc(uid).update({ fcmToken });

    res.json({ message: "FCM token updated successfully" });
  })
);

module.exports = router;

