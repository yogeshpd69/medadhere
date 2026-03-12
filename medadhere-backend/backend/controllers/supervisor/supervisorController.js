const { db, auth, COLLECTIONS } = require("../../config/firebase");
const { asyncHandler } = require("../../middleware/errorHandler");
const bcrypt = require("bcryptjs");
const {
  notifyNewAssignment,
  notifyReassignment,
} = require("../../services/notificationService");

// GET /supervisor/profile → Get own profile info
const getProfile = asyncHandler(async (req, res) => {
  const snap = await db.collection(COLLECTIONS.SUPERVISORS).doc(req.user.uid).get();
  if (!snap.exists) return res.status(404).json({ message: "Supervisor not found" });
  res.json({ supervisor: { uid: snap.id, ...snap.data() } });
});

// ─── DOCTOR MANAGEMENT ─────────────────────────────────────────

// POST /supervisor/doctors  → Create a doctor account
const createDoctor = asyncHandler(async (req, res) => {
  const t = req.t;
  const { fullName, doctorId, email, phone, specialty, password, preferredLang } = req.body;

  // Hash password for custom JWT auth
  const passwordHash = await bcrypt.hash(password, 10);

  const docRef = db.collection(COLLECTIONS.DOCTORS).doc(); // Auto-generate UID
  const uid = docRef.id;

  await docRef.set({
    uid,
    doctorId,
    fullName,
    email: email || null,
    phone: phone || null,
    specialty,
    passwordHash,
    role: "doctor",
    preferredLang: preferredLang || "en",
    active: true,
    fcmToken: null,
    createdAt: new Date().toISOString(),
  });

  res.status(201).json({ message: t("doctor.created") || "Doctor created successfully", uid });
});

