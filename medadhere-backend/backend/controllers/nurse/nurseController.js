const { db, COLLECTIONS } = require("../../config/firebase");
const { asyncHandler } = require("../../middleware/errorHandler");
const { notifyDoseConfirmed } = require("../../services/notificationService");
const { v4: uuidv4 } = require("uuid");

const VALID_STATUSES = ["taken", "delayed", "missed", "skipped"];

// GET /nurse/profile → Get own profile info
const getProfile = asyncHandler(async (req, res) => {
  const snap = await db.collection(COLLECTIONS.NURSES).doc(req.user.uid).get();
  if (!snap.exists) return res.status(404).json({ message: "Nurse not found" });
  
  const { passwordHash, refreshToken, ...safeData } = snap.data();
  res.json({ nurse: { uid: snap.id, ...safeData } });
});

// PATCH /nurse/profile  → Update own profile
const updateProfile = asyncHandler(async (req, res) => {
  const t = req.t;
  const allowed = ["fullName", "phone", "department", "fcmToken", "preferredLang"];
  const updates = {};
  allowed.forEach((k) => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
  updates.updatedAt = new Date().toISOString();

  await db.collection(COLLECTIONS.NURSES).doc(req.user.uid).update(updates);
  res.json({ message: t("nurse.updated") });
});

// GET /nurse/patients  → List all patients assigned to this nurse
const getMyPatients = asyncHandler(async (req, res) => {
  const assignSnap = await db
    .collection(COLLECTIONS.ASSIGNMENTS)
    .where("nurseId", "==", req.user.uid)
    .where("active", "==", true)
    .get();

  if (assignSnap.empty) return res.json({ patients: [] });

  const patientIds = [...new Set(assignSnap.docs.map((d) => d.data().patientId))];

  const patientDocs = await Promise.all(
    patientIds.map((id) => db.collection(COLLECTIONS.PATIENTS).doc(id).get())
  );

  const patients = patientDocs
    .filter((d) => d.exists && d.data().active)
    .map((d) => {
      const { password, fcmToken, ...safeData } = d.data();
      return { id: d.id, ...safeData };
    });

  res.json({ patients });
});

// GET /nurse/patients/:patientId  → View full patient info
const getPatientInfo = asyncHandler(async (req, res) => {
  const t = req.t;
  const { patientId } = req.params;

  // Verify this nurse is assigned to this patient
  const assignSnap = await db
    .collection(COLLECTIONS.ASSIGNMENTS)
    .where("nurseId", "==", req.user.uid)
    .where("patientId", "==", patientId)
    .where("active", "==", true)
    .limit(1)
    .get();

  if (assignSnap.empty)
    return res.status(403).json({ message: t("auth.unauthorized") });

  const snap = await db.collection(COLLECTIONS.PATIENTS).doc(patientId).get();
  if (!snap.exists) return res.status(404).json({ message: t("patient.not_found") });

  const { password, fcmToken, ...safeData } = snap.data();
  res.json({ patient: { id: snap.id, ...safeData } });
});

// GET /nurse/patients/:patientId/schedule  → View patient's med schedule
const getPatientSchedule = asyncHandler(async (req, res) => {
  const t = req.t;
  const { patientId } = req.params;
  const { date } = req.query; // optional: filter by date (YYYY-MM-DD)

  // Verify assignment
  const assignSnap = await db
    .collection(COLLECTIONS.ASSIGNMENTS)
    .where("nurseId", "==", req.user.uid)
    .where("patientId", "==", patientId)
    .where("active", "==", true)
    .limit(1)
    .get();

  if (assignSnap.empty)
    return res.status(403).json({ message: t("auth.unauthorized") });

  const schedSnap = await db
    .collection(COLLECTIONS.SCHEDULES)
    .where("patientId", "==", patientId)
    .where("active", "==", true)
    .get();

  let schedules = schedSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  
  // Filter doses by date if provided or default to a 7-day window
  if (date) {
    schedules = schedules.map((s) => ({
      ...s,
      doses: (s.doses || []).filter((dose) =>
        dose.scheduledAt && dose.scheduledAt.startsWith(date)
      ),
    }));
  } else {
    // Default to Today +/- 3 days if no date requested to prevent bloat (use NPT)
    const now = new Date();
    const nptOffset = 5 * 60 + 45;
    const today = new Date(now.getTime() + nptOffset * 60000);
    const threeDaysAgo = new Date(today.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const threeDaysAhead = new Date(today.getTime() + 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    schedules = schedules.map((s) => ({
      ...s,
      doses: (s.doses || []).filter((dose) => {
        if (!dose.scheduledAt) return false;
        const datePart = dose.scheduledAt.split('T')[0];
        return datePart >= threeDaysAgo && datePart <= threeDaysAhead;
      })
    }));
  }

  res.json({ schedules, message: t("schedule.fetched") });
});

// GET /nurse/pending  → Today's pending doses across all assigned patients
const getTodayPending = asyncHandler(async (req, res) => {
  // Use NPT (UTC+5:45) to match local date context
  const now = new Date();
  const nptOffset = 5 * 60 + 45; // minutes
  const nptNow = new Date(now.getTime() + nptOffset * 60000);
  const today = nptNow.toISOString().split("T")[0]; // YYYY-MM-DD in NPT

  const assignSnap = await db
    .collection(COLLECTIONS.ASSIGNMENTS)
    .where("nurseId", "==", req.user.uid)
    .where("active", "==", true)
    .get();

  const patientIds = [...new Set(assignSnap.docs.map((d) => d.data().patientId))];
  const pending = [];

  for (const patientId of patientIds) {
    const schedSnap = await db
      .collection(COLLECTIONS.SCHEDULES)
      .where("patientId", "==", patientId)
      .where("active", "==", true)
      .get();

    for (const schedDoc of schedSnap.docs) {
      const sched = schedDoc.data();
      const todayDoses = (sched.doses || []).filter(
        (d) => d.scheduledAt?.startsWith(today)
      );
      if (todayDoses.length > 0) {
        pending.push({
          scheduleId: schedDoc.id,
          patientId: sched.patientId,
          patientName: sched.patientName,
          doses: todayDoses,
        });
      }
    }
  }

  res.json({ pending });
});

// POST /nurse/doses/log  → Log a dose event
const logDose = asyncHandler(async (req, res) => {
  const t = req.t;
  const { scheduleId, doseId, patientId, status, note, temperature, heartRate, bloodPressure } = req.body;

  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ message: t("dose.invalid_status") });
  }

  // Verify nurse is assigned to this patient
  const assignSnap = await db
    .collection(COLLECTIONS.ASSIGNMENTS)
    .where("nurseId", "==", req.user.uid)
    .where("patientId", "==", patientId)
    .where("active", "==", true)
    .limit(1)
    .get();

  if (assignSnap.empty)
    return res.status(403).json({ message: t("auth.unauthorized") });

  // Get schedule and find the specific dose
  const schedRef = db.collection(COLLECTIONS.SCHEDULES).doc(scheduleId);
  const schedSnap = await schedRef.get();
  if (!schedSnap.exists) return res.status(404).json({ message: t("schedule.not_found") });

  const sched = schedSnap.data();
  const doseIndex = sched.doses.findIndex((d) => d.doseId === doseId);

  if (doseIndex === -1) return res.status(404).json({ message: t("dose.not_found") });
  if (sched.doses[doseIndex].status !== "pending") {
    return res.status(409).json({ message: t("dose.already_logged") });
  }

  const dose = sched.doses[doseIndex];

  // Update dose status in schedule
  const updatedDoses = [...sched.doses];
  updatedDoses[doseIndex] = { ...dose, status, loggedAt: new Date().toISOString(), loggedBy: req.user.uid };
  await schedRef.update({ doses: updatedDoses });

  // Create a dose log entry
  const logRef = await db.collection(COLLECTIONS.DOSE_LOGS).add({
    patientId,
    nurseId: req.user.uid,
    scheduleId,
    doseId,
    medicineName: dose.medicineName,
    dosage: dose.dosage,
    scheduledAt: dose.scheduledAt,
    loggedAt: new Date().toISOString(),
    status,
    note: note || null,
    temperature: temperature || null,
    heartRate: heartRate || null,
    bloodPressure: bloodPressure || null,
  });

  // If there's a clinical note, save it separately too
  if (note) {
    await db.collection(COLLECTIONS.CLINICAL_NOTES).add({
      patientId,
      nurseId: req.user.uid,
      nurseId_ref: req.user.uid,
      doseLogId: logRef.id,
      note,
      createdAt: new Date().toISOString(),
    });
  }

  // Notify patient if dose was taken or delayed
  if (status === "taken" || status === "delayed") {
    const patientSnap = await db.collection(COLLECTIONS.PATIENTS).doc(patientId).get();
    if (patientSnap.exists) {
      const patient = patientSnap.data();
      await notifyDoseConfirmed({
        patientDoc: { id: patientId, ...patient },
        medicineName: dose.medicineName,
        t,
      });

      // Also notify assigned doctor(s)
      const { notifyDoctorDoseLogged } = require("../../services/notificationService");
      const docAssignSnap = await db.collection("doctor_assignments")
        .where("patientId", "==", patientId)
        .get();
      for (const assignDoc of docAssignSnap.docs) {
        const doctorId = assignDoc.data().doctorId;
        const doctorSnap = await db.collection(COLLECTIONS.DOCTORS).doc(doctorId).get();
        if (doctorSnap.exists) {
          await notifyDoctorDoseLogged({
            doctorId,
            fcmToken: doctorSnap.data().fcmToken,
            patientName: patient.fullName,
            medicineName: dose.medicineName,
            status,
          });
        }
      }
    }
  }

  res.status(201).json({ message: t("dose.logged"), logId: logRef.id });
});

