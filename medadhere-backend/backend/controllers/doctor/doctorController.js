const { db, COLLECTIONS } = require("../../config/firebase");
const { asyncHandler } = require("../../middleware/errorHandler");

// ─── CARDEX / SCHEDULE MANAGEMENT ─────────────────────────────────────

// POST /doctor/schedules  → Create a new Cardex (Medication Schedule) for a patient
const createCardex = asyncHandler(async (req, res) => {
  const t = req.t;
  const { patientId, diagnosis, diet, specialAdvice, doses } = req.body;
  // doses: [{ doseId, medicineName, dosage, route, instructions, frequency, scheduledAt, startDate, discontinueDate }]

  const patientSnap = await db.collection(COLLECTIONS.PATIENTS).doc(patientId).get();
  if (!patientSnap.exists) return res.status(404).json({ message: t("patient.not_found") || "Patient not found" });

  const patient = patientSnap.data();

  const scheduleData = {
    patientId,
    patientName: patient.fullName,
    diagnosis: diagnosis || "",
    diet: diet || "",
    specialAdvice: specialAdvice || "",
    doses: doses.map((d) => ({
      ...d,
      status: "pending",
      reminderSent: false,
      overdueAlertSent: false,
    })),
    active: true,
    createdBy: req.user.uid,
    createdAt: new Date().toISOString(),
  };

  await db.collection(COLLECTIONS.SCHEDULES).add(scheduleData);

  res.status(201).json({ message: "Cardex schedule created successfully" });
});

// GET /doctor/schedules/:patientId  → Get active Cardex schedules for a patient
const getPatientCardex = asyncHandler(async (req, res) => {
  const { patientId } = req.params;
  const snap = await db
    .collection(COLLECTIONS.SCHEDULES)
    .where("patientId", "==", patientId)
    .where("active", "==", true)
    .get();
    
  const schedules = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  res.json({ schedules });
});

// GET /doctor/patients  → Get all patients (so doctors can select who to assign Cardex to)
const getPatientsForDoctor = asyncHandler(async (req, res) => {
  const snap = await db.collection(COLLECTIONS.PATIENTS).get();
  const patients = snap.docs.map((doc) => ({ uid: doc.id, ...doc.data() }));
  res.json({ patients });
});

module.exports = {
  createCardex,
  getPatientCardex,
  getPatientsForDoctor,
};
