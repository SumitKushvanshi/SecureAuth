
const crypto = require("crypto");
const googleClient = require("../config/google");

const generateGoogleAuthUrl = (session) => {
  const state = crypto.randomBytes(32).toString("hex");
  const nonce = crypto.randomBytes(32).toString("hex");

  session.oauthState = state;
  session.oauthNonce = nonce;

  const authUrl = googleClient.generateAuthUrl({
    access_type: "online",
    scope: ["openid", "email", "profile"],
    state,
    nonce,
    response_type: "code",
  });

  return authUrl;
};

const handleGoogleCallback = async (code, expectedNonce) => {
  // Exchange authorization code for tokens
  const { tokens } = await googleClient.getToken(code);

  if (!tokens.id_token) {
    throw new Error("Google ID Token not received");
  }

  // Verify ID Token
  const ticket = await googleClient.verifyIdToken({
    idToken: tokens.id_token,
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();

  if (!payload) {
    throw new Error("Invalid Google ID Token");
  }

  // Verify OIDC nonce
  if (!payload.nonce || payload.nonce !== expectedNonce) {
    throw new Error("Invalid OIDC nonce");
  }

  if (!payload.sub || !payload.email) {
    throw new Error("Required user information missing");
  }

  // Return only the user information needed by our application
  return {
    googleId: payload.sub,
    name: payload.name || "",
    email: payload.email,
    picture: payload.picture || "",
    emailVerified: payload.email_verified === true,
  };
};

module.exports = {
  generateGoogleAuthUrl,
  handleGoogleCallback,
};
