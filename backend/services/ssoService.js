
const crypto = require("crypto");

// Temporary authorization codes store karne ke liye
const authorizationCodes = new Map();

// Authorization code 60 seconds tak valid rahega
const CODE_EXPIRY = 60 * 1000;


// 1. Authorization Code Generate Karna
function createAuthorizationCode(clientId, user) {

    // 32 bytes ka cryptographically secure random code
    const code = crypto.randomBytes(32).toString("hex");

    // Code ke saath client aur user information store karna
    authorizationCodes.set(code, {
        clientId,
        user,
        expiresAt: Date.now() + CODE_EXPIRY
    });

    return code;
}


// 2. Authorization Code Verify Karna
function consumeAuthorizationCode(code, clientId) {

    const storedData = authorizationCodes.get(code);

    // Code exist nahi karta
    if (!storedData) {
        return null;
    }

    // Expiry check
    if (Date.now() > storedData.expiresAt) {
        authorizationCodes.delete(code);
        return null;
    }

    // Check karo ki code isi application ke liye generate hua tha
    if (storedData.clientId !== clientId) {
        return null;
    }

    // Successful verification ke baad code delete kar do
    authorizationCodes.delete(code);

    // User information return karo
    return storedData.user;
}


module.exports = {
    createAuthorizationCode,
    consumeAuthorizationCode
};
