#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
#  Cloud-Based Medication Adherence Monitoring System
#  Self-Contained Installer — v1.0.0
#  Usage:  bash install.sh
#  Creates the full medadhere-backend project from scratch.
# ═══════════════════════════════════════════════════════════════════
set -e
GREEN='\033[0;32m'; BLUE='\033[0;34m'; YELLOW='\033[1;33m'; NC='\033[0m'
P="medadhere-backend"
[ -d "$P" ] && echo -e "${YELLOW}⚠️  '$P' already exists. Remove it first.${NC}" && exit 1
echo -e "${BLUE}  Installing Cloud-Based Medication Adherence Monitoring System...${NC}"
mkdir -p $P/{config,middleware,controllers/{supervisor,nurse,patient},routes,services,utils,locales}

# ── package.json
cat > $P/package.json << 'FILEOF'
{
  "name": "medadhere-backend",
  "version": "1.0.0",
  "description": "Cloud-Based Medication Adherence Monitoring System - Backend API",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "seed:supervisor": "node utils/seedSupervisor.js"
  },
  "dependencies": {
    "@anthropic-ai/sdk": "^0.20.0",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "express-validator": "^7.1.0",
    "firebase-admin": "^12.1.0",
    "helmet": "^7.1.0",
    "i18next": "^23.11.5",
    "i18next-fs-backend": "^2.3.1",
    "morgan": "^1.10.0",
    "multer": "^1.4.5-lts.1",
    "node-cron": "^3.0.3",
    "uuid": "^9.0.1"
  },
  "devDependencies": {
    "nodemon": "^3.1.1"
  }
}

FILEOF

# ── .env.example
cat > $P/.env.example << 'FILEOF'
# ─── Server ───────────────────────────────────────────
PORT=5000
NODE_ENV=development

# ─── Firebase ─────────────────────────────────────────
# Path to your downloaded Firebase service account JSON
FIREBASE_SERVICE_ACCOUNT_PATH=./config/serviceAccountKey.json

# ─── Claude AI (Anthropic) ────────────────────────────
# Get from https://console.anthropic.com/
ANTHROPIC_API_KEY=your_anthropic_api_key_here

# ─── FCM (Firebase Cloud Messaging) ──────────────────
# Found in Firebase Console → Project Settings → Cloud Messaging
FCM_SERVER_KEY=your_fcm_server_key_here

# ─── JWT (used for custom session tokens if needed) ──
JWT_SECRET=replace_with_a_long_random_secret_string

# ─── App Config ───────────────────────────────────────
DEFAULT_LANGUAGE=en
DOSE_REMINDER_MINUTES_BEFORE=30
OVERDUE_ALERT_MINUTES_AFTER=15

FILEOF

# ── config/firebase.js
cat > $P/config/firebase.js << 'FILEOF'
const admin = require("firebase-admin");
const path = require("path");

// Load service account from path defined in .env
const serviceAccount = require(
  path.resolve(process.env.FIREBASE_SERVICE_ACCOUNT_PATH)
);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    storageBucket: `${serviceAccount.project_id}.appspot.com`,
  });
}

const db = admin.firestore();
const auth = admin.auth();
const messaging = admin.messaging();
const bucket = admin.storage().bucket();

// Firestore collection name constants
const COLLECTIONS = {
  SUPERVISORS: "supervisors",
  NURSES: "nurses",
  PATIENTS: "patients",
  ASSIGNMENTS: "assignments",      // nurse-patient shift assignments
  SCHEDULES: "schedules",          // medication schedules per patient
  DOSE_LOGS: "doseLogs",           // each intake event
  CLINICAL_NOTES: "clinicalNotes",
  REPORTS: "reports",              // uploaded lab reports / billing docs
  NOTIFICATIONS: "notifications",
  OVERDUE_ALERTS: "overdueAlerts",
};

module.exports = { admin, db, auth, messaging, bucket, COLLECTIONS };

FILEOF

# ── config/i18n.js
cat > $P/config/i18n.js << 'FILEOF'
const i18next = require("i18next");
const FsBackend = require("i18next-fs-backend");
const path = require("path");

i18next.use(FsBackend).init({
  lng: process.env.DEFAULT_LANGUAGE || "en",
  fallbackLng: "en",
  supportedLngs: ["en", "ne"],   // en = English, ne = Nepali
  backend: {
    loadPath: path.join(__dirname, "../locales/{{lng}}.json"),
  },
  interpolation: { escapeValue: false },
});

module.exports = i18next;

FILEOF

# ── locales/en.json
cat > $P/locales/en.json << 'FILEOF'
{
  "auth": {
    "invalid_credentials": "Invalid ID or password.",
    "unauthorized": "You are not authorized to perform this action.",
    "token_missing": "Authentication token is missing.",
    "token_invalid": "Authentication token is invalid or expired.",
    "account_inactive": "This account has been deactivated. Please contact your supervisor."
  },
  "supervisor": {
    "not_found": "Supervisor not found.",
    "created": "Supervisor account created successfully.",
    "updated": "Account updated successfully."
  },
  "nurse": {
    "not_found": "Nurse not found.",
    "created": "Nurse account created successfully.",
    "updated": "Nurse profile updated successfully.",
    "assigned": "Patient assigned to nurse successfully.",
    "reassigned": "Patient reassigned to new nurse successfully."
  },
  "patient": {
    "not_found": "Patient not found.",
    "created": "Patient account created successfully.",
    "updated": "Patient profile updated successfully.",
    "deactivated": "Patient account has been deactivated (discharged).",
    "already_inactive": "This patient account is already inactive."
  },
  "schedule": {
    "created": "Medication schedule created successfully.",
    "updated": "Medication schedule updated successfully.",
    "not_found": "Schedule not found.",
    "fetched": "Schedule fetched successfully."
  },
  "dose": {
    "logged": "Dose event logged successfully.",
    "already_logged": "This dose has already been logged.",
    "not_found": "Dose record not found.",
    "invalid_status": "Status must be one of: taken, delayed, missed, skipped."
  },
  "note": {
    "added": "Clinical note added successfully.",
    "fetched": "Clinical notes fetched successfully."
  },
  "report": {
    "uploaded": "Report uploaded successfully.",
    "fetched": "Reports fetched successfully.",
    "not_found": "Report not found."
  },
  "notification": {
    "sent": "Notification sent.",
    "reminder": "Medication reminder: {{patientName}} is due for {{medicineName}} in {{minutes}} minutes.",
    "overdue": "OVERDUE ALERT: {{patientName}}'s dose of {{medicineName}} has not been logged.",
    "new_assignment": "You have been assigned a new patient: {{patientName}}.",
    "reassignment": "Patient {{patientName}} has been reassigned to another nurse.",
    "nurse_change": "Your nurse has been changed to {{nurseName}}.",
    "dose_confirmed": "Your dose of {{medicineName}} has been logged by your nurse."
  },
  "chatbot": {
    "error": "The health assistant is currently unavailable. Please try again later.",
    "disclaimer": "This information is for general awareness only and is not a medical diagnosis."
  },
  "general": {
    "server_error": "An unexpected server error occurred.",
    "not_found": "The requested resource was not found.",
    "validation_error": "Validation failed. Please check the submitted data.",
    "success": "Operation completed successfully."
  }
}

