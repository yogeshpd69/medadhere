const { db, COLLECTIONS } = require("../../config/firebase");
const { asyncHandler } = require("../../middleware/errorHandler");
const { v4: uuidv4 } = require("uuid");
const { generateDoseSchedules } = require("../../utils/doseScheduleGenerator");
const { askHealthChatbot } = require("../../services/chatbotService");
const { addMessageToConversation, getConversationHistory } = require("../../services/conversationService");

// ─── CARDEX / SCHEDULE MANAGEMENT ─────────────────────────────────────

// POST /doctor/schedules  → Create a new Cardex (Medication Schedule) for a patient
const createCardex = asyncHandler(async (req, res) => {
  const t = req.t;
  const { patientId, diagnosis, diet, specialAdvice, doses, medicines } = req.body;
  
  // Normalize medication list (support both 'doses' and 'medicines' array names)
  const medList = doses || medicines;
  if (!medList || !Array.isArray(medList)) {
    return res.status(400).json({ message: "Medication list (doses or medicines) is required" });
  }

  // Robust patient lookup: Try by document ID first, then by patientId field
  let patientDoc = await db.collection(COLLECTIONS.PATIENTS).doc(patientId).get();
  
  if (!patientDoc.exists) {
    const patientQuery = await db.collection(COLLECTIONS.PATIENTS)
      .where("patientId", "==", patientId)
      .limit(1)
      .get();
      
    if (!patientQuery.empty) {
      patientDoc = patientQuery.docs[0];
    }
  }

  if (!patientDoc.exists) {
    return res.status(404).json({ message: t("patient.not_found") || "Patient not found" });
  }

  const patient = patientDoc.data();
  const actualPatientId = patientDoc.id;

  // Deactivate existing active schedules for this patient
  const oldSchedulesQuery = await db.collection(COLLECTIONS.SCHEDULES)
    .where("patientId", "==", actualPatientId)
    .where("active", "==", true)
    .get();
    
  if (!oldSchedulesQuery.empty) {
    const batch = db.batch();
    oldSchedulesQuery.docs.forEach((doc) => {
      batch.update(doc.ref, { active: false, deactivatedAt: new Date().toISOString() });
    });
    await batch.commit();
  }

  const scheduleData = {
    patientId: actualPatientId,
    humanReadableId: patient.patientId || "",
    patientName: patient.fullName,
    diagnosis: diagnosis || "",
    diet: diet || "",
    specialAdvice: specialAdvice || "",
    doses: medList.flatMap((d) => {
      const medName = d.medicineName || d.name || "Unknown Medicine";
      const freq = d.frequency || d.instructions || "OD";
      
      // Use durationDays from the dose item for schedule generation
      const generatedSchedules = generateDoseSchedules(
        d.dateStarted || new Date().toISOString().split('T')[0],
        d.dateEnded, // dateEnded can still be used if provided, otherwise durationDays will take precedence in generator
        freq,
        d.durationDays // Pass durationDays from the request
      );
      
      return generatedSchedules.map((sched) => ({
        medicineName: medName,
        dosage: d.dosage || "",
        route: d.route || "PO",
        instructions: freq,
        shift: sched.shift || "morning", // Use shift from generator
        doseId: uuidv4(),
        status: "pending",
        scheduledAt: sched.scheduledAt,
        isAsNeeded: sched.isAsNeeded || false,
        reminderSent: false,
        overdueAlertSent: false,
      }));
    }),
    active: true,
    createdBy: req.user.uid,
    createdAt: new Date().toISOString(),
  };

  // Add to schedules collection
  const docRef = await db.collection(COLLECTIONS.SCHEDULES).add(scheduleData);

  res.status(201).json({ 
    message: "Cardex schedule created successfully", 
    scheduleId: docRef.id,
    patientId: actualPatientId 
  });
});

// GET /doctor/schedules/:patientId  → Get active Cardex schedules for a patient
const getPatientCardex = asyncHandler(async (req, res) => {
  const t = req.t;
  let { patientId } = req.params;

  // Robust lookup: if patientId is not a valid doc ID, find by human-readable ID
  let patientDoc = await db.collection(COLLECTIONS.PATIENTS).doc(patientId).get();
  
  if (!patientDoc.exists) {
    const patientQuery = await db.collection(COLLECTIONS.PATIENTS)
      .where("patientId", "==", patientId)
      .limit(1)
      .get();
      
    if (!patientQuery.empty) {
      patientId = patientQuery.docs[0].id;
    }
  }

  let schedules = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  
  // Optimization: Default to a 7-day window (Today +/- 3 days) to prevent bloat
  // unless the UI specifically asks for a date or we want the full history
  const today = new Date();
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

  res.json({ schedules });
});

// GET /doctor/patients  → Get assigned patients for this doctor
const getPatientsForDoctor = asyncHandler(async (req, res) => {
  const doctorUid = req.user.uid;

  // 1. Get assignments for this doctor
  const assignSnap = await db.collection("doctor_assignments")
    .where("doctorId", "==", doctorUid)
    .get();

  if (assignSnap.empty) return res.json({ patients: [] });

  const patientIds = [...new Set(assignSnap.docs.map(d => d.data().patientId))];

  // 2. Fetch patient details
  const patientDocs = await Promise.all(
    patientIds.map(id => db.collection(COLLECTIONS.PATIENTS).doc(id).get())
  );

  const patients = patientDocs
    .filter(doc => doc.exists && doc.data().active)
    .map(doc => ({ uid: doc.id, ...doc.data() }));

  res.json({ patients });
});
// GET /doctor/profile → Get own profile info
const getProfile = asyncHandler(async (req, res) => {
  const snap = await db.collection(COLLECTIONS.DOCTORS).doc(req.user.uid).get();
  if (!snap.exists) return res.status(404).json({ message: "Doctor not found" });
  
  const { passwordHash, ...safeData } = snap.data();
  res.json({ doctor: { uid: snap.id, ...safeData } });
});

// POST /doctor/chatbot  → Multi-turn clinical AI assistant
const chatWithBot = asyncHandler(async (req, res) => {
  const { message, useServerHistory } = req.body;
  if (!message) return res.status(400).json({ message: "Message is required" });

  try {
    // Fetch conversation history from server if requested
    let conversationHistory = [];
    if (useServerHistory) {
      const histResult = await getConversationHistory(req.user.uid);
      if (histResult.found) {
        conversationHistory = histResult.history;
      }
    }

    const { reply, updatedHistory } = await askHealthChatbot(message, conversationHistory || []);
    
    // Save to persistent storage
    await addMessageToConversation(req.user.uid, "doctor", message, reply);
    
    res.json({ reply, updatedHistory, savedServer: true });
  } catch (err) {
    console.error("[doctor chatbot]", err.message);
    res.status(500).json({ message: "Chatbot error" });
  }
});

// GET /doctor/chatbot/history  → Retrieve conversation history from server
const getChatbotHistory = asyncHandler(async (req, res) => {
  const { date } = req.query; // optional: YYYY-MM-DD
  const histResult = await getConversationHistory(req.user.uid, date);
  
  res.json({
    history: histResult.history,
    found: histResult.found,
    createdAt: histResult.createdAt,
    date: date || new Date().toISOString().split('T')[0],
  });
});

// GET /doctor/notifications  → View doctor's notification history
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

module.exports = {
  createCardex,
  getPatientCardex,
  getPatientsForDoctor,
  getProfile,
  getNotifications,
  chatWithBot,
  getChatbotHistory,
};
