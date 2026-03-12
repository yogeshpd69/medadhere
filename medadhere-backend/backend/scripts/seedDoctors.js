const bcrypt = require("bcryptjs");
const { admin, db, COLLECTIONS } = require("../config/firebase");

async function seedDoctors() {
  console.log("Seeding fake doctors...");

  const doctorsToSeed = [
    {
      doctorId: "D001",
      fullName: "Dr. Ankit Sharma",
      email: "dr.sharma@medadhere.test",
      specialty: "Cardiology",
      password: "Doctor@123",
      phone: "+977-9812345678"
    },
    {
      doctorId: "D002",
      fullName: "Dr. Sita Poudel",
      email: "dr.poudel@medadhere.test",
      specialty: "Neurology",
      password: "Doctor@123",
      phone: "+977-9823456789"
    },
    {
      doctorId: "D003",
      fullName: "Dr. Rajesh Thapa",
      email: "dr.thapa@medadhere.test",
      specialty: "General Medicine",
      password: "Doctor@123",
      phone: "+977-9834567890"
    }
  ];

  for (const doc of doctorsToSeed) {
    // Check if already exists
    const existing = await db.collection(COLLECTIONS.DOCTORS)
      .where("doctorId", "==", doc.doctorId)
      .limit(1)
      .get();

    if (!existing.empty) {
      console.log(`Doctor ${doc.doctorId} already exists. Skipping.`);
      continue;
    }

    const passwordHash = await bcrypt.hash(doc.password, 10);
    const docRef = db.collection(COLLECTIONS.DOCTORS).doc(); 
    
    await docRef.set({
      uid: docRef.id,
      doctorId: doc.doctorId,
      fullName: doc.fullName,
      email: doc.email,
      phone: doc.phone,
      specialty: doc.specialty,
      passwordHash: passwordHash,
      role: "doctor",
      preferredLang: "en",
      active: true,
      fcmToken: null,
      createdAt: new Date().toISOString(),
    });

    console.log(`✅ Created Doctor: ${doc.fullName} (${doc.doctorId})`);
    console.log(`   Login ID: ${doc.doctorId}`);
    console.log(`   Password: ${doc.password}\n`);
  }

  console.log("Seeding complete!");
  process.exit(0);
}

seedDoctors().catch(err => {
  console.error("Error seeding doctors:", err);
  process.exit(1);
});
