const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const { createSsoApp } = require("../shared/createSsoApp");

createSsoApp({
  appName: "HR Portal",
  appSubtitle: "Employee Directory & Payroll",
  accentColor: "#3b82f6",
  cookieName: "hrportal.sid",
  defaultPort: 3001,
});
