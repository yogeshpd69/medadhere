// ─────────────────────────────────────────────────────────────
// asyncHandler
// Wraps async route controllers to automatically catch errors
// and forward them to Express error handler.
// Usage: router.get("/path", asyncHandler(myController))
// ─────────────────────────────────────────────────────────────
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// ─────────────────────────────────────────────────────────────
// errorHandler
// Global Express error handler. Mount LAST in server.js.
// ─────────────────────────────────────────────────────────────
const errorHandler = (err, req, res, next) => {
  const t = req.t || ((key) => key);
  console.error("[ERROR]", err.stack || err.message);

  // Firebase Auth / Firestore known error codes
  if (err.code === "auth/id-token-expired") {
    return res.status(401).json({ message: t("auth.token_invalid") });
  }
  if (err.code === "auth/user-not-found") {
    return res.status(404).json({ message: t("general.not_found") });
  }

  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    message: err.message || t("general.server_error"),
  });
};

module.exports = { asyncHandler, errorHandler };

