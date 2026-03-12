const express = require("express");
const router = express.Router();
const doctorController = require("../controllers/doctor/doctorController");
const { verifyToken, verifyRole } = require("../middleware/auth");

// Only doctors can access these routes
router.use(verifyToken);
router.use(verifyRole(["doctor"]));

router.get("/patients", doctorController.getPatientsForDoctor);
router.post("/schedules", doctorController.createCardex);
router.get("/schedules/:patientId", doctorController.getPatientCardex);

module.exports = router;