FILEOF

# ── locales/ne.json
cat > $P/locales/ne.json << 'FILEOF'
{
  "auth": {
    "invalid_credentials": "ID वा पासवर्ड गलत छ।",
    "unauthorized": "तपाईंलाई यो कार्य गर्ने अनुमति छैन।",
    "token_missing": "प्रमाणीकरण टोकन छैन।",
    "token_invalid": "प्रमाणीकरण टोकन अमान्य वा म्याद सकिएको छ।",
    "account_inactive": "यो खाता निष्क्रिय गरिएको छ। कृपया आफ्नो पर्यवेक्षकलाई सम्पर्क गर्नुहोस्।"
  },
  "supervisor": {
    "not_found": "पर्यवेक्षक फेला परेन।",
    "created": "पर्यवेक्षक खाता सफलतापूर्वक सिर्जना गरियो।",
    "updated": "खाता सफलतापूर्वक अपडेट गरियो।"
  },
  "nurse": {
    "not_found": "नर्स फेला परेन।",
    "created": "नर्स खाता सफलतापूर्वक सिर्जना गरियो।",
    "updated": "नर्स प्रोफाइल सफलतापूर्वक अपडेट गरियो।",
    "assigned": "बिरामी सफलतापूर्वक नर्सलाई तोकियो।",
    "reassigned": "बिरामी नयाँ नर्सलाई सफलतापूर्वक पुनःतोकियो।"
  },
  "patient": {
    "not_found": "बिरामी फेला परेन।",
    "created": "बिरामी खाता सफलतापूर्वक सिर्जना गरियो।",
    "updated": "बिरामी प्रोफाइल सफलतापूर्वक अपडेट गरियो।",
    "deactivated": "बिरामी खाता निष्क्रिय गरियो (छुट्टी दिइयो)।",
    "already_inactive": "यो बिरामी खाता पहिले नै निष्क्रिय छ।"
  },
  "schedule": {
    "created": "औषधि तालिका सफलतापूर्वक बनाइयो।",
    "updated": "औषधि तालिका सफलतापूर्वक अपडेट गरियो।",
    "not_found": "तालिका फेला परेन।",
    "fetched": "तालिका सफलतापूर्वक ल्याइयो।"
  },
  "dose": {
    "logged": "खुराक इभेन्ट सफलतापूर्वक दर्ता गरियो।",
    "already_logged": "यो खुराक पहिले नै दर्ता गरिएको छ।",
    "not_found": "खुराक रेकर्ड फेला परेन।",
    "invalid_status": "स्थिति: taken, delayed, missed, वा skipped मध्ये एउटा हुनुपर्छ।"
  },
  "note": {
    "added": "क्लिनिकल नोट सफलतापूर्वक थपियो।",
    "fetched": "क्लिनिकल नोटहरू सफलतापूर्वक ल्याइयो।"
  },
  "report": {
    "uploaded": "रिपोर्ट सफलतापूर्वक अपलोड गरियो।",
    "fetched": "रिपोर्टहरू सफलतापूर्वक ल्याइयो।",
    "not_found": "रिपोर्ट फेला परेन।"
  },
  "notification": {
    "sent": "सूचना पठाइयो।",
    "reminder": "औषधि सम्झनी: {{patientName}} लाई {{minutes}} मिनेटमा {{medicineName}} दिनुपर्छ।",
    "overdue": "ढिलाइ अलर्ट: {{patientName}} को {{medicineName}} खुराक दर्ता भएको छैन।",
    "new_assignment": "तपाईंलाई नयाँ बिरामी तोकिएको छ: {{patientName}}।",
    "reassignment": "बिरामी {{patientName}} अर्को नर्सलाई पुनःतोकिएको छ।",
    "nurse_change": "तपाईंको नर्स परिवर्तन गरिएको छ: {{nurseName}}।",
    "dose_confirmed": "तपाईंको {{medicineName}} खुराक नर्सले दर्ता गर्नुभएको छ।"
  },
  "chatbot": {
    "error": "स्वास्थ्य सहायक हाल उपलब्ध छैन। कृपया पछि पुनः प्रयास गर्नुहोस्।",
    "disclaimer": "यो जानकारी सामान्य जागरूकताका लागि मात्र हो र यो चिकित्सा निदान होइन।"
  },
  "general": {
    "server_error": "अप्रत्याशित सर्भर त्रुटि भयो।",
    "not_found": "अनुरोध गरिएको स्रोत फेला परेन।",
    "validation_error": "प्रमाणीकरण असफल भयो। कृपया पेश गरिएको डेटा जाँच गर्नुहोस्।",
    "success": "कार्य सफलतापूर्वक सम्पन्न भयो।"
  }
}

FILEOF

# ── middleware/language.js
cat > $P/middleware/language.js << 'FILEOF'
const i18next = require("../config/i18n");

// ─────────────────────────────────────────────────────────────
// languageMiddleware
// Reads the "Accept-Language" header from the request.
// Supported values: "en" (English) or "ne" (Nepali / नेपाली)
// Falls back to "en" if not specified or unsupported.
// Attaches req.t (translate function) to every request.
// ─────────────────────────────────────────────────────────────
const languageMiddleware = (req, res, next) => {
  const supported = ["en", "ne"];
  const requested = (req.headers["accept-language"] || "en")
    .split(",")[0]
    .trim()
    .toLowerCase()
    .substring(0, 2);

  const lang = supported.includes(requested) ? requested : "en";

  // Attach a translate function scoped to this request's language
  req.lang = lang;
  req.t = (key, options = {}) => i18next.t(key, { lng: lang, ...options });

  next();
};

module.exports = languageMiddleware;

FILEOF

# ── middleware/errorHandler.js
cat > $P/middleware/errorHandler.js << 'FILEOF'
// ─────────────────────────────────────────────────────────────
// asyncHandler
// Wraps async route controllers to automatically catch errors
// and forward them to Express error handler.
// Usage: router.get("/path", asyncHandler(myController))
// ─────────────────────────────────────────────────────────────
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// ─────────────────────────────────────────────────────────────
// errorHandler
// Global Express error handler. Mount LAST in server.js.
// ─────────────────────────────────────────────────────────────
const errorHandler = (err, req, res, next) => {
  const t = req.t || ((key) => key);
  console.error("[ERROR]", err.stack || err.message);

  // Firebase Auth / Firestore known error codes
  if (err.code === "auth/id-token-expired") {
    return res.status(401).json({ message: t("auth.token_invalid") });
  }
  if (err.code === "auth/user-not-found") {
    return res.status(404).json({ message: t("general.not_found") });
  }

  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    message: err.message || t("general.server_error"),
  });
};

module.exports = { asyncHandler, errorHandler };

FILEOF

