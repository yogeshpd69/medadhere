const express = require("express");
const router = express.Router();
const { verifyToken, requireRole } = require("../middleware/auth");
const ctrl = require("../controllers/nurse/nurseController");

// All nurse routes require role = "nurse"
router.use(verifyToken, requireRole("nurse"));

// ─── Profile ──────────────────────────────────────────────────
router.get("/profile",   ctrl.getProfile);
router.patch("/profile", ctrl.updateProfile);

// ─── Patients ─────────────────────────────────────────────────
router.get("/patients",                          ctrl.getMyPatients);
router.get("/patients/:patientId",               ctrl.getPatientInfo);
router.get("/patients/:patientId/schedule",      ctrl.getPatientSchedule);
router.get("/patients/:patientId/notes",         ctrl.getClinicalNotes);
router.post("/patients/:patientId/notes",        ctrl.addClinicalNote);

// ─── Dose Logging ─────────────────────────────────────────────
router.get("/pending",    ctrl.getTodayPending);
router.post("/doses/log", ctrl.logDose);

// ─── Notifications ────────────────────────────────────────────
router.get("/notifications", ctrl.getNotifications);
router.patch("/notifications/read", ctrl.markNotificationsRead);
router.post("/chatbot", ctrl.chatWithBot);
router.get("/chatbot/history", ctrl.getChatbotHistory);
router.get("/chatbot/conversations", ctrl.getChatbotConversations);

module.exports = router;

