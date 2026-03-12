const { db, COLLECTIONS } = require("../../config/firebase");
const { asyncHandler } = require("../../middleware/errorHandler");
const { askHealthChatbot } = require("../../services/chatbotService");
const { notifyEmergency } = require("../../services/notificationService");

// PATCH /patient/profile  → Update own profile (limited fields)
const updateProfile = asyncHandler(async (req, res) => {
  const t = req.t;
  const allowed = ["email", "phone", "fcmToken", "preferredLang"];
  const updates = {};
  allowed.forEach((k) => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
  updates.updatedAt = new Date().toISOString();

  await db.collection(COLLECTIONS.PATIENTS).doc(req.user.uid).update(updates);
  res.json({ message: t("patient.updated") });
});

// GET /patient/profile  → View own medical profile
const getProfile = asyncHandler(async (req, res) => {
  const t = req.t;
  const snap = await db.collection(COLLECTIONS.PATIENTS).doc(req.user.uid).get();
  if (!snap.exists) return res.status(404).json({ message: t("patient.not_found") });

  const { password, fcmToken, ...safeData } = snap.data();

  // Fetch assigned nurse info (all active assignments)
  const assignSnap = await db
    .collection(COLLECTIONS.ASSIGNMENTS)
    .where("patientId", "==", req.user.uid)
    .where("active", "==", true)
    .get();

  const nurseInfos = [];
  for (const assignDoc of assignSnap.docs) {
    const { nurseId, shift } = assignDoc.data();
    const nurseSnap = await db.collection(COLLECTIONS.NURSES).doc(nurseId).get();
    if (nurseSnap.exists) {
      const { password, fcmToken, ...nurseData } = nurseSnap.data();
      nurseInfos.push({ shift, nurseName: nurseData.fullName, department: nurseData.department });
    }
  }

  res.json({ profile: { ...safeData, assignedNurses: nurseInfos } });
});

// GET /patient/medications  → Current active medications
const getCurrentMedications = asyncHandler(async (req, res) => {
  const schedSnap = await db
    .collection(COLLECTIONS.SCHEDULES)
    .where("patientId", "==", req.user.uid)
    .where("active", "==", true)
    .get();

  const medications = [];
  for (const schedDoc of schedSnap.docs) {
    const sched = schedDoc.data();
    // Return only upcoming/pending doses
    const pending = (sched.doses || []).filter((d) => d.status === "pending");
    if (pending.length > 0) {
      medications.push({ scheduleId: schedDoc.id, doses: pending });
    }
  }

  res.json({ medications });
});

// GET /patient/adherence  → Adherence history (date-filtered optional)
const getAdherenceHistory = asyncHandler(async (req, res) => {
  const { from, to } = req.query; // optional: YYYY-MM-DD

  let query = db
    .collection(COLLECTIONS.DOSE_LOGS)
    .where("patientId", "==", req.user.uid)
    .orderBy("loggedAt", "desc");

  const logsSnap = await query.get();
  let logs = logsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

  // Filter by date range client-side (Firestore free tier avoids composite indexes)
  if (from) logs = logs.filter((l) => l.loggedAt >= from);
  if (to)   logs = logs.filter((l) => l.loggedAt <= to + "T23:59:59");

  const total   = logs.length;
  const taken   = logs.filter((l) => l.status === "taken").length;
  const delayed = logs.filter((l) => l.status === "delayed").length;
  const missed  = logs.filter((l) => l.status === "missed").length;
  const skipped = logs.filter((l) => l.status === "skipped").length;

  res.json({
    adherenceRate: total > 0 ? ((taken / total) * 100).toFixed(1) + "%" : "N/A",
    total, taken, delayed, missed, skipped,
    logs,
  });
});

// GET /patient/reports  → Lab reports and billing uploaded by supervisor
const getReports = asyncHandler(async (req, res) => {
  const t = req.t;
  const snap = await db
    .collection(COLLECTIONS.REPORTS)
    .where("patientId", "==", req.user.uid)
    .orderBy("uploadedAt", "desc")
    .get();

  const reports = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  res.json({ reports, message: t("report.fetched") });
});

// GET /patient/notifications  → Notification history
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

// PATCH /patient/notifications/:notifId/read  → Mark notification as read
const markNotificationRead = asyncHandler(async (req, res) => {
  const { notifId } = req.params;
  await db.collection(COLLECTIONS.NOTIFICATIONS).doc(notifId).update({ read: true });
  res.json({ message: "Notification marked as read." });
});

// POST /patient/chatbot  → Ask health assistant a question
const chatWithBot = asyncHandler(async (req, res) => {
  const t = req.t;
  const { message, conversationHistory } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({ message: "Message is required." });
  }

  try {
    const { reply, updatedHistory } = await askHealthChatbot(
      message,
      conversationHistory || []
    );

    res.json({
      reply,
      disclaimer: t("chatbot.disclaimer"),
      updatedHistory,  // Flutter app stores this and sends back next turn
    });
  } catch (err) {
    console.error("[chatbot]", err.message);
    res.status(503).json({ message: t("chatbot.error") });
  }
});

// POST /patient/emergency  → Trigger SOS alert
const triggerEmergency = asyncHandler(async (req, res) => {
  const t = req.t;
  const patientUid = req.user.uid;

  // 1. Get patient details
  const patientSnap = await db.collection(COLLECTIONS.PATIENTS).doc(patientUid).get();
  if (!patientSnap.exists) return res.status(404).json({ message: "Patient not found" });
  const patient = patientSnap.data();

  // 2. Find all active assignments for this patient to get Nurses
  const assignSnap = await db
    .collection(COLLECTIONS.ASSIGNMENTS)
    .where("patientId", "==", patientUid)
    .where("active", "==", true)
    .get();

  const nurseIds = assignSnap.docs.map(d => d.data().nurseId);

  // 3. Find doctors (typically doctors aren't in 'assignments' but linked via Cardex or global)
  // For now, let's notify all doctors or those who created active schedules for this patient
  const schedSnap = await db
    .collection(COLLECTIONS.SCHEDULES)
    .where("patientId", "==", patientUid)
    .where("active", "==", true)
    .get();
  
  const doctorIds = [...new Set(schedSnap.docs.map(d => d.data().createdBy))];

  // 4. Notify everyone
  const staffToNotify = [...new Set([...nurseIds, ...doctorIds])];
  
  for (const staffId of staffToNotify) {
    // Try nurse collection first
    let staffSnap = await db.collection(COLLECTIONS.NURSES).doc(staffId).get();
    if (!staffSnap.exists) {
      // Then supervisors (who act as doctors in many flows)
      staffSnap = await db.collection(COLLECTIONS.SUPERVISORS).doc(staffId).get();
    }

    if (staffSnap.exists) {
      const staffData = staffSnap.data();
      await notifyEmergency({
        staffDoc: { id: staffId, ...staffData },
        patientName: patient.fullName,
        patientLocation: patient.location || "Hospital Ward", // Fallback if no location
        t
      });
    }
  }

  // 5. Log the emergency
  await db.collection("emergencyAlerts").add({
    patientId: patientUid,
    patientName: patient.fullName,
    triggeredAt: new Date().toISOString(),
    status: "active",
  });

  res.json({ message: "Emergency alert sent to all medical staff." });
});

module.exports = {
  updateProfile,
  getProfile,
  getCurrentMedications,
  getAdherenceHistory,
  getReports,
  getNotifications,
  markNotificationRead,
  chatWithBot,
  triggerEmergency,
};