# ── middleware/auth.js
cat > $P/middleware/auth.js << 'FILEOF'
const { auth, db, COLLECTIONS } = require("../config/firebase");

// ─────────────────────────────────────────────────────────────
// verifyToken
// Verifies Firebase ID token from Authorization header.
// Attaches decoded user + Firestore profile to req.user
// ─────────────────────────────────────────────────────────────
const verifyToken = async (req, res, next) => {
  const t = req.t; // i18n translate function (attached by languageMiddleware)
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: t("auth.token_missing") });
    }

    const idToken = authHeader.split("Bearer ")[1];
    const decoded = await auth.verifyIdToken(idToken);

    // Fetch the user's role profile from Firestore
    const role = decoded.role; // custom claim set at account creation
    let userDoc = null;

    if (role === "supervisor") {
      userDoc = await db.collection(COLLECTIONS.SUPERVISORS).doc(decoded.uid).get();
    } else if (role === "nurse") {
      userDoc = await db.collection(COLLECTIONS.NURSES).doc(decoded.uid).get();
    } else if (role === "patient") {
      userDoc = await db.collection(COLLECTIONS.PATIENTS).doc(decoded.uid).get();
    }

    if (!userDoc || !userDoc.exists) {
      return res.status(401).json({ message: t("auth.unauthorized") });
    }

    const userData = userDoc.data();

    // Block deactivated accounts
    if (userData.active === false) {
      return res.status(403).json({ message: t("auth.account_inactive") });
    }

    req.user = {
      uid: decoded.uid,
      role,
      ...userData,
    };

    next();
  } catch (err) {
    console.error("[verifyToken]", err.message);
    return res.status(401).json({ message: t("auth.token_invalid") });
  }
};

// ─────────────────────────────────────────────────────────────
// requireRole(...roles)
// Usage: requireRole("supervisor")
//        requireRole("supervisor", "nurse")
// ─────────────────────────────────────────────────────────────
const requireRole = (...roles) => {
  return (req, res, next) => {
    const t = req.t;
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: t("auth.unauthorized") });
    }
    next();
  };
};

module.exports = { verifyToken, requireRole };

FILEOF

# ── services/notificationService.js
cat > $P/services/notificationService.js << 'FILEOF'
const { messaging, db, COLLECTIONS } = require("../config/firebase");

