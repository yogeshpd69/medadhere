const { db, COLLECTIONS } = require("../../config/firebase");
const { asyncHandler } = require("../../middleware/errorHandler");
const { askHealthChatbot } = require("../../services/chatbotService");
const { addMessageToConversation, getConversationHistory } = require("../../services/conversationService");
const { generateAnalyticsDashboard } = require("../../utils/analyticsUtils");
const { getDoseLogsWithDateRange, getDoseLogsForDateRange } = require("../../utils/doseLogQuery");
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
    // Return schedule metadata along with doses
    medications.push({
      scheduleId: schedDoc.id,
      createdAt: sched.createdAt,
      diagnosis: sched.diagnosis,
      diet: sched.diet,
      specialAdvice: sched.specialAdvice,
      doses: sched.doses || [] // Return all doses so client can filter by date if needed, or filter here
    });
  }

  res.json({ medications });
});

// GET /patient/adherence  → Adherence history (date-filtered optional)
const getAdherenceHistory = asyncHandler(async (req, res) => {
  const { from, to, detailed, paginate, cursor } = req.query;
  // from/to: YYYY-MM-DD format
  // detailed=true: Include analytics
  // paginate=true: Use cursor-based pagination
  // cursor: Base64 encoded document snapshot (for pagination)

  try {
    let logs;

    // Use pagination if requested
    if (paginate === "true") {
      const result = await getDoseLogsWithDateRange(req.user.uid, {
        dateFrom: from,
        dateTo: to,
        limit: 50,
        cursor: cursor ? JSON.parse(Buffer.from(cursor, 'base64').toString()) : null,
      });

      const total = result.logs.length;
      const taken = result.logs.filter(l => l.status === "taken").length;
      const delayed = result.logs.filter(l => l.status === "delayed").length;
      const missed = result.logs.filter(l => l.status === "missed").length;
      const skipped = result.logs.filter(l => l.status === "skipped").length;

      const response = {
        adherenceRate: total > 0 ? ((taken / total) * 100).toFixed(1) + "%" : "N/A",
        total,
        taken,
        delayed,
        missed,
        skipped,
        logs: result.logs,
        hasMore: result.hasMore,
        nextCursor: result.nextCursor ? Buffer.from(JSON.stringify(result.nextCursor)).toString('base64') : null,
      };

      return res.json(response);
    }

    // Get all logs for date range (for analytics)
    logs = await getDoseLogsForDateRange(req.user.uid, from, to);

    const total = logs.length;
    const taken = logs.filter(l => l.status === "taken").length;
    const delayed = logs.filter(l => l.status === "delayed").length;
    const missed = logs.filter(l => l.status === "missed").length;
    const skipped = logs.filter(l => l.status === "skipped").length;

    const basicResponse = {
      adherenceRate: total > 0 ? ((taken / total) * 100).toFixed(1) + "%" : "N/A",
      total,
      taken,
      delayed,
      missed,
      skipped,
      logs: logs.slice(0, 50), // Return last 50 for mobile app
    };

    // If detailed analytics requested
    if (detailed === "true" && logs.length > 0) {
      const analytics = generateAnalyticsDashboard(logs);
      return res.json({
        ...basicResponse,
        analytics,
      });
    }

    res.json(basicResponse);
  } catch (error) {
    if (error.message.includes("composite index")) {
      return res.status(503).json({
        message: "Complex queries require composite index setup. See Firebase Console.",
        hint: "Set up composite index: patientId + loggedAt",
      });
    }
    throw error;
  }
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
  const { message, useServerHistory, conversationId } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({ message: "Message is required." });
  }

  try {
    // Fetch conversation history from server if requested
    let conversationHistory = [];
    if (useServerHistory && conversationId) {
      const histResult = await getConversationHistory(req.user.uid, conversationId);
      if (histResult.found) {
        conversationHistory = histResult.history;
      }
    }

    const { reply, updatedHistory } = await askHealthChatbot(
      message,
      conversationHistory,
      "patient"
    );

    // Save to persistent storage
    const saveResult = await addMessageToConversation(req.user.uid, "patient", message, reply, conversationId);

    res.json({
      reply,
      disclaimer: t("chatbot.disclaimer"),
      updatedHistory,  // Also return for backward compatibility if client wants to manage local history
      savedServer: true,
      conversationId: saveResult.conversationId,
    });
  } catch (err) {
    console.error("[patient chatbot]", err.message);
    res.status(503).json({ message: t("chatbot.error") });
  }
});

// GET /patient/chatbot/history  → Retrieve conversation history from server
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
    if (!staffSnap.exists) {
      // Finally check dedicated doctors collection
      staffSnap = await db.collection(COLLECTIONS.DOCTORS).doc(staffId).get();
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
  getChatbotHistory,
  triggerEmergency,
};
