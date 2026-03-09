const i18next = require("../config/i18n");

// ─────────────────────────────────────────────────────────────
// languageMiddleware
// Reads the "Accept-Language" header from the request.
// Supported values: "en" (English) or "ne" (Nepali / नेपाली)
// Falls back to "en" if not specified or unsupported.
// Attaches req.t (translate function) to every request.
// ─────────────────────────────────────────────────────────────
const languageMiddleware = (req, res, next) => {
  const supported = ["en", "ne"];
  const requested = (req.headers["accept-language"] || "en")
    .split(",")[0]
    .trim()
    .toLowerCase()
    .substring(0, 2);

  const lang = supported.includes(requested) ? requested : "en";

  // Attach a translate function scoped to this request's language
  req.lang = lang;
  req.t = (key, options = {}) => i18next.t(key, { lng: lang, ...options });

  next();
};

module.exports = languageMiddleware;

