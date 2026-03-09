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

