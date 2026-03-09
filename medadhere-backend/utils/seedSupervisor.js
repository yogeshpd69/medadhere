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

