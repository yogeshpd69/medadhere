const express = require("express");
const router = express.Router();
const { verifyToken, requireRole } = require("../middleware/auth");
const ctrl = require("../controllers/supervisor/supervisorController");

// All supervisor routes require a valid token with role = "supervisor"
router.use(verifyToken, requireRole("supervisor"));

// ─── Profile ──────────────────────────────────────────────────
router.get("/profile", ctrl.getProfile);

// ─── Doctor Management ────────────────────────────────────────
router.get("/doctors",           ctrl.getDoctors);
router.post("/doctors",          ctrl.createDoctor);
router.patch("/doctors/:uid",    ctrl.updateDoctor);
router.delete("/doctors/:uid",   ctrl.deleteDoctor);

// ─── Nurse Management ─────────────────────────────────────────
router.get("/nurses",            ctrl.getNurses);
router.post("/nurses",           ctrl.createNurse);
router.patch("/nurses/:uid",     ctrl.updateNurse);
router.delete("/nurses/:uid",    ctrl.deleteNurse);

// ─── Patient Management ───────────────────────────────────────
router.get("/patients",                        ctrl.getPatients);
router.post("/patients",                       ctrl.createPatient);
router.patch("/patients/:uid",                 ctrl.updatePatient);
router.patch("/patients/:uid/deactivate",      ctrl.deactivatePatient);
router.delete("/patients/:uid",               ctrl.deletePatient);

// ─── Assignments ──────────────────────────────────────────────
router.post("/assignments",          ctrl.assignNurseToPatient);
router.patch("/assignments/reassign", ctrl.reassignNurse);

// ─── Schedules ────────────────────────────────────────────────
router.post("/schedules",              ctrl.createSchedule);
router.patch("/schedules/:scheduleId", ctrl.updateSchedule);
router.get("/schedules",               ctrl.getAllSchedules);

// ─── Overview & Reports ───────────────────────────────────────
router.get("/overview",                          ctrl.getOverview);
router.get("/patients/:uid/adherence",           ctrl.getAdherenceReport);

module.exports = router;

