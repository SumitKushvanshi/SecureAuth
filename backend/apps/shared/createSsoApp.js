const crypto = require("crypto");
const express = require("express");
const session = require("express-session");
const jwt = require("jsonwebtoken");

const ALL_APPS = [
  { id: "app1", name: "HR Portal", port: 3001, color: "#3b82f6" },
  { id: "app2", name: "CRM App", port: 3002, color: "#10b981" },
  { id: "app3", name: "Billing Portal", port: 3003, color: "#f59e0b" },
  { id: "app4", name: "Admin Console", port: 3004, color: "#8b5cf6" },
];

// 1x1 transparent GIF for front-channel logout pixel
const TRANSPARENT_GIF = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64"
);

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Renders the HTML frontend for a demo enterprise SSO application.
 */
function renderAppPage({
  appName,
  appSubtitle,
  accentColor,
  cookieName,
  port,
  clientId,
  user,
  tokenClaims,
  errorMessage,
}) {
  const isLoggedIn = Boolean(user && user.isLoggedIn);

  const appSwitcherHtml = ALL_APPS.map((item) => {
    const isCurrent = item.id === clientId;
    return `<a class="app-pill ${isCurrent ? "active" : ""}" href="http://localhost:${item.port}" style="--pill-color: ${item.color}">
      <span class="dot"></span>
      <span>${escapeHtml(item.name)}</span>
      <span class="port">:${item.port}</span>
    </a>`;
  }).join("");

  const errorHtml = errorMessage
    ? `<div class="alert-error"><strong>Authentication Error:</strong> ${escapeHtml(errorMessage)}</div>`
    : "";

  const bodyContent = isLoggedIn
    ? `
      <div class="profile-card">
        <div class="profile-header">
          ${
            user.picture
              ? `<img class="avatar" src="${escapeHtml(user.picture)}" alt="Avatar" referrerpolicy="no-referrer" />`
              : `<div class="avatar avatar-fallback">${escapeHtml((user.name || user.email || "U")[0].toUpperCase())}</div>`
          }
          <div class="profile-meta">
            <h3>${escapeHtml(user.name || "Authenticated User")}</h3>
            <p>${escapeHtml(user.email)}</p>
            <div class="badges">
              <span class="badge">Subject: ${escapeHtml(user.id)}</span>
              <span class="badge">Session Cookie: ${escapeHtml(cookieName)}</span>
            </div>
          </div>
        </div>

        <div class="claims-box">
          <div class="claims-title">Verified ID Token Claims (<code>aud: "${escapeHtml(clientId)}"</code>)</div>
          <pre>${escapeHtml(JSON.stringify(tokenClaims || user, null, 2))}</pre>
        </div>

        <div class="actions">
          <form method="POST" action="/logout" style="display:inline;">
            <button type="submit" class="btn btn-secondary">Local Logout (This App Only)</button>
          </form>
          <a href="/logout-sso" class="btn btn-danger">Global Logout (All Apps)</a>
        </div>
      </div>
    `
    : `
      <div class="login-card">
        <h3>Sign in to ${escapeHtml(appName)}</h3>
        <p class="muted">
          Authenticate via <strong>SecureAuth Central SSO</strong>. If you have already signed in on another enterprise app, you will be signed in automatically without entering credentials again.
        </p>
        <div class="actions">
          <a href="/login" class="btn btn-primary">Login with SecureAuth SSO</a>
        </div>
      </div>
    `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(appName)} - Enterprise SSO POC</title>
  <style>
    :root {
      --accent: ${accentColor};
      --bg: #0b1120;
      --surface: #111827;
      --surface-2: #1f2937;
      --border: #334155;
      --text: #f1f5f9;
      --muted: #94a3b8;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      background: radial-gradient(circle at top, #1e293b 0%, var(--bg) 60%);
      color: var(--text);
      min-height: 100vh;
      padding: 28px 16px;
    }
    .container { max-width: 820px; margin: 0 auto; }
    .switcher {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 20px;
    }
    .app-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--muted);
      text-decoration: none;
      font-size: 13px;
      font-weight: 600;
      transition: border-color 0.15s, color 0.15s, transform 0.15s;
    }
    .app-pill:hover { border-color: var(--pill-color); color: var(--text); transform: translateY(-1px); }
    .app-pill.active {
      border-color: var(--pill-color);
      background: rgba(255, 255, 255, 0.06);
      color: var(--text);
      box-shadow: 0 0 0 1px var(--pill-color) inset;
    }
    .app-pill .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--pill-color); }
    .app-pill .port { opacity: 0.7; font-weight: 500; }

    .main-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-top: 4px solid var(--accent);
      border-radius: 16px;
      padding: 26px;
      box-shadow: 0 24px 50px rgba(0, 0, 0, 0.4);
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      flex-wrap: wrap;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 22px;
    }
    .header h1 { margin: 0 0 4px; font-size: 24px; }
    .subtitle { margin: 0; color: var(--muted); font-size: 14px; }
    .status-pill {
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.02em;
    }
    .status-on { background: rgba(16, 185, 129, 0.15); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.4); }
    .status-off { background: rgba(148, 163, 184, 0.12); color: #cbd5e1; border: 1px solid var(--border); }

    .alert-error {
      background: rgba(239, 68, 68, 0.14);
      border: 1px solid rgba(239, 68, 68, 0.45);
      color: #fecaca;
      padding: 12px 14px;
      border-radius: 10px;
      margin-bottom: 18px;
      font-size: 14px;
    }
    .login-card h3, .profile-card h3 { margin: 0 0 8px; font-size: 19px; }
    .muted { color: var(--muted); line-height: 1.55; font-size: 14px; margin: 0 0 20px; }

    .profile-header { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-bottom: 20px; }
    .avatar { width: 64px; height: 64px; border-radius: 50%; border: 2px solid var(--accent); object-fit: cover; }
    .avatar-fallback {
      display: flex; align-items: center; justify-content: center;
      background: var(--accent); color: #fff; font-weight: 700; font-size: 24px;
    }
    .profile-meta p { margin: 2px 0 8px; color: var(--muted); font-size: 14px; }
    .badges { display: flex; flex-wrap: wrap; gap: 8px; }
    .badge {
      background: var(--surface-2);
      border: 1px solid var(--border);
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 12px;
      color: #cbd5e1;
    }

    .claims-box {
      background: #090e1a;
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 14px;
      margin-bottom: 20px;
    }
    .claims-title { font-size: 12px; color: var(--muted); margin-bottom: 8px; font-weight: 600; }
    .claims-box pre {
      margin: 0;
      font-size: 12px;
      line-height: 1.5;
      color: #93c5fd;
      overflow-x: auto;
    }

    .actions { display: flex; flex-wrap: wrap; gap: 12px; }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 10px 18px;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      border: none;
      cursor: pointer;
      transition: opacity 0.15s, transform 0.1s;
    }
    .btn:hover { opacity: 0.92; transform: translateY(-1px); }
    .btn-primary { background: var(--accent); color: #fff; }
    .btn-secondary { background: var(--surface-2); color: var(--text); border: 1px solid var(--border); }
    .btn-danger { background: #dc2626; color: #fff; }

    .guide {
      margin-top: 22px;
      padding-top: 16px;
      border-top: 1px dashed var(--border);
      font-size: 13px;
      color: var(--muted);
    }
    .guide strong { color: var(--text); }
  </style>
</head>
<body>
  <div class="container">
    <nav class="switcher" aria-label="Enterprise Applications">
      ${appSwitcherHtml}
    </nav>

    <main class="main-card">
      <div class="header">
        <div>
          <h1>${escapeHtml(appName)}</h1>
          <p class="subtitle">${escapeHtml(appSubtitle)} &bull; <code>client_id=${escapeHtml(clientId)}</code> &bull; Port <code>${port}</code></p>
        </div>
        <span class="status-pill ${isLoggedIn ? "status-on" : "status-off"}">
          ${isLoggedIn ? "SSO Authenticated" : "Logged Out"}
        </span>
      </div>

      ${errorHtml}
      ${bodyContent}

      <div class="guide">
        <strong>POC Test Flow:</strong>
        1) Click <em>Login with SecureAuth SSO</em> here &rarr;
        2) Switch to another app above and click Login (auto-logs in without Google prompt) &rarr;
        3) Test <em>Local Logout</em> vs <em>Global Logout (All Apps)</em>.
      </div>
    </main>
  </div>
