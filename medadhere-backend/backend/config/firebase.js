const admin = require("firebase-admin");
const path = require("path");

const fs = require("fs");

let serviceAccount;
try {
  const serviceAccountPath = path.resolve(process.env.FIREBASE_SERVICE_ACCOUNT_PATH || "./config/serviceAccountKey.json");
  if (!fs.existsSync(serviceAccountPath)) {
    console.error(`\nMissing Firebase Service Account Key at: ${serviceAccountPath}`);
    console.error("Please ensure you have placed the serviceAccountKey.json in the config/ directory and set FIREBASE_SERVICE_ACCOUNT_PATH in your .env file.\n");
    process.exit(1);
  }
  serviceAccount = require(serviceAccountPath);
} catch (error) {
  console.error("\nError loading Firebase Service Account Key:", error.message, "\n");
  process.exit(1);
}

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
  DOCTORS: "doctors",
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