// ─────────────────────────────────────────────────────────────
// sendPushNotification
// Sends a push notification to a single device token via FCM.
// Saves a record to Firestore notifications collection.
// ─────────────────────────────────────────────────────────────
const sendPushNotification = async ({ targetUserId, fcmToken, title, body, data = {} }) => {
  try {
    if (fcmToken) {
      const message = {
        token: fcmToken,
        notification: { title, body },
        data: { ...data, click_action: "FLUTTER_NOTIFICATION_CLICK" },
        android: { priority: "high" },
        apns: { payload: { aps: { sound: "default" } } },
      };
      await messaging.send(message);
    }

    // Always log to Firestore regardless of FCM token presence
    await db.collection(COLLECTIONS.NOTIFICATIONS).add({
      targetUserId,
      title,
      body,
      data,
      read: false,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[sendPushNotification] FCM Error:", err.message);
    // Don't throw — notification failure should not break main flow
  }
};

// ─────────────────────────────────────────────────────────────
// notifyNewAssignment
// Tells a nurse they have a new patient assigned.
// ─────────────────────────────────────────────────────────────
const notifyNewAssignment = async (nurseDoc, patientName, t) => {
  await sendPushNotification({
    targetUserId: nurseDoc.id,
    fcmToken: nurseDoc.fcmToken || null,
    title: "New Patient Assignment",
    body: t("notification.new_assignment", { patientName }),
    data: { type: "NEW_ASSIGNMENT", patientName },
  });
};

// ─────────────────────────────────────────────────────────────
// notifyReassignment
// Tells the old nurse their patient was moved away.
// Tells the patient their nurse has changed.
// ─────────────────────────────────────────────────────────────
const notifyReassignment = async ({ oldNurseDoc, newNurseName, patientDoc, patientName, t }) => {
  // Notify old nurse
  if (oldNurseDoc) {
    await sendPushNotification({
      targetUserId: oldNurseDoc.id,
      fcmToken: oldNurseDoc.fcmToken || null,
      title: "Patient Reassigned",
      body: t("notification.reassignment", { patientName }),
      data: { type: "REASSIGNMENT", patientName },
    });
  }
  // Notify patient
  if (patientDoc) {
    await sendPushNotification({
      targetUserId: patientDoc.id,
      fcmToken: patientDoc.fcmToken || null,
      title: "Nurse Updated",
      body: t("notification.nurse_change", { nurseName: newNurseName }),
      data: { type: "NURSE_CHANGE", nurseName: newNurseName },
    });
  }
};

// ─────────────────────────────────────────────────────────────
// notifyDoseReminder
// Sent to nurse X minutes before a scheduled dose.
// ─────────────────────────────────────────────────────────────
const notifyDoseReminder = async ({ nurseDoc, patientName, medicineName, minutes, t }) => {
  await sendPushNotification({
    targetUserId: nurseDoc.id,
    fcmToken: nurseDoc.fcmToken || null,
    title: "⏰ Medication Reminder",
    body: t("notification.reminder", { patientName, medicineName, minutes }),
    data: { type: "DOSE_REMINDER", patientName, medicineName },
  });
};

// ─────────────────────────────────────────────────────────────
// notifyOverdue
// Sent to nurse when a dose was not logged past the window.
// ─────────────────────────────────────────────────────────────
const notifyOverdue = async ({ nurseDoc, patientName, medicineName, t }) => {
  await sendPushNotification({
    targetUserId: nurseDoc.id,
    fcmToken: nurseDoc.fcmToken || null,
    title: "🚨 Overdue Dose Alert",
    body: t("notification.overdue", { patientName, medicineName }),
    data: { type: "OVERDUE_ALERT", patientName, medicineName },
  });
};

// ─────────────────────────────────────────────────────────────
// notifyDoseConfirmed
// Sent to patient after nurse logs their dose.
// ─────────────────────────────────────────────────────────────
const notifyDoseConfirmed = async ({ patientDoc, medicineName, t }) => {
  await sendPushNotification({
    targetUserId: patientDoc.id,
    fcmToken: patientDoc.fcmToken || null,
    title: "✅ Dose Confirmed",
    body: t("notification.dose_confirmed", { medicineName }),
    data: { type: "DOSE_CONFIRMED", medicineName },
  });
};

module.exports = {
  sendPushNotification,
  notifyNewAssignment,
  notifyReassignment,
  notifyDoseReminder,
  notifyOverdue,
  notifyDoseConfirmed,
};

FILEOF

# ── services/schedulerService.js
cat > $P/services/schedulerService.js << 'FILEOF'
const cron = require("node-cron");
const { db, COLLECTIONS } = require("../config/firebase");
const {
  notifyDoseReminder,
  notifyOverdue,
} = require("./notificationService");
const i18next = require("../config/i18n");

const REMINDER_MINUTES = parseInt(process.env.DOSE_REMINDER_MINUTES_BEFORE) || 30;
const OVERDUE_MINUTES  = parseInt(process.env.OVERDUE_ALERT_MINUTES_AFTER)  || 15;

// Helper: translate for a nurse's preferred language
const tFor = (lang) => (key, opts = {}) =>
  i18next.t(key, { lng: lang || "en", ...opts });

// ─────────────────────────────────────────────────────────────
// checkUpcomingDoses
// Runs every minute. Looks at all active schedules and sends
// reminder notifications REMINDER_MINUTES before dose time.
// ─────────────────────────────────────────────────────────────
const checkUpcomingDoses = async () => {
  try {
    const now = new Date();
    const windowStart = new Date(now.getTime() + REMINDER_MINUTES * 60 * 1000);

    // Fetch schedules where next dose time falls in the reminder window
    const schedulesSnap = await db
      .collection(COLLECTIONS.SCHEDULES)
      .where("active", "==", true)
      .get();

    for (const schedDoc of schedulesSnap.docs) {
      const sched = schedDoc.data();

      for (const dose of sched.doses || []) {
        if (dose.status !== "pending") continue;

        const doseTime = new Date(dose.scheduledAt);
        const diffMinutes = (doseTime - now) / 60000;

        // Send reminder when within the reminder window (with 1-min tolerance)
        if (diffMinutes > 0 && diffMinutes <= REMINDER_MINUTES && !dose.reminderSent) {
          // Fetch assigned nurse for this shift
          const assignSnap = await db
            .collection(COLLECTIONS.ASSIGNMENTS)
            .where("patientId", "==", sched.patientId)
            .where("shift", "==", dose.shift)
            .where("active", "==", true)
            .limit(1)
            .get();

          if (assignSnap.empty) continue;

          const assignment = assignSnap.docs[0].data();
          const nurseSnap = await db
            .collection(COLLECTIONS.NURSES)
            .doc(assignment.nurseId)
            .get();

          if (!nurseSnap.exists) continue;
          const nurse = nurseSnap.data();
          const t = tFor(nurse.preferredLang);

          await notifyDoseReminder({
            nurseDoc: { id: nurseSnap.id, ...nurse },
            patientName: sched.patientName,
            medicineName: dose.medicineName,
            minutes: Math.ceil(diffMinutes),
            t,
          });

          // Mark reminder as sent to avoid duplicate notifications
          await schedDoc.ref.update({
            doses: sched.doses.map((d) =>
              d.doseId === dose.doseId ? { ...d, reminderSent: true } : d
            ),
          });
        }
      }
    }
  } catch (err) {
    console.error("[checkUpcomingDoses]", err.message);
  }
};

// ─────────────────────────────────────────────────────────────
// checkOverdueDoses
// Runs every minute. Marks doses as missed and alerts nurse
// if a dose was not logged within OVERDUE_MINUTES after due time.
// ─────────────────────────────────────────────────────────────
const checkOverdueDoses = async () => {
  try {
    const now = new Date();

    const schedulesSnap = await db
      .collection(COLLECTIONS.SCHEDULES)
      .where("active", "==", true)
      .get();

    for (const schedDoc of schedulesSnap.docs) {
      const sched = schedDoc.data();

      for (const dose of sched.doses || []) {
        if (dose.status !== "pending") continue;

        const doseTime = new Date(dose.scheduledAt);
        const minutesPast = (now - doseTime) / 60000;

        if (minutesPast >= OVERDUE_MINUTES && !dose.overdueAlertSent) {
          // Auto-mark as missed
          await schedDoc.ref.update({
            doses: sched.doses.map((d) =>
              d.doseId === dose.doseId
                ? { ...d, status: "missed", overdueAlertSent: true }
                : d
            ),
          });

          // Log an overdue alert document
          await db.collection(COLLECTIONS.OVERDUE_ALERTS).add({
            patientId: sched.patientId,
            patientName: sched.patientName,
            medicineName: dose.medicineName,
            scheduledAt: dose.scheduledAt,
            alertedAt: now.toISOString(),
            resolved: false,
          });

          // Notify the assigned nurse
          const assignSnap = await db
            .collection(COLLECTIONS.ASSIGNMENTS)
            .where("patientId", "==", sched.patientId)
            .where("shift", "==", dose.shift)
            .where("active", "==", true)
            .limit(1)
            .get();

          if (assignSnap.empty) continue;

          const assignment = assignSnap.docs[0].data();
          const nurseSnap = await db
            .collection(COLLECTIONS.NURSES)
            .doc(assignment.nurseId)
            .get();

          if (!nurseSnap.exists) continue;
          const nurse = nurseSnap.data();
          const t = tFor(nurse.preferredLang);

          await notifyOverdue({
            nurseDoc: { id: nurseSnap.id, ...nurse },
            patientName: sched.patientName,
            medicineName: dose.medicineName,
            t,
          });
        }
      }
    }
  } catch (err) {
    console.error("[checkOverdueDoses]", err.message);
  }
};

// ─────────────────────────────────────────────────────────────
// startScheduler
// Call once from server.js on startup.
// ─────────────────────────────────────────────────────────────
const startScheduler = () => {
  // Run every minute
  cron.schedule("* * * * *", async () => {
    await checkUpcomingDoses();
    await checkOverdueDoses();
  });
  console.log("✅ Dose reminder scheduler started.");
};

module.exports = { startScheduler };

FILEOF

# ── services/chatbotService.js
cat > $P/services/chatbotService.js << 'FILEOF'
const Anthropic = require("@anthropic-ai/sdk");

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ─────────────────────────────────────────────────────────────
// SYSTEM PROMPT
// The chatbot only explains clinical/medicine terms at a
// general awareness level. It does NOT diagnose or prescribe.
// Responds in the language the user writes in (en or ne).
// ─────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `
You are a helpful health information assistant for a hospital medication adherence app used in Nepal.
Your role is to help patients and their guardians understand:
- Medical/clinical terms they see in their reports (e.g., "What is hemoglobin?")
- General information about medications (e.g., "What is Metformin used for?")
- General health concepts in simple language

STRICT RULES:
1. NEVER provide a diagnosis or say "you have X disease."
2. NEVER recommend a specific medication dose or tell the user to stop/start a medicine.
3. ALWAYS add a disclaimer that your answer is for general awareness only.
4. Keep answers SHORT, simple, and easy to understand.
5. If the user writes in Nepali, respond in Nepali. If in English, respond in English.
6. If a question is outside your scope (diagnosis, emergency, personal advice), 
   say: "Please consult your doctor or nurse for this question."
`;

// ─────────────────────────────────────────────────────────────
// askHealthChatbot
// Sends user message to Claude and returns the response text.
// conversationHistory: array of {role, content} for multi-turn
// ─────────────────────────────────────────────────────────────
const askHealthChatbot = async (userMessage, conversationHistory = []) => {
  // Build messages: prior turns + new user message
  const messages = [
    ...conversationHistory,
    { role: "user", content: userMessage },
  ];

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 600,
    system: SYSTEM_PROMPT,
    messages,
  });

  const replyText = response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n");

  return {
    reply: replyText,
    // Return updated history so Flutter app can send it back next turn
    updatedHistory: [
      ...messages,
      { role: "assistant", content: replyText },
    ],
  };
};

module.exports = { askHealthChatbot };

FILEOF

# ── controllers/supervisor/supervisorController.js
cat > $P/controllers/supervisor/supervisorController.js << 'FILEOF'
const { db, auth, COLLECTIONS } = require("../../config/firebase");
const { asyncHandler } = require("../../middleware/errorHandler");
const {
  notifyNewAssignment,
  notifyReassignment,
} = require("../../services/notificationService");

// ─── NURSE MANAGEMENT ─────────────────────────────────────────

// POST /supervisor/nurses  → Create a nurse account
const createNurse = asyncHandler(async (req, res) => {
  const t = req.t;
  const { fullName, nurseId, email, phone, department, password, preferredLang } = req.body;

  // Create Firebase Auth user
  const userRecord = await auth.createUser({
    email: email || `${nurseId}@medadhere.internal`,
    password,
    displayName: fullName,
  });

  // Set custom claim: role = nurse
  await auth.setCustomUserClaims(userRecord.uid, { role: "nurse" });

  // Save nurse profile to Firestore
  await db.collection(COLLECTIONS.NURSES).doc(userRecord.uid).set({
    uid: userRecord.uid,
    nurseId,
    fullName,
    email: email || null,
    phone,
    department,
    role: "nurse",
    preferredLang: preferredLang || "en",
    active: true,
    fcmToken: null,
    createdAt: new Date().toISOString(),
  });

  res.status(201).json({ message: t("nurse.created"), uid: userRecord.uid });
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

  const userRecord = await auth.createUser({
    email: email || `${patientId}@medadhere.internal`,
    password,
    displayName: fullName,
  });

  await auth.setCustomUserClaims(userRecord.uid, { role: "patient" });

  await db.collection(COLLECTIONS.PATIENTS).doc(userRecord.uid).set({
    uid: userRecord.uid,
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
    role: "patient",
    preferredLang: preferredLang || "en",
    active: true,
    fcmToken: null,
    createdAt: new Date().toISOString(),
  });

  res.status(201).json({ message: t("patient.created"), uid: userRecord.uid });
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

  const overview = assignSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  res.json({ assignments: overview });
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
  createNurse, updateNurse,
  createPatient, updatePatient, deactivatePatient,
  assignNurseToPatient, reassignNurse,
  createSchedule, updateSchedule,
  getOverview, getAllSchedules, getAdherenceReport,
};

FILEOF

# ── controllers/nurse/nurseController.js
cat > $P/controllers/nurse/nurseController.js << 'FILEOF'
const { db, COLLECTIONS } = require("../../config/firebase");
const { asyncHandler } = require("../../middleware/errorHandler");
const { notifyDoseConfirmed } = require("../../services/notificationService");
const { v4: uuidv4 } = require("uuid");

const VALID_STATUSES = ["taken", "delayed", "missed", "skipped"];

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

  // Filter doses by date if provided
  if (date) {
    schedules = schedules.map((s) => ({
      ...s,
      doses: (s.doses || []).filter((dose) =>
        dose.scheduledAt && dose.scheduledAt.startsWith(date)
      ),
    }));
  }

  res.json({ schedules, message: t("schedule.fetched") });
});

// GET /nurse/pending  → Today's pending doses across all assigned patients
const getTodayPending = asyncHandler(async (req, res) => {
  const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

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
        (d) => d.status === "pending" && d.scheduledAt?.startsWith(today)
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
  const { scheduleId, doseId, patientId, status, note } = req.body;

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

module.exports = {
  updateProfile,
  getMyPatients,
  getPatientInfo,
  getPatientSchedule,
  getTodayPending,
  logDose,
  addClinicalNote,
  getClinicalNotes,
  getNotifications,
};

FILEOF

# ── controllers/patient/patientController.js
cat > $P/controllers/patient/patientController.js << 'FILEOF'
const { db, COLLECTIONS } = require("../../config/firebase");
const { asyncHandler } = require("../../middleware/errorHandler");
const { askHealthChatbot } = require("../../services/chatbotService");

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

module.exports = {
  updateProfile,
  getProfile,
  getCurrentMedications,
  getAdherenceHistory,
  getReports,
  getNotifications,
  markNotificationRead,
  chatWithBot,
};

FILEOF

# ── routes/auth.js
cat > $P/routes/auth.js << 'FILEOF'
const express = require("express");
const router = express.Router();
const { db, auth, COLLECTIONS } = require("../config/firebase");
const { asyncHandler } = require("../middleware/errorHandler");

/**
 * POST /auth/login
 * Body: { id, password, role }
 * role: "nurse" | "patient"
 *
 * Flow:
 * 1. Look up the user by their custom nurseId/patientId field
 * 2. Firebase Auth requires email — we stored a fallback email at creation
 * 3. Return a custom token that Flutter exchanges for an ID token
 *
 * Note: The supervisor logs in directly via the web portal using
 * Firebase Auth email/password — no custom endpoint needed.
 */
router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const t = req.t;
    const { id, password, role } = req.body;

    if (!id || !password || !["nurse", "patient"].includes(role)) {
      return res.status(400).json({ message: t("auth.invalid_credentials") });
    }

    // Find user by their hospital ID in Firestore
    const collection = role === "nurse" ? COLLECTIONS.NURSES : COLLECTIONS.PATIENTS;
    const idField    = role === "nurse" ? "nurseId" : "patientId";

    const snap = await db
      .collection(collection)
      .where(idField, "==", id)
      .limit(1)
      .get();

    if (snap.empty) {
      return res.status(401).json({ message: t("auth.invalid_credentials") });
    }

    const userDoc  = snap.docs[0];
    const userData = userDoc.data();

    if (!userData.active) {
      return res.status(403).json({ message: t("auth.account_inactive") });
    }

    // Derive the email we stored at creation
    const email = userData.email || `${id}@medadhere.internal`;

    // We verify identity by attempting Firebase sign-in via REST API.
    // The client (Flutter) should normally do this — but for server-verified
    // login we use the Firebase Auth REST endpoint.
    const FIREBASE_API_KEY = process.env.FIREBASE_WEB_API_KEY;

    if (!FIREBASE_API_KEY) {
      // Fallback: generate a custom token (client must verify password themselves)
      const customToken = await auth.createCustomToken(userDoc.id, { role });
      return res.json({
        customToken,
        uid: userDoc.id,
        role,
        preferredLang: userData.preferredLang || "en",
        message: "Use this customToken with Firebase signInWithCustomToken()",
      });
    }

    // With FIREBASE_WEB_API_KEY set, verify password via Firebase Auth REST
    const fetch = (...args) => import("node-fetch").then(({ default: f }) => f(...args));
    const signInRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      }
    );

    const signInData = await signInRes.json();

    if (!signInRes.ok || signInData.error) {
      return res.status(401).json({ message: t("auth.invalid_credentials") });
    }

    res.json({
      idToken:      signInData.idToken,
      refreshToken: signInData.refreshToken,
      expiresIn:    signInData.expiresIn,
      uid:          userDoc.id,
      role,
      preferredLang: userData.preferredLang || "en",
    });
  })
);

/**
 * POST /auth/refresh
 * Body: { refreshToken }
 * Exchanges a Firebase refresh token for a new ID token.
 */
router.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    const t = req.t;
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ message: t("auth.token_missing") });

    const FIREBASE_API_KEY = process.env.FIREBASE_WEB_API_KEY;
    if (!FIREBASE_API_KEY) {
      return res.status(501).json({ message: "Token refresh must be done client-side via Firebase SDK." });
    }

    const fetch = (...args) => import("node-fetch").then(({ default: f }) => f(...args));
    const refreshRes = await fetch(
      `https://securetoken.googleapis.com/v1/token?key=${FIREBASE_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grant_type: "refresh_token", refresh_token: refreshToken }),
      }
    );

    const data = await refreshRes.json();
    if (!refreshRes.ok || data.error) {
      return res.status(401).json({ message: t("auth.token_invalid") });
    }

    res.json({ idToken: data.id_token, refreshToken: data.refresh_token, expiresIn: data.expires_in });
  })
);

