const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const { createSsoApp } = require("../shared/createSsoApp");

createSsoApp({
  appName: "CRM App",
  appSubtitle: "Customer Pipeline & Deals",
  accentColor: "#10b981",
  cookieName: "crm.sid",
  defaultPort: 3002,
});
