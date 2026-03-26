const cron = require("node-cron");
const { db, COLLECTIONS } = require("../config/firebase");
const {
  notifyDoseReminder,
  notifyOverdue,
} = require("./notificationService");
const i18next = require("../config/i18n");

const REMINDER_MINUTES = parseInt(process.env.DOSE_REMINDER_MINUTES_BEFORE) || 30;
const OVERDUE_MINUTES = parseInt(process.env.OVERDUE_ALERT_MINUTES_AFTER) || 120;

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
          if (!dose.shift) continue; // Safety check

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
            title: "Medication Reminder",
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

          if (!dose.shift) continue; // Safety check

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
  console.log("Dose reminder scheduler started.");
};

module.exports = { startScheduler };