module.exports = router;

FILEOF

# ── routes/supervisor.js
cat > $P/routes/supervisor.js << 'FILEOF'
const express = require("express");
const router = express.Router();
const { verifyToken, requireRole } = require("../middleware/auth");
const ctrl = require("../controllers/supervisor/supervisorController");

// All supervisor routes require a valid token with role = "supervisor"
router.use(verifyToken, requireRole("supervisor"));

// ─── Nurse Management ─────────────────────────────────────────
router.post("/nurses",           ctrl.createNurse);
router.patch("/nurses/:uid",     ctrl.updateNurse);

// ─── Patient Management ───────────────────────────────────────
router.post("/patients",                       ctrl.createPatient);
router.patch("/patients/:uid",                 ctrl.updatePatient);
router.patch("/patients/:uid/deactivate",      ctrl.deactivatePatient);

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

FILEOF

# ── routes/nurse.js
cat > $P/routes/nurse.js << 'FILEOF'
const express = require("express");
const router = express.Router();
const { verifyToken, requireRole } = require("../middleware/auth");
const ctrl = require("../controllers/nurse/nurseController");

// All nurse routes require role = "nurse"
router.use(verifyToken, requireRole("nurse"));

// ─── Profile ──────────────────────────────────────────────────
router.patch("/profile", ctrl.updateProfile);

