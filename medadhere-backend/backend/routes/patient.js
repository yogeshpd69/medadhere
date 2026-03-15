const express = require("express");
const router = express.Router();
const { verifyToken, requireRole } = require("../middleware/auth");
const ctrl = require("../controllers/patient/patientController");

// All patient routes require role = "patient"
router.use(verifyToken, requireRole("patient"));

// ─── Profile ──────────────────────────────────────────────────
router.get("/profile",   ctrl.getProfile);
router.patch("/profile", ctrl.updateProfile);

// ─── Medications & Adherence ──────────────────────────────────
router.get("/medications", ctrl.getCurrentMedications);
router.get("/adherence",   ctrl.getAdherenceHistory);

// ─── Reports & Billing ────────────────────────────────────────
router.get("/reports", ctrl.getReports);

// ─── Notifications ────────────────────────────────────────────
router.get("/notifications",                    ctrl.getNotifications);
router.patch("/notifications/:notifId/read",    ctrl.markNotificationRead);

// ─── Health Chatbot (Claude AI) ───────────────────────────────
router.post("/chatbot", ctrl.chatWithBot);
router.get("/chatbot/history", ctrl.getChatbotHistory);

// ─── Emergency SOS ────────────────────────────────────────────
router.post("/emergency", ctrl.triggerEmergency);

module.exports = router;

