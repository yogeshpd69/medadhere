const { auth, db, COLLECTIONS } = require("../config/firebase");
require("dotenv").config();

(async () => {
  const email = "yogi@gmail.com";
  try {
    console.log(`Checking user: ${email}`);
    const userRecord = await auth.getUserByEmail(email);
    console.log(`User found in Auth: ${userRecord.uid}`);

    // Check custom claims
    if (!userRecord.customClaims || userRecord.customClaims.role !== "supervisor") {
      console.log("Setting custom claim: role=supervisor");
      await auth.setCustomUserClaims(userRecord.uid, { role: "supervisor" });
    }

    // Check Firestore
    const docRef = db.collection(COLLECTIONS.SUPERVISORS).doc(userRecord.uid);
    const snap = await docRef.get();
    if (!snap.exists) {
      console.log("Creating supervisor document in Firestore...");
      await docRef.set({
        uid: userRecord.uid,
        supervisorId: "SUP_YOGI",
        name: "Yogi Supervisor",
        fullName: "Yogi Supervisor",
        email: email,
        hospitalName: "MedAdhere Hospital",
        role: "supervisor",
        active: true,
        createdAt: new Date().toISOString(),
      });
      console.log("Supervisor document created!");
    } else {
      console.log("Supervisor document exists, updating with fullName...");
      await docRef.update({ fullName: "Yogi Supervisor" });
      console.log("Supervisor document updated!");
    }
  } catch (error) {
    console.error("Error:", error.message);
  }
  process.exit(0);
})();