// ─── Patients ─────────────────────────────────────────────────
router.get("/patients",                          ctrl.getMyPatients);
router.get("/patients/:patientId",               ctrl.getPatientInfo);
router.get("/patients/:patientId/schedule",      ctrl.getPatientSchedule);
router.get("/patients/:patientId/notes",         ctrl.getClinicalNotes);
router.post("/patients/:patientId/notes",        ctrl.addClinicalNote);

// ─── Dose Logging ─────────────────────────────────────────────
router.get("/pending",    ctrl.getTodayPending);
router.post("/doses/log", ctrl.logDose);

// ─── Notifications ────────────────────────────────────────────
router.get("/notifications", ctrl.getNotifications);

module.exports = router;

FILEOF

# ── routes/patient.js
cat > $P/routes/patient.js << 'FILEOF'
const express = require("express");
const router = express.Router();
const { verifyToken, requireRole } = require("../middleware/auth");
const ctrl = require("../controllers/patient/patientController");

// All patient routes require role = "patient"
router.use(verifyToken, requireRole("patient"));

// ─── Profile ──────────────────────────────────────────────────
router.get("/profile",   ctrl.getProfile);
router.patch("/profile", ctrl.updateProfile);

// ─── Medications & Adherence ──────────────────────────────────
router.get("/medications", ctrl.getCurrentMedications);
router.get("/adherence",   ctrl.getAdherenceHistory);

// ─── Reports & Billing ────────────────────────────────────────
router.get("/reports", ctrl.getReports);

// ─── Notifications ────────────────────────────────────────────
router.get("/notifications",                    ctrl.getNotifications);
router.patch("/notifications/:notifId/read",    ctrl.markNotificationRead);

// ─── Health Chatbot (Claude AI) ───────────────────────────────
router.post("/chatbot", ctrl.chatWithBot);

module.exports = router;

FILEOF

# ── routes/reports.js
cat > $P/routes/reports.js << 'FILEOF'
const express = require("express");
const router = express.Router();
const multer = require("multer");
const { verifyToken, requireRole } = require("../middleware/auth");
const { db, bucket, COLLECTIONS } = require("../config/firebase");
const { asyncHandler } = require("../middleware/errorHandler");

// Multer: store upload in memory, max 10MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ["application/pdf", "image/jpeg", "image/png"];
    cb(null, allowed.includes(file.mimetype));
  },
});

/**
 * POST /reports/upload
 * Role: supervisor only
 * Uploads a lab report or billing doc to Firebase Storage
 * and saves metadata to Firestore.
 */
