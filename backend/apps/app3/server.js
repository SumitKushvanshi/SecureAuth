const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const { createSsoApp } = require("../shared/createSsoApp");

createSsoApp({
  appName: "Billing Portal",
  appSubtitle: "Invoices & Subscriptions",
  accentColor: "#f59e0b",
  cookieName: "billing.sid",
  defaultPort: 3003,
});
