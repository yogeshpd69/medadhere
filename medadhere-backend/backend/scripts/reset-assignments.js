const { db, COLLECTIONS } = require("../config/firebase");
require("dotenv").config();

(async () => {
  try {
    console.log("Cleaning up all assignments...");
    const snap = await db.collection(COLLECTIONS.ASSIGNMENTS)
      .get();
    
    if (snap.empty) {
      console.log("No assignments found to delete.");
    } else {
      const batch = db.batch();
      snap.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      await batch.commit();
      console.log(`Successfully deleted ${snap.size} assignments.`);
    }

    // Also clear existing schedules if starting completely fresh
    console.log("Cleaning up all medication schedules...");
    const schedSnap = await db.collection(COLLECTIONS.SCHEDULES).get();
    if (!schedSnap.empty) {
        const batch = db.batch();
        schedSnap.docs.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        console.log(`Successfully deleted ${schedSnap.size} schedules.`);
    }

  } catch (error) {
    console.error("Error during cleanup:", error.message);
  }
  process.exit(0);
})();