// POST /nurse/patients/:patientId/notes  → Add a clinical note
const addClinicalNote = asyncHandler(async (req, res) => {
  const t = req.t;
  const { patientId } = req.params;
  const { note } = req.body;

  // Verify assignment
  const assignSnap = await db
    .collection(COLLECTIONS.ASSIGNMENTS)
    .where("nurseId", "==", req.user.uid)
    .where("patientId", "==", patientId)
    .where("active", "==", true)
    .limit(1)
    .get();

  if (assignSnap.empty)
    return res.status(403).json({ message: t("auth.unauthorized") });

  await db.collection(COLLECTIONS.CLINICAL_NOTES).add({
    patientId,
    nurseId: req.user.uid,
    note,
    doseLogId: null,   // standalone note, not tied to a dose
    createdAt: new Date().toISOString(),
  });

  res.status(201).json({ message: t("note.added") });
});

// GET /nurse/patients/:patientId/notes  → View clinical notes for a patient
const getClinicalNotes = asyncHandler(async (req, res) => {
  const t = req.t;
  const { patientId } = req.params;

  const assignSnap = await db
    .collection(COLLECTIONS.ASSIGNMENTS)
    .where("nurseId", "==", req.user.uid)
    .where("patientId", "==", patientId)
    .where("active", "==", true)
    .limit(1)
    .get();

  if (assignSnap.empty)
    return res.status(403).json({ message: t("auth.unauthorized") });

  const notesSnap = await db
    .collection(COLLECTIONS.CLINICAL_NOTES)
    .where("patientId", "==", patientId)
    .orderBy("createdAt", "desc")
    .get();

  const notes = notesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  res.json({ notes, message: t("note.fetched") });
});

