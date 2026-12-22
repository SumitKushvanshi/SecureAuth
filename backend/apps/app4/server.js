const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const { createSsoApp } = require("../shared/createSsoApp");

createSsoApp({
  appName: "Admin Console",
  appSubtitle: "System Policies & Audit",
  accentColor: "#8b5cf6",
  cookieName: "admin.sid",
  defaultPort: 3004,
});
