const express = require("express");
const router = express.Router();
const doctorController = require("../controllers/doctor/doctorController");
const { verifyToken, verifyRole } = require("../middleware/auth");

// Only doctors can access these routes
router.use(verifyToken);
router.use(verifyRole("doctor"));

router.get("/patients", doctorController.getPatientsForDoctor);
router.post("/schedules", doctorController.createCardex);
router.get("/schedules/:patientId", doctorController.getPatientCardex);
router.get("/profile", doctorController.getProfile);
router.get("/notifications", doctorController.getNotifications);
router.patch("/notifications/read", doctorController.markNotificationsRead);
router.delete("/schedules/:scheduleId/doses/:doseId", doctorController.deleteMedication);
router.post("/chatbot", doctorController.chatWithBot);
router.get("/chatbot/history", doctorController.getChatbotHistory);
router.get("/chatbot/conversations", doctorController.getChatbotConversations);

module.exports = router;