// GET /nurse/notifications  → View nurse's notification history
const getNotifications = asyncHandler(async (req, res) => {
  const snap = await db
    .collection(COLLECTIONS.NOTIFICATIONS)
    .where("targetUserId", "==", req.user.uid)
    .orderBy("createdAt", "desc")
    .limit(50)
    .get();

  const notifications = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  res.json({ notifications });
});

// PATCH /nurse/notifications/read  → Mark all as read
const markNotificationsRead = asyncHandler(async (req, res) => {
  const snap = await db
    .collection(COLLECTIONS.NOTIFICATIONS)
    .where("targetUserId", "==", req.user.uid)
    .where("read", "==", false)
    .get();

  if (snap.empty) return res.json({ message: "No unread notifications" });

  const batch = db.batch();
  snap.docs.forEach((doc) => batch.update(doc.ref, { read: true }));
  await batch.commit();

  res.json({ message: "Notifications marked as read" });
});

const { askHealthChatbot } = require("../../services/chatbotService");
const { addMessageToConversation, getConversationHistory } = require("../../services/conversationService");

// POST /nurse/chatbot  → Multi-turn clinical AI assistant
const chatWithBot = asyncHandler(async (req, res) => {
  const { message, useServerHistory, conversationId } = req.body;
  if (!message) return res.status(400).json({ message: "Message is required" });

  try {
    // Fetch conversation history from server if requested
    let conversationHistory = [];
    if (useServerHistory && conversationId) {
      const histResult = await getConversationHistory(req.user.uid, conversationId);
      if (histResult.found) {
        conversationHistory = histResult.history;
      }
    }

    const { reply, updatedHistory } = await askHealthChatbot(message, conversationHistory || [], "nurse");

    // Save to persistent storage
    const saveResult = await addMessageToConversation(req.user.uid, "nurse", message, reply, conversationId);

    res.json({ reply, updatedHistory, savedServer: true, conversationId: saveResult.conversationId });
  } catch (err) {
    console.error("[nurse chatbot]", err.message);
    res.status(500).json({ message: "Chatbot error" });
  }
});

// GET /nurse/chatbot/history  → Retrieve conversation history from server
const getChatbotHistory = asyncHandler(async (req, res) => {
  const { conversationId } = req.query;
  const histResult = await getConversationHistory(req.user.uid, conversationId);
  
  res.json({
    history: histResult.history,
    found: histResult.found,
    createdAt: histResult.createdAt,
    conversationId: conversationId,
  });
});

// GET /nurse/chatbot/conversations  → Retrieve all conversation threads
const getChatbotConversations = asyncHandler(async (req, res) => {
  const { getUserAllConversations } = require("../../services/conversationService");
  const result = await getUserAllConversations(req.user.uid);
  res.json(result);
});

module.exports = {
  getProfile,
  updateProfile,
  getMyPatients,
  getPatientInfo,
  getPatientSchedule,
  getTodayPending,
  logDose,
  addClinicalNote,
  getClinicalNotes,
  getNotifications,
  markNotificationsRead,
  chatWithBot,
  getChatbotHistory,
  getChatbotConversations,
};