// PATCH /supervisor/doctors/:uid  → Edit a doctor account
const updateDoctor = asyncHandler(async (req, res) => {
  const t = req.t;
  const { uid } = req.params;
  const allowed = ["fullName", "email", "phone", "specialty", "active", "preferredLang"];
  const updates = {};
  allowed.forEach((k) => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

  await db.collection(COLLECTIONS.DOCTORS).doc(uid).update(updates);
  res.json({ message: t("doctor.updated") || "Doctor updated successfully" });
});

// GET /supervisor/doctors  → Get all doctors
const getDoctors = asyncHandler(async (req, res) => {
  const snap = await db.collection(COLLECTIONS.DOCTORS).get();
  const doctors = snap.docs.map(doc => ({ uid: doc.id, ...doc.data() }));
  res.json({ doctors });
});

// ─── NURSE MANAGEMENT ─────────────────────────────────────────

// POST /supervisor/nurses  → Create a nurse account
const createNurse = asyncHandler(async (req, res) => {
  const t = req.t;
  const { fullName, nurseId, email, phone, department, password, preferredLang } = req.body;

  // Hash password for custom JWT auth
  const passwordHash = await bcrypt.hash(password, 10);

  // Save nurse profile to Firestore (No longer creating Firebase Auth user)
  const docRef = db.collection(COLLECTIONS.NURSES).doc(); // Auto-generate UID
  const uid = docRef.id;

  await docRef.set({
    uid,
    nurseId,
    fullName,
    email: email || null,
    phone,
    department,
    passwordHash,
    role: "nurse",
    preferredLang: preferredLang || "en",
    active: true,
    fcmToken: null,
    createdAt: new Date().toISOString(),
  });

  res.status(201).json({ message: t("nurse.created"), uid });
});

// PATCH /supervisor/nurses/:uid  → Edit a nurse account
const updateNurse = asyncHandler(async (req, res) => {
  const t = req.t;
  const { uid } = req.params;
  const allowed = ["fullName", "email", "phone", "department", "active", "preferredLang"];
  const updates = {};
  allowed.forEach((k) => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

  await db.collection(COLLECTIONS.NURSES).doc(uid).update(updates);
  res.json({ message: t("nurse.updated") });
});

// GET /supervisor/nurses  → Get all nurses
const getNurses = asyncHandler(async (req, res) => {
  const snap = await db.collection(COLLECTIONS.NURSES).get();
  const nurses = snap.docs.map(doc => ({ uid: doc.id, ...doc.data() }));
  res.json({ nurses });
});

// ─── PATIENT MANAGEMENT ───────────────────────────────────────

// POST /supervisor/patients  → Create a patient account
const createPatient = asyncHandler(async (req, res) => {
  const t = req.t;
  const {
    fullName, patientId, dob, gender, email, phone,
    emergencyContactName, emergencyContactPhone,
    bloodGroup, medicalHistory, diagnosedDiseases,
    password, preferredLang,
  } = req.body;

  // Hash password for custom JWT auth
  const passwordHash = await bcrypt.hash(password, 10);

  const docRef = db.collection(COLLECTIONS.PATIENTS).doc(); // Auto-generate UID
  const uid = docRef.id;

  await docRef.set({
    uid,
    patientId,
    fullName,
    dob,
    gender,
    email: email || null,
    phone,
    emergencyContactName,
    emergencyContactPhone,
    bloodGroup,
    medicalHistory,
    diagnosedDiseases,   // array of strings
    passwordHash,
    role: "patient",
    preferredLang: preferredLang || "en",
    active: true,
    fcmToken: null,
    createdAt: new Date().toISOString(),
  });

  res.status(201).json({ message: t("patient.created"), uid });
});

// PATCH /supervisor/patients/:uid  → Edit patient details
const updatePatient = asyncHandler(async (req, res) => {
  const t = req.t;
  const { uid } = req.params;
  const allowed = [
    "fullName", "dob", "gender", "email", "phone",
    "emergencyContactName", "emergencyContactPhone",
    "bloodGroup", "medicalHistory", "diagnosedDiseases", "preferredLang",
  ];
  const updates = {};
  allowed.forEach((k) => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
  updates.updatedAt = new Date().toISOString();

  await db.collection(COLLECTIONS.PATIENTS).doc(uid).update(updates);
  res.json({ message: t("patient.updated") });
});

// GET /supervisor/patients  → Get all patients
const getPatients = asyncHandler(async (req, res) => {
  const snap = await db.collection(COLLECTIONS.PATIENTS).get();
  const patients = snap.docs.map(doc => ({ uid: doc.id, ...doc.data() }));
  res.json({ patients });
});

// PATCH /supervisor/patients/:uid/deactivate  → Discharge patient
const deactivatePatient = asyncHandler(async (req, res) => {
  const t = req.t;
  const { uid } = req.params;
  const patientSnap = await db.collection(COLLECTIONS.PATIENTS).doc(uid).get();

  if (!patientSnap.exists) return res.status(404).json({ message: t("patient.not_found") });
  if (patientSnap.data().active === false)
    return res.status(400).json({ message: t("patient.already_inactive") });

  await db.collection(COLLECTIONS.PATIENTS).doc(uid).update({
    active: false,
    dischargedAt: new Date().toISOString(),
  });

  // Deactivate all assignments for this patient
  const assignSnap = await db
    .collection(COLLECTIONS.ASSIGNMENTS)
    .where("patientId", "==", uid)
    .where("active", "==", true)
    .get();
  const batch = db.batch();
  assignSnap.docs.forEach((d) => batch.update(d.ref, { active: false }));
  await batch.commit();

  res.json({ message: t("patient.deactivated") });
});

// ─── ASSIGNMENT ───────────────────────────────────────────────

// POST /supervisor/assignments  → Assign nurse to patient (with shift)
const assignNurseToPatient = asyncHandler(async (req, res) => {
  const t = req.t;
  const { nurseId, patientId, shift } = req.body;
  // shift: "morning" | "evening" | "night"

  const [nurseSnap, patientSnap] = await Promise.all([
    db.collection(COLLECTIONS.NURSES).doc(nurseId).get(),
    db.collection(COLLECTIONS.PATIENTS).doc(patientId).get(),
  ]);

  if (!nurseSnap.exists)   return res.status(404).json({ message: t("nurse.not_found") });
  if (!patientSnap.exists) return res.status(404).json({ message: t("patient.not_found") });

  // Check for existing active assignment for same patient+shift
  const existing = await db
    .collection(COLLECTIONS.ASSIGNMENTS)
    .where("patientId", "==", patientId)
    .where("shift", "==", shift)
    .where("active", "==", true)
    .limit(1)
    .get();

  if (!existing.empty) {
    return res.status(409).json({
      message: `An active ${shift}-shift assignment already exists for this patient. Use reassign instead.`,
    });
  }

  await db.collection(COLLECTIONS.ASSIGNMENTS).add({
    nurseId,
    patientId,
    shift,
    active: true,
    assignedBy: req.user.uid,
    assignedAt: new Date().toISOString(),
  });

  const nurse = nurseSnap.data();
  const patient = patientSnap.data();
  await notifyNewAssignment({ id: nurseId, ...nurse }, patient.fullName, t);

  res.status(201).json({ message: t("nurse.assigned") });
});

// PATCH /supervisor/assignments/reassign  → Reassign nurse on a shift
const reassignNurse = asyncHandler(async (req, res) => {
  const t = req.t;
  const { patientId, shift, newNurseId } = req.body;

  // Find existing active assignment
  const existingSnap = await db
    .collection(COLLECTIONS.ASSIGNMENTS)
    .where("patientId", "==", patientId)
    .where("shift", "==", shift)
    .where("active", "==", true)
    .limit(1)
    .get();

  if (existingSnap.empty)
    return res.status(404).json({ message: "No active assignment found for this shift." });

  const assignDoc = existingSnap.docs[0];
  const oldNurseId = assignDoc.data().nurseId;

  // Deactivate old assignment
  await assignDoc.ref.update({ active: false, endedAt: new Date().toISOString() });

  // Create new assignment
  await db.collection(COLLECTIONS.ASSIGNMENTS).add({
    nurseId: newNurseId,
    patientId,
    shift,
    active: true,
    assignedBy: req.user.uid,
    assignedAt: new Date().toISOString(),
  });

  // Fetch docs for notifications
  const [oldNurseSnap, newNurseSnap, patientSnap] = await Promise.all([
    db.collection(COLLECTIONS.NURSES).doc(oldNurseId).get(),
    db.collection(COLLECTIONS.NURSES).doc(newNurseId).get(),
    db.collection(COLLECTIONS.PATIENTS).doc(patientId).get(),
  ]);

  const newNurse = newNurseSnap.data();
  const patient  = patientSnap.data();

  await notifyReassignment({
    oldNurseDoc: { id: oldNurseId, ...oldNurseSnap.data() },
    newNurseName: newNurse.fullName,
    patientDoc:   { id: patientId, ...patient },
    patientName:  patient.fullName,
    t,
  });

  // Also notify new nurse of their new assignment
  const { notifyNewAssignment: notifyNew } = require("../../services/notificationService");
  await notifyNew({ id: newNurseId, ...newNurse }, patient.fullName, t);

  res.json({ message: t("nurse.reassigned") });
});

// ─── SCHEDULE MANAGEMENT ─────────────────────────────────────

// POST /supervisor/schedules  → Create a medication schedule for a patient
const createSchedule = asyncHandler(async (req, res) => {
  const t = req.t;
  const { patientId, doses } = req.body;
  // doses: [{ doseId, medicineName, dosage, scheduledAt (ISO), shift, instructions }]

  const patientSnap = await db.collection(COLLECTIONS.PATIENTS).doc(patientId).get();
  if (!patientSnap.exists) return res.status(404).json({ message: t("patient.not_found") });

  const patient = patientSnap.data();

  await db.collection(COLLECTIONS.SCHEDULES).add({
    patientId,
    patientName: patient.fullName,
    doses: doses.map((d) => ({
      ...d,
      status: "pending",
      reminderSent: false,
      overdueAlertSent: false,
    })),
    active: true,
    createdBy: req.user.uid,
    createdAt: new Date().toISOString(),
  });

  res.status(201).json({ message: t("schedule.created") });
});

// PATCH /supervisor/schedules/:scheduleId  → Update a schedule
const updateSchedule = asyncHandler(async (req, res) => {
  const t = req.t;
  const { scheduleId } = req.params;
  const { doses } = req.body;

  const ref = db.collection(COLLECTIONS.SCHEDULES).doc(scheduleId);
  const snap = await ref.get();
  if (!snap.exists) return res.status(404).json({ message: t("schedule.not_found") });

  await ref.update({
    doses: doses.map((d) => ({
      ...d,
      status: d.status || "pending",
      reminderSent: d.reminderSent || false,
      overdueAlertSent: d.overdueAlertSent || false,
    })),
    updatedAt: new Date().toISOString(),
  });

  res.json({ message: t("schedule.updated") });
});

// ─── OVERVIEW / REPORTS ──────────────────────────────────────

// GET /supervisor/overview  → All active patient-nurse assignments
const getOverview = asyncHandler(async (req, res) => {
  const assignSnap = await db
    .collection(COLLECTIONS.ASSIGNMENTS)
    .where("active", "==", true)
    .get();

  const assignments = assignSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

  // Collect unique nurse/patient IDs to batch fetch their real names
  const nurseIds = [...new Set(assignments.map(a => a.nurseId))];
  const patientIds = [...new Set(assignments.map(a => a.patientId))];

  // Map to store names
  const nurseMap = {};
  const patientMap = {};

  if (nurseIds.length > 0 || patientIds.length > 0) {
    const [nurseDocs, patientDocs] = await Promise.all([
      nurseIds.length ? Promise.all(nurseIds.map(id => db.collection(COLLECTIONS.NURSES).doc(id).get())) : [],
      patientIds.length ? Promise.all(patientIds.map(id => db.collection(COLLECTIONS.PATIENTS).doc(id).get())) : []
    ]);

    nurseDocs.forEach(doc => { if (doc.exists) nurseMap[doc.id] = doc.data().fullName; });
    patientDocs.forEach(doc => { if (doc.exists) patientMap[doc.id] = doc.data().fullName; });
  }

  // Enrich assignment array with valid human-readable names
  const enrichedAssignments = assignments.map(a => ({
    ...a,
    nurseName: nurseMap[a.nurseId] || a.nurseId,
    patientName: patientMap[a.patientId] || a.patientId,
  }));

  // Fetch pending doses or something similar to get an overview of actual adherece.
  // For the moment, we just count the active arrays
  res.json({ assignments: enrichedAssignments });
});

// GET /supervisor/schedules  → All active schedules
const getAllSchedules = asyncHandler(async (req, res) => {
  const snap = await db
    .collection(COLLECTIONS.SCHEDULES)
    .where("active", "==", true)
    .get();
  const schedules = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  res.json({ schedules });
});

// GET /supervisor/patients/:uid/adherence  → Adherence report for a patient
const getAdherenceReport = asyncHandler(async (req, res) => {
  const { uid } = req.params;
  const logsSnap = await db
    .collection(COLLECTIONS.DOSE_LOGS)
    .where("patientId", "==", uid)
    .orderBy("loggedAt", "desc")
    .get();

  const logs = logsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const total   = logs.length;
  const taken   = logs.filter((l) => l.status === "taken").length;
  const delayed = logs.filter((l) => l.status === "delayed").length;
  const missed  = logs.filter((l) => l.status === "missed").length;
  const skipped = logs.filter((l) => l.status === "skipped").length;

  res.json({
    patientId: uid,
    total,
    taken,
    delayed,
    missed,
    skipped,
    adherenceRate: total > 0 ? ((taken / total) * 100).toFixed(1) + "%" : "N/A",
    logs,
  });
});

module.exports = {
  getProfile,
  createDoctor, updateDoctor, getDoctors,
  createNurse, updateNurse, getNurses,
  createPatient, updatePatient, deactivatePatient, getPatients,
  assignNurseToPatient, reassignNurse,
  createSchedule, updateSchedule,
  getOverview, getAllSchedules, getAdherenceReport,
};

