require("dotenv").config();
require("./config/i18n"); // initialise i18next before anything else

const express  = require("express");
const helmet   = require("helmet");
const cors     = require("cors");
const morgan   = require("morgan");

const languageMiddleware    = require("./middleware/language");
const { errorHandler }      = require("./middleware/errorHandler");
const { startScheduler }    = require("./services/schedulerService");

// ─── Route Modules ────────────────────────────────────────────
const authRoutes       = require("./routes/auth");
const supervisorRoutes = require("./routes/supervisor");
const nurseRoutes      = require("./routes/nurse");
const patientRoutes    = require("./routes/patient");
const reportRoutes     = require("./routes/reports");

const app  = express();
const PORT = process.env.PORT || 5000;

// ─── Security & Parsing Middleware ────────────────────────────
app.use(helmet());
app.use(cors({
  origin: "*",                // tighten this to your Flutter app origin in production
  methods: ["GET", "POST", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization", "Accept-Language"],
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

// ─── Language Middleware (must come before routes) ────────────
// Flutter app sends: Accept-Language: ne  (Nepali)
//                    Accept-Language: en  (English, default)
app.use(languageMiddleware);

// ─── Health Check ─────────────────────────────────────────────
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    app: "Cloud-Based Medication Adherence Monitoring System",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

// ─── API Routes ───────────────────────────────────────────────
app.use("/auth",       authRoutes);
app.use("/supervisor", supervisorRoutes);
app.use("/nurse",      nurseRoutes);
app.use("/patient",    patientRoutes);
app.use("/reports",    reportRoutes);

// ─── 404 Handler ─────────────────────────────────────────────
app.use((req, res) => {
  const t = req.t || ((k) => k);
  res.status(404).json({ message: t("general.not_found") });
});

// ─── Global Error Handler (must be last) ─────────────────────
app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🏥  MedAdhere API running on port ${PORT}`);
  console.log(`📋  Health check: http://localhost:${PORT}/health`);
  console.log(`🌐  Languages:    English (en) | Nepali (ne)\n`);

  // Start the cron scheduler for dose reminders & overdue alerts
  startScheduler();
});

module.exports = app;