router.post(
  "/upload",
  verifyToken,
  requireRole("supervisor"),
  upload.single("file"),
  asyncHandler(async (req, res) => {
    const t = req.t;
    const { patientId, type, description } = req.body;
    // type: "lab_report" | "billing" | "prescription" | "other"

    if (!req.file) return res.status(400).json({ message: "No file uploaded." });

    const patientSnap = await db.collection(COLLECTIONS.PATIENTS).doc(patientId).get();
    if (!patientSnap.exists) return res.status(404).json({ message: t("patient.not_found") });

    const timestamp = Date.now();
    const fileName  = `reports/${patientId}/${timestamp}_${req.file.originalname}`;
    const fileRef   = bucket.file(fileName);

    await fileRef.save(req.file.buffer, {
      metadata: { contentType: req.file.mimetype },
    });

    // Make the file accessible via a signed URL (valid 7 days)
    const [signedUrl] = await fileRef.getSignedUrl({
      action: "read",
      expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    const reportRef = await db.collection(COLLECTIONS.REPORTS).add({
      patientId,
      type: type || "other",
      description: description || null,
      fileName,
      fileUrl: signedUrl,
      uploadedBy: req.user.uid,
      uploadedAt: new Date().toISOString(),
    });

    res.status(201).json({ message: t("report.uploaded"), reportId: reportRef.id, fileUrl: signedUrl });
  })
);

/**
 * GET /reports/:patientId
 * Role: supervisor only (patient fetches own reports via /patient/reports)
 */
router.get(
  "/:patientId",
  verifyToken,
  requireRole("supervisor"),
  asyncHandler(async (req, res) => {
    const t = req.t;
    const { patientId } = req.params;
    const snap = await db
      .collection(COLLECTIONS.REPORTS)
      .where("patientId", "==", patientId)
      .orderBy("uploadedAt", "desc")
      .get();

    const reports = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    res.json({ reports, message: t("report.fetched") });
  })
);

module.exports = router;

FILEOF

# ── utils/seedSupervisor.js
cat > $P/utils/seedSupervisor.js << 'FILEOF'
/**
 * utils/seedSupervisor.js
 * Run once to create the hospital supervisor account.
 * Usage: npm run seed:supervisor
 *
 * Set these env vars before running:
 *   SUPERVISOR_ID, SUPERVISOR_NAME, SUPERVISOR_EMAIL,
 *   SUPERVISOR_PASSWORD, HOSPITAL_NAME
 */
require("dotenv").config();
const { auth, db, COLLECTIONS } = require("../config/firebase");

const {
  SUPERVISOR_ID       = "SUP001",
  SUPERVISOR_NAME     = "Hospital Supervisor",
  SUPERVISOR_EMAIL,
  SUPERVISOR_PASSWORD = "Admin@1234",
  HOSPITAL_NAME       = "MedAdhere Hospital",
} = process.env;

if (!SUPERVISOR_EMAIL) {
  console.error("❌  SUPERVISOR_EMAIL is required. Add it to your .env file.");
  process.exit(1);
}

(async () => {
  try {
    console.log("Creating supervisor Firebase Auth account...");

    const userRecord = await auth.createUser({
      email:       SUPERVISOR_EMAIL,
      password:    SUPERVISOR_PASSWORD,
      displayName: SUPERVISOR_NAME,
    });

    // Set custom claim so middleware recognises this user as supervisor
    await auth.setCustomUserClaims(userRecord.uid, { role: "supervisor" });

    // Save supervisor profile in Firestore
    await db.collection(COLLECTIONS.SUPERVISORS).doc(userRecord.uid).set({
      uid:          userRecord.uid,
      supervisorId: SUPERVISOR_ID,
      name:         SUPERVISOR_NAME,
      email:        SUPERVISOR_EMAIL,
      hospitalName: HOSPITAL_NAME,
      role:         "supervisor",
      active:       true,
      createdAt:    new Date().toISOString(),
    });

    console.log("✅  Supervisor account created successfully!");
    console.log(`   UID:      ${userRecord.uid}`);
    console.log(`   Email:    ${SUPERVISOR_EMAIL}`);
    console.log(`   Hospital: ${HOSPITAL_NAME}`);
    process.exit(0);
  } catch (err) {
    console.error("❌  Error creating supervisor:", err.message);
    process.exit(1);
  }
})();

FILEOF

# ── server.js
cat > $P/server.js << 'FILEOF'
require("dotenv").config();
require("./config/i18n"); // initialise i18next before anything else

const express  = require("express");
const helmet   = require("helmet");
const cors     = require("cors");
const morgan   = require("morgan");

const languageMiddleware    = require("./middleware/language");
const { errorHandler }      = require("./middleware/errorHandler");
const { startScheduler }    = require("./services/schedulerService");

// ─── Route Modules ────────────────────────────────────────────
const authRoutes       = require("./routes/auth");
const supervisorRoutes = require("./routes/supervisor");
const nurseRoutes      = require("./routes/nurse");
const patientRoutes    = require("./routes/patient");
const reportRoutes     = require("./routes/reports");

const app  = express();
const PORT = process.env.PORT || 5000;

// ─── Security & Parsing Middleware ────────────────────────────
app.use(helmet());
app.use(cors({
  origin: "*",                // tighten this to your Flutter app origin in production
  methods: ["GET", "POST", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization", "Accept-Language"],
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

// ─── Language Middleware (must come before routes) ────────────
// Flutter app sends: Accept-Language: ne  (Nepali)
//                    Accept-Language: en  (English, default)
app.use(languageMiddleware);

// ─── Health Check ─────────────────────────────────────────────
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    app: "Cloud-Based Medication Adherence Monitoring System",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

// ─── API Routes ───────────────────────────────────────────────
app.use("/auth",       authRoutes);
app.use("/supervisor", supervisorRoutes);
app.use("/nurse",      nurseRoutes);
app.use("/patient",    patientRoutes);
app.use("/reports",    reportRoutes);

// ─── 404 Handler ─────────────────────────────────────────────
app.use((req, res) => {
  const t = req.t || ((k) => k);
  res.status(404).json({ message: t("general.not_found") });
});

// ─── Global Error Handler (must be last) ─────────────────────
app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🏥  MedAdhere API running on port ${PORT}`);
  console.log(`📋  Health check: http://localhost:${PORT}/health`);
  console.log(`🌐  Languages:    English (en) | Nepali (ne)\n`);

  // Start the cron scheduler for dose reminders & overdue alerts
  startScheduler();
});

module.exports = app;

FILEOF

# ── README.md
cat > $P/README.md << 'FILEOF'
# 🏥 Cloud-Based Medication Adherence Monitoring System
## Backend API Reference — v1.0.0
**Stack:** Node.js · Express · Firebase (Auth + Firestore + Storage + FCM)
**Languages:** English (`en`) · Nepali (`ne`) via `Accept-Language` header

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js v18+
- Firebase project with Firestore, Auth, Storage, and FCM enabled
- Anthropic API key (for patient chatbot)

### 2. Setup
```bash
git clone <repo>
cd medadhere-backend
npm install
cp .env.example .env        # fill in all values
```

### 3. Add Firebase Service Account
- Firebase Console → Project Settings → Service Accounts → Generate new private key
- Save as `config/serviceAccountKey.json`

### 4. Create Supervisor Account (run once)
```bash
SUPERVISOR_EMAIL=admin@hospital.com \
SUPERVISOR_PASSWORD=Admin@1234 \
HOSPITAL_NAME="Green Valley Hospital" \
npm run seed:supervisor
```

### 5. Start the server
```bash
npm run dev      # development (nodemon)
npm start        # production
```

---

## 🌐 Language Support
Send `Accept-Language` header with every request:
| Header Value | Language |
|---|---|
| `en` | English (default) |
| `ne` | Nepali (नेपाली) |

---

## 🔐 Authentication

### Login (Nurse / Patient only)
Supervisor logs in directly via Firebase Auth on the web portal.

```
POST /auth/login
Body: { id, password, role }
role: "nurse" | "patient"
```
**Response:**
```json
{
  "idToken": "...",
  "refreshToken": "...",
  "uid": "...",
  "role": "nurse",
  "preferredLang": "ne"
}
```
Use `idToken` as `Authorization: Bearer <idToken>` on all subsequent requests.

### Refresh Token
```
POST /auth/refresh
Body: { refreshToken }
```

---

## 👔 Supervisor Routes
> All routes require: `Authorization: Bearer <supervisorIdToken>`

### Nurse Management
| Method | Endpoint | Description |
|---|---|---|
| POST | `/supervisor/nurses` | Create nurse account |
| PATCH | `/supervisor/nurses/:uid` | Edit nurse details |

**Create Nurse Body:**
```json
{
  "fullName": "Sita Sharma",
  "nurseId": "N001",
  "email": "sita@hospital.com",
  "phone": "9841000001",
  "department": "Ward 3",
  "password": "Nurse@1234",
  "preferredLang": "ne"
}
```

### Patient Management
| Method | Endpoint | Description |
|---|---|---|
| POST | `/supervisor/patients` | Create patient account |
| PATCH | `/supervisor/patients/:uid` | Update patient info |
| PATCH | `/supervisor/patients/:uid/deactivate` | Discharge patient |

**Create Patient Body:**
```json
{
  "fullName": "Ram Bahadur Thapa",
  "patientId": "P001",
  "dob": "1980-05-15",
  "gender": "male",
  "phone": "9841000002",
  "emergencyContactName": "Gita Thapa",
  "emergencyContactPhone": "9841000003",
  "bloodGroup": "B+",
  "medicalHistory": "Hypertension since 2018",
  "diagnosedDiseases": ["Type 2 Diabetes", "Hypertension"],
  "password": "Patient@1234",
  "preferredLang": "ne"
}
```

### Assignments (Shift-Based)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/supervisor/assignments` | Assign nurse to patient on a shift |
| PATCH | `/supervisor/assignments/reassign` | Reassign nurse on a shift |

**Assign Body:**
```json
{ "nurseId": "<uid>", "patientId": "<uid>", "shift": "morning" }
```
`shift`: `"morning"` | `"evening"` | `"night"`

### Schedules
| Method | Endpoint | Description |
|---|---|---|
| POST | `/supervisor/schedules` | Create medication schedule |
| PATCH | `/supervisor/schedules/:id` | Update schedule |
| GET | `/supervisor/schedules` | View all active schedules |

**Create Schedule Body:**
```json
{
  "patientId": "<uid>",
  "doses": [
    {
      "doseId": "d001",
      "medicineName": "Metformin",
      "dosage": "500mg",
      "scheduledAt": "2025-03-10T08:00:00.000Z",
      "shift": "morning",
      "instructions": "Take after breakfast"
    }
  ]
}
```

### Overview & Reports
| Method | Endpoint | Description |
|---|---|---|
| GET | `/supervisor/overview` | All active nurse-patient assignments |
| GET | `/supervisor/patients/:uid/adherence` | Patient adherence report (+ PDF option) |
| POST | `/reports/upload` | Upload lab report / billing doc |
| GET | `/reports/:patientId` | View reports for a patient |

---

## 👩‍⚕️ Nurse Routes
> All routes require: `Authorization: Bearer <nurseIdToken>`

| Method | Endpoint | Description |
|---|---|---|
| PATCH | `/nurse/profile` | Update own profile / FCM token |
| GET | `/nurse/patients` | List assigned patients |
| GET | `/nurse/patients/:id` | View full patient info |
| GET | `/nurse/patients/:id/schedule?date=YYYY-MM-DD` | View patient schedule (filter by date) |
| GET | `/nurse/pending` | Today's pending doses across all patients |
| POST | `/nurse/doses/log` | Log a dose event |
| POST | `/nurse/patients/:id/notes` | Add clinical note |
| GET | `/nurse/patients/:id/notes` | View clinical notes |
| GET | `/nurse/notifications` | Notification history |

**Log Dose Body:**
```json
{
  "scheduleId": "<scheduleId>",
  "doseId": "d001",
  "patientId": "<uid>",
  "status": "taken",
  "note": "Patient took medicine without issues."
}
```
`status`: `"taken"` | `"delayed"` | `"missed"` | `"skipped"`

---

## 🧑‍🦽 Patient Routes
> All routes require: `Authorization: Bearer <patientIdToken>`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/patient/profile` | Full medical profile + assigned nurses |
| PATCH | `/patient/profile` | Update contact info / FCM token |
| GET | `/patient/medications` | Current active medicine schedule |
| GET | `/patient/adherence?from=YYYY-MM-DD&to=YYYY-MM-DD` | Adherence history |
| GET | `/patient/reports` | Lab reports & billing |
| GET | `/patient/notifications` | Notification history |
| PATCH | `/patient/notifications/:id/read` | Mark notification as read |
| POST | `/patient/chatbot` | Ask health assistant |

**Chatbot Body:**
```json
{
  "message": "What is hemoglobin?",
  "conversationHistory": []
}
```
**Chatbot Response:**
```json
{
  "reply": "Hemoglobin is a protein in red blood cells that carries oxygen...",
  "disclaimer": "This information is for general awareness only.",
  "updatedHistory": [...]
}
```
> Store `updatedHistory` in Flutter and send it back with the next message for multi-turn conversation.

---

## 🔔 Push Notification Types
| Type | Sent To | Trigger |
|---|---|---|
| `DOSE_REMINDER` | Nurse | X mins before scheduled dose |
| `OVERDUE_ALERT` | Nurse | Dose not logged after window |
| `NEW_ASSIGNMENT` | Nurse | Supervisor assigns patient |
| `REASSIGNMENT` | Old Nurse | Patient moved to another nurse |
| `NURSE_CHANGE` | Patient | Their nurse was changed |
| `DOSE_CONFIRMED` | Patient | Nurse logs their dose |

---

## 🗄️ Firestore Collections
| Collection | Purpose |
|---|---|
| `supervisors` | One supervisor per hospital |
| `nurses` | Nurse profiles |
| `patients` | Patient profiles + medical data |
| `assignments` | Nurse-patient shift assignments |
| `schedules` | Medication schedules with dose array |
| `doseLogs` | Each individual dose event log |
| `clinicalNotes` | Nurse's observations per patient |
| `reports` | Lab reports & billing metadata |
| `notifications` | Notification history per user |
| `overdueAlerts` | Auto-filed when dose is missed |

---

## ⚙️ Environment Variables
| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Server port (default 5000) |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | ✅ | Path to serviceAccountKey.json |
| `FIREBASE_WEB_API_KEY` | Recommended | For server-side password verification |
| `ANTHROPIC_API_KEY` | ✅ | Claude AI for patient chatbot |
| `DOSE_REMINDER_MINUTES_BEFORE` | No | Minutes before dose to notify (default 30) |
| `OVERDUE_ALERT_MINUTES_AFTER` | No | Minutes after due time to fire alert (default 15) |

FILEOF

printf 'node_modules/\n.env\nconfig/serviceAccountKey.json\n' > $P/.gitignore

echo ""
echo -e "${GREEN}✅  23 files created in ./$P/${NC}"
echo ""
echo -e "${YELLOW}──────────────────────────────────────────────${NC}"
echo "  1.  cd medadhere-backend"
echo "  2.  npm install"
echo "  3.  cp .env.example .env   →  fill in your keys"
echo "  4.  Put Firebase service account → config/serviceAccountKey.json"
echo "  5.  npm run seed:supervisor"
echo "  6.  npm run dev"
echo ""
echo -e "${GREEN}  🏥  http://localhost:5000/health${NC}"
echo -e "${GREEN}  🌐  English (en) + Nepali (ne)${NC}"
echo ""
