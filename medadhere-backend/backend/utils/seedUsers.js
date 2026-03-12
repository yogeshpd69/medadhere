const { db, COLLECTIONS } = require("../config/firebase");
const bcrypt = require("bcryptjs");

/**
 * seedUsers.js
 * Run this to quickly add test Nurses and Patients to your Firestore.
 * Usage: node utils/seedUsers.js
 */

const seed = async () => {
  console.log("--- Seeding Nurses & Patients ---");

  try {
    const passwordHash = await bcrypt.hash("password123", 10);

    // 1. Seed Nurses
    const nurses = [
      {
        nurseId: "N001",
        fullName: "Sarah Connor",
        email: "sarah@hospital.com",
        phone: "555-0101",
        department: "Emergency",
      },
      {
        nurseId: "N002",
        fullName: "John Doe",
        email: "john@hospital.com",
        phone: "555-0102",
        department: "ICU",
      },
    ];

    for (const n of nurses) {
      const docRef = db.collection(COLLECTIONS.NURSES).doc();
      await docRef.set({
        uid: docRef.id,
        ...n,
        passwordHash,
        role: "nurse",
        preferredLang: "en",
        active: true,
        fcmToken: null,
        createdAt: new Date().toISOString(),
      });
      console.log(`Created Nurse: ${n.fullName} (ID: ${n.nurseId})`);
    }

    // 2. Seed Patients
    const patients = [
      {
        patientId: "P001",
        fullName: "Alice Smith",
        dob: "1985-05-20",
        gender: "female",
        email: "alice@gmail.com",
        phone: "555-0201",
        bloodGroup: "O+",
        diagnosedDiseases: ["Hypertension"],
      },
      {
        patientId: "P002",
        fullName: "Bob Brown",
        dob: "1970-11-12",
        gender: "male",
        email: "bob@gmail.com",
        phone: "555-0202",
        bloodGroup: "A-",
        diagnosedDiseases: ["Diabetes Type 2"],
      },
    ];

    for (const p of patients) {
      const docRef = db.collection(COLLECTIONS.PATIENTS).doc();
      await docRef.set({
        uid: docRef.id,
        ...p,
        passwordHash,
        role: "patient",
        preferredLang: "en",
        active: true,
        fcmToken: null,
        createdAt: new Date().toISOString(),
      });
      console.log(`Created Patient: ${p.fullName} (ID: ${p.patientId})`);
    }

    console.log("\n--- Seeding Complete! ---");
    process.exit(0);
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exit(1);
  }
};

seed();
