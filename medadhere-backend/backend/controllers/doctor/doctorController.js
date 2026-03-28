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

  // New cardex entries will simply append schedules, keeping previous ones active.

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
        durationDays: parseInt(d.durationDays) || 7,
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
  let humanReadableId = "";
  
  if (!patientDoc.exists) {
    const patientQuery = await db.collection(COLLECTIONS.PATIENTS)
      .where("patientId", "==", patientId)
      .limit(1)
      .get();
      
    if (!patientQuery.empty) {
      humanReadableId = patientId; // The passed ID was the human-readable one
      patientId = patientQuery.docs[0].id;
      patientDoc = patientQuery.docs[0];
    }
  } else {
    humanReadableId = patientDoc.data().patientId || patientId;
  }

  // Fetch active schedules for this patient
  const snap = await db.collection(COLLECTIONS.SCHEDULES)
    .where("patientId", "==", patientId)
    .where("active", "==", true)
    .get();

  let schedules = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  
  // Replaced previous ±3 day filtering with full active schedule response

  // Include diagnosis/diet/specialAdvice from the latest schedule for cardex display
  const latestSchedule = schedules[0] || {};
  res.json({
    schedules,
    humanReadableId,
    diagnosis: latestSchedule.diagnosis || "",
    diet: latestSchedule.diet || "",
    specialAdvice: latestSchedule.specialAdvice || "",
  });
});


// DELETE /doctor/schedules/:scheduleId/doses/:doseId  → Remove a specific medication
const deleteMedication = asyncHandler(async (req, res) => {
  const { scheduleId, doseId } = req.params;

  const schedRef = db.collection(COLLECTIONS.SCHEDULES).doc(scheduleId);
  const schedSnap = await schedRef.get();
  
  if (!schedSnap.exists) {
    return res.status(404).json({ message: "Schedule not found" });
  }
  
  const schedData = schedSnap.data();
  // Filter out the requested dose
  const newDoses = (schedData.doses || []).filter(d => d.doseId !== doseId);
  
  if (newDoses.length === (schedData.doses || []).length) {
    return res.status(404).json({ message: "Dose not found in schedule" });
  }

  await schedRef.update({ doses: newDoses });

  res.json({ message: "Medication removed successfully", doseId });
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

    const { reply, updatedHistory } = await askHealthChatbot(message, conversationHistory || [], "doctor");
    
    // Save to persistent storage
    const saveResult = await addMessageToConversation(req.user.uid, "doctor", message, reply, conversationId);
    
    res.json({ reply, updatedHistory, savedServer: true, conversationId: saveResult.conversationId });
  } catch (err) {
    console.error("[doctor chatbot]", err.message);
    res.status(500).json({ message: "Chatbot error" });
  }
});

// GET /doctor/chatbot/history  → Retrieve conversation history from server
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

// GET /doctor/chatbot/conversations  → Retrieve all conversation threads
const getChatbotConversations = asyncHandler(async (req, res) => {
  const { getUserAllConversations } = require("../../services/conversationService");
  const result = await getUserAllConversations(req.user.uid);
  res.json(result);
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

// PATCH /doctor/notifications/read  → Mark all as read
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

module.exports = {
  createCardex,
  getPatientCardex,
  getPatientsForDoctor,
  getProfile,
  getNotifications,
  markNotificationsRead,
  chatWithBot,
  getChatbotHistory,
  getChatbotConversations,
  deleteMedication,
};
