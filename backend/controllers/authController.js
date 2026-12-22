
const authService = require("../services/authService");
const ssoService = require("../services/ssoService");

const googleLogin = (req, res) => {
  try {
    const authUrl = authService.generateGoogleAuthUrl(req.session);

    req.session.save((error) => {
      if (error) {
        return res.status(500).json({
          success: false,
          message: "Session could not be saved",
        });
      }

      return res.redirect(authUrl);
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to start Google login",
    });
  }
};


const googleCallback = async (req, res) => {
  try {
    const { code, state, error } = req.query;

    if (error) {
      return res.status(400).json({
        success: false,
        message: "Google authentication was cancelled or denied",
      });
    }

    if (!code || !state) {
      return res.status(400).json({
        success: false,
        message: "Authorization code or state is missing",
      });
    }

    const savedState = req.session.oauthState;
    const savedNonce = req.session.oauthNonce;

    // Preserve pending SSO request before session regeneration
    const pendingSso = req.session.pendingSso;

    // Verify OAuth state
    if (!savedState || state !== savedState) {
      return res.status(403).json({
        success: false,
        message: "Invalid OAuth state",
      });
    }

    if (!savedNonce) {
      return res.status(403).json({
        success: false,
        message: "OIDC nonce is missing",
      });
    }

    // Exchange code and verify Google ID Token
    const user = await authService.handleGoogleCallback(
      code,
      savedNonce
    );

    // Create a fresh session after successful authentication
    req.session.regenerate((sessionError) => {
      if (sessionError) {
        return res.status(500).json({
          success: false,
          message: "Unable to create user session",
        });
      }

      req.session.user = user;

      req.session.save((saveError) => {
        if (saveError) {
          return res.status(500).json({
            success: false,
            message: "Unable to save user session",
          });
        }

        // If login started from an SSO application
        if (pendingSso) {
          const authorizationCode =
            ssoService.createAuthorizationCode(
              pendingSso.clientId,
              user
            );

          const redirectUrl = new URL(
            pendingSso.redirectUri
          );

          redirectUrl.searchParams.set(
            "code",
            authorizationCode
          );

          redirectUrl.searchParams.set(
            "state",
            pendingSso.state
          );

          return res.redirect(redirectUrl.toString());
        }

        // Existing single-app Google login response
        return res.status(200).json({
          success: true,
          message: "Google login successful",
          user,
        });
      });
    });
  } catch (error) {
    console.error("Google Callback Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Google authentication failed",
    });
  }
};


const getCurrentUser = (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized. Please login first.",
    });
  }

  return res.status(200).json({
    success: true,
    message: "User profile fetched successfully",
    user: req.session.user,
  });
};


const logout = (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        success: false,
        message: "Logout failed",
      });
    }

    res.clearCookie("connect.sid");

    return res.status(200).json({
      success: true,
      message: "Logout successful",
    });
  });
};



module.exports = {
  googleLogin,
  googleCallback,
  getCurrentUser,
   logout,
};
