
const clients = require("../config/clients");
const ssoService = require("../services/ssoService");
const jwt = require("jsonwebtoken");


// SSO Authorization Endpoint
function authorize(req, res, next) {
    try {

        const { client_id, redirect_uri, state } = req.query;

        if (!client_id || !redirect_uri || !state) {
            return res.status(400).json({
                success: false,
                message: "client_id, redirect_uri and state are required"
            });
        }

        const client = clients.get(client_id);

        if (!client) {
            return res.status(400).json({
                success: false,
                message: "Invalid client_id"
            });
        }

        if (client.redirectUri !== redirect_uri) {
            return res.status(400).json({
                success: false,
                message: "Invalid redirect_uri"
            });
        }

        if (typeof state !== "string" || state.length > 256) {
            return res.status(400).json({
                success: false,
                message: "Invalid state"
            });
        }

        if (req.session.user) {
            const code = ssoService.createAuthorizationCode(
                client_id,
                req.session.user
            );

            const redirectUrl = new URL(redirect_uri);

            redirectUrl.searchParams.set("code", code);
            redirectUrl.searchParams.set("state", state);

            return res.redirect(redirectUrl.toString());
        }

        req.session.pendingSso = {
            clientId: client_id,
            redirectUri: redirect_uri,
            state: state
        };

        req.session.save((error) => {
            if (error) {
                return next(error);
            }

            return res.redirect("/auth/google");
        });

    } catch (error) {
        next(error);
    }
}


// SSO Token Exchange Endpoint
function exchangeToken(req, res, next) {
    try {

        // 1. Request body se credentials receive karo
        const { client_id, client_secret, code } = req.body;

        if (!client_id || !client_secret || !code) {
            return res.status(400).json({
                success: false,
                message: "client_id, client_secret and code are required"
            });
        }

        // 2. Registered client find karo
        const client = clients.get(client_id);

        if (!client) {
            return res.status(401).json({
                success: false,
                message: "Invalid client"
            });
        }

        // 3. Client secret verify karo
        if (client.clientSecret !== client_secret) {
            return res.status(401).json({
                success: false,
                message: "Invalid client credentials"
            });
        }

        // 4. JWT secret check karo
        const jwtSecret = process.env.JWT_SECRET;

        if (!jwtSecret) {
            return res.status(500).json({
                success: false,
                message: "JWT_SECRET is not configured"
            });
        }

        // 5. Authorization code verify aur consume karo
        const user = ssoService.consumeAuthorizationCode(
            code,
            client_id
        );

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Invalid, expired or already used authorization code"
            });
        }

        // 6. Common JWT claims
        const commonClaims = {
            sub: user.googleId,
            email: user.email,
            name: user.name,
            picture: user.picture,
            email_verified: user.emailVerified,
            roles: user.roles || [],
            aud: client_id,
            iss: "http://localhost:5000"
        };

        // 7. ID Token generate karo
        const idToken = jwt.sign(
            {
                ...commonClaims,
                token_use: "id"
            },
            jwtSecret,
            { expiresIn: "15m" }
        );

        // 8. Access Token generate karo
        const accessToken = jwt.sign(
            {
                ...commonClaims,
                token_use: "access"
            },
            jwtSecret,
            { expiresIn: "15m" }
        );

        // 9. Tokens HR Portal ko return karo
        return res.status(200).json({
            success: true,
            message: "Token generated successfully",
            token_type: "Bearer",
            expires_in: 900,
            id_token: idToken,
            access_token: accessToken
        });

    } catch (error) {
        next(error);
    }
}


// Allowed post-logout origins derived from registered clients
function getAllowedLogoutRedirect(redirectUri) {
    if (!redirectUri || typeof redirectUri !== "string") {
        return null;
    }

    try {
        const parsed = new URL(redirectUri);
        for (const client of clients.values()) {
            const clientOrigin = new URL(client.redirectUri).origin;
            if (parsed.origin === clientOrigin) {
                return parsed.toString();
            }
        }
    } catch {
        return null;
    }

    return null;
}


// Global Single Logout (SLO) Endpoint
function logout(req, res, next) {
    const safeRedirect = getAllowedLogoutRedirect(req.query.redirect_uri);

    req.session.destroy((error) => {
        if (error) {
            return next(error);
        }

        res.clearCookie("connect.sid");

        const appOrigins = Array.from(clients.values()).map((c) => {
            const origin = new URL(c.redirectUri).origin;
            return { name: c.name, origin };
        });

        const imgSrcList = appOrigins.map((a) => a.origin).join(" ");
        res.setHeader(
            "Content-Security-Policy",
            `default-src 'self'; img-src 'self' ${imgSrcList}; style-src 'self' 'unsafe-inline';`
        );

        const targetUrl = safeRedirect || "http://localhost:3001";
        const imgsHtml = appOrigins
            .map((a) => `<img src="${a.origin}/frontchannel-logout" alt="" width="1" height="1" style="display:none" />`)
            .join("\n");

        return res.status(200).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="refresh" content="1;url=${targetUrl}" />
  <title>SecureAuth - Signing Out</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #0f172a; color: #e2e8f0; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 14px; padding: 28px 32px; max-width: 420px; text-align: center; box-shadow: 0 20px 40px rgba(0,0,0,0.35); }
    h2 { margin: 0 0 10px; font-size: 20px; }
    p { margin: 0 0 16px; color: #94a3b8; font-size: 14px; }
    a { color: #38bdf8; text-decoration: none; font-weight: 600; font-size: 14px; }
  </style>
</head>
<body>
  <div class="card">
    <h2>Signing out from SecureAuth SSO...</h2>
    <p>Clearing central session and all connected enterprise apps.</p>
    <a href="${targetUrl}">Continue</a>
    ${imgsHtml}
  </div>
</body>
</html>`);
    });
}


module.exports = {
    authorize,
    exchangeToken,
    logout
};
