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