</body>
</html>`;
}

/**
 * Creates and starts an Express SSO client application with a browser frontend.
 */
function createSsoApp(config) {
  const {
    appName,
    appSubtitle,
    accentColor = "#3b82f6",
    cookieName,
    defaultPort,
    clientId = process.env.CLIENT_ID,
    clientSecret = process.env.CLIENT_SECRET,
    ssoBaseUrl = process.env.SSO_BASE_URL || "http://localhost:5000",
    ssoIssuer = process.env.SSO_ISSUER || ssoBaseUrl,
    ssoTokenUrl = process.env.SSO_TOKEN_URL || "http://localhost:5000/sso/token",
    sessionSecret = process.env.SESSION_SECRET,
    jwtSecret = process.env.JWT_SECRET,
    port = Number(process.env.PORT) || defaultPort,
  } = config;

  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));

  app.use(
    session({
      name: cookieName,
      secret: sessionSecret,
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

  // Frontend Home Dashboard (returns JSON if ?format=json)
  app.get("/", (req, res) => {
    if (req.query.format === "json") {
      return res.status(200).json({
        success: true,
        message: `${appName} is running`,
        port,
        loggedIn: Boolean(req.session.user && req.session.user.isLoggedIn),
      });
    }

    return res.status(200).send(
      renderAppPage({
        appName,
        appSubtitle,
        accentColor,
        cookieName,
        port,
        clientId,
        user: req.session.user,
        tokenClaims: req.session.tokenClaims,
        errorMessage: req.query.error,
      })
    );
  });

  // Start SSO Login Flow
  app.get("/login", (req, res) => {
    const state = crypto.randomBytes(16).toString("hex");
    req.session.ssoState = state;

    req.session.save((error) => {
      if (error) {
        return res.redirect("/?error=" + encodeURIComponent("Unable to start login session"));
      }

      const authorizeUrl = new URL("/sso/authorize", ssoBaseUrl);
      authorizeUrl.searchParams.set("client_id", clientId);
      authorizeUrl.searchParams.set("redirect_uri", `http://localhost:${port}/callback`);
      authorizeUrl.searchParams.set("state", state);

      return res.redirect(authorizeUrl.toString());
    });
  });

  // SSO Callback Route
  app.get("/callback", async (req, res) => {
    try {
      const { code, state } = req.query;

      if (!code || !state) {
        return res.redirect("/?error=" + encodeURIComponent("Authorization code and state are required"));
      }

      if (req.session.ssoState && state !== req.session.ssoState) {
        return res.redirect("/?error=" + encodeURIComponent("Invalid SSO state parameter"));
      }
      delete req.session.ssoState;

      const tokenResponse = await fetch(ssoTokenUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          code,
        }),
      });

      const tokenData = await tokenResponse.json();

      if (!tokenResponse.ok) {
        return res.redirect("/?error=" + encodeURIComponent(tokenData.message || "Token exchange failed"));
      }

      if (!jwtSecret) {
        return res.redirect("/?error=" + encodeURIComponent("JWT_SECRET is not configured"));
      }

      const decodedToken = jwt.verify(tokenData.id_token, jwtSecret, {
        algorithms: ["HS256"],
        issuer: ssoIssuer,
        audience: clientId,
      });

      if (decodedToken.token_use !== "id") {
        return res.redirect("/?error=" + encodeURIComponent("Invalid token type"));
      }

      req.session.user = {
        id: decodedToken.sub,
        name: decodedToken.name,
        email: decodedToken.email,
        picture: decodedToken.picture,
        roles: decodedToken.roles || [],
        isLoggedIn: true,
      };
      req.session.tokenClaims = decodedToken;

      req.session.save((error) => {
        if (error) {
          console.error(`${appName} Session Save Error:`, error);
          return res.redirect("/?error=" + encodeURIComponent("Unable to save user session"));
        }

        if (req.query.format === "json") {
          return res.status(200).json({
            success: true,
            message: `${appName} login successful`,
            state,
            isLoggedIn: true,
            sessionCreated: true,
          });
        }

        return res.redirect("/");
      });
    } catch (error) {
      console.error(`${appName} SSO Token Exchange Error:`, error.message);
      return res.redirect("/?error=" + encodeURIComponent("Unable to verify SSO token"));
    }
  });

  // Get Logged-in User (JSON API)
  app.get("/me", (req, res) => {
    if (!req.session.user || !req.session.user.isLoggedIn) {
      return res.status(401).json({
        success: false,
        message: "Please login first",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User details fetched successfully",
      user: req.session.user,
    });
  });

  // Local App Logout (keeps central SecureAuth session alive)
  app.post("/logout", (req, res) => {
    req.session.destroy((error) => {
      if (error) {
        return res.status(500).json({
          success: false,
          message: "Unable to logout",
        });
      }

      res.clearCookie(cookieName);

      if (req.is("application/json")) {
        return res.status(200).json({
          success: true,
          message: `${appName} logout successful`,
        });
      }

      return res.redirect("/");
    });
  });

  // Global SSO Logout trigger from this app
  app.get("/logout-sso", (req, res) => {
    req.session.destroy(() => {
      res.clearCookie(cookieName);
      const logoutUrl = new URL("/sso/logout", ssoBaseUrl);
      logoutUrl.searchParams.set("redirect_uri", `http://localhost:${port}`);
      return res.redirect(logoutUrl.toString());
    });
  });

  // Front-channel logout pixel called by SecureAuth /sso/logout
  app.get("/frontchannel-logout", (req, res) => {
    req.session.destroy(() => {
      res.clearCookie(cookieName);
      res.setHeader("Content-Type", "image/gif");
      res.setHeader("Cache-Control", "no-store");
      return res.status(200).send(TRANSPARENT_GIF);
    });
  });

  const server = app.listen(port, () => {
    console.log(`${appName} running on http://localhost:${port}`);
  });

  return { app, server };
}

module.exports = { createSsoApp };
