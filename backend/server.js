
const express = require("express");
const dotenv = require("dotenv");

dotenv.config();

const cors = require("cors");
const session = require("express-session");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

const authRoutes = require("./routes/authRoutes");
const ssoRoutes = require("./routes/ssoRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");


const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3001",
  "http://localhost:3002",
  "http://localhost:3003",
  "http://localhost:3004",
];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

// Body parser
app.use(express.json());

// Session configuration
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60,
    },
  })
);

// Rate limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
});

app.use(limiter);

// Authentication routes
app.use("/auth", authRoutes);
// SSO routes
app.use("/sso", ssoRoutes);
// Health check API
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "SecureAuth Backend is running",
  });
});

// Error handlers
app.use(notFound);
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("================================");
  console.log("SECURE AUTH SERVER STARTED");
  console.log("PORT:", PORT);
  console.log("================================");
});