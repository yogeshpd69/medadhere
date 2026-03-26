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
        data: { 
          ...data, 
          click_action: "FLUTTER_NOTIFICATION_CLICK" 
        },
        android: { 
          priority: "high",
          notification: {
            channelId: "high_importance_channel",
            priority: "high",
            sound: "default"
          }
        },
        apns: { 
          payload: { 
            aps: { 
              sound: "default",
              badge: 1,
              contentAvailable: true
            } 
          } 
        },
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
    title: "Medication Reminder",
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
    title: "Overdue Dose Alert",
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
    title: "Dose Confirmed",
    body: t("notification.dose_confirmed", { medicineName }),
    data: { type: "DOSE_CONFIRMED", medicineName },
  });
};

// ─────────────────────────────────────────────────────────────
// notifyEmergency
// Sent to staff when a patient triggers an SOS alert.
// ─────────────────────────────────────────────────────────────
const notifyEmergency = async ({ staffDoc, patientName, patientLocation, t }) => {
  await sendPushNotification({
    targetUserId: staffDoc.id,
    fcmToken: staffDoc.fcmToken || null,
    title: "EMERGENCY ALERT",
    body: `${patientName} at ${patientLocation} needs immediate assistance!`,
    data: { 
      type: "EMERGENCY_SOS", 
      patientName, 
      patientLocation,
      critical: "true" 
    },
  });
};

// ─────────────────────────────────────────────────────────────
// notifyDoctorDoseLogged
// Sent to the assigned doctor when nurse logs a dose.
// ─────────────────────────────────────────────────────────────
const notifyDoctorDoseLogged = async ({ doctorId, fcmToken, patientName, medicineName, status }) => {
  await sendPushNotification({
    targetUserId: doctorId,
    fcmToken: fcmToken || null,
    title: "Dose Logged",
    body: `${medicineName} marked as ${status} for ${patientName}`,
    data: { type: "DOSE_LOGGED", patientName, medicineName, status },
  });
};

module.exports = {
  sendPushNotification,
  notifyNewAssignment,
  notifyReassignment,
  notifyDoseReminder,
  notifyOverdue,
  notifyDoseConfirmed,
  notifyEmergency,
  notifyDoctorDoseLogged,
};

