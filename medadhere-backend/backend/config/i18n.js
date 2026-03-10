const i18next = require("i18next");
const FsBackend = require("i18next-fs-backend");
const path = require("path");

i18next.use(FsBackend).init({
  lng: process.env.DEFAULT_LANGUAGE || "en",
  fallbackLng: "en",
  supportedLngs: ["en", "ne"],   // en = English, ne = Nepali
  backend: {
    loadPath: path.join(__dirname, "../locales/{{lng}}.json"),
  },
  interpolation: { escapeValue: false },
});

module.exports = i18next;

