const crypto = require('crypto');
const env = require('../config/env');

const ALGORITHM = 'aes-256-gcm';
const KEY = Buffer.from(env.ENCRYPTION_KEY, 'hex');

/**
 * Encrypts a sensitive string (e.g. Gemini API key) using AES-256-GCM.
 * Returns ciphertext, IV, authTag, and last 4 characters for safe UI display.
 */
function encryptSecret(plaintext) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);

  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');

  return {
    encryptedApiKey: encrypted,
    keyIv: iv.toString('hex'),
    keyAuthTag: authTag,
    keyLastFour: plaintext.slice(-4),
  };
}

/**
 * Decrypts a secret encrypted with encryptSecret().
 */
function decryptSecret(encryptedApiKey, keyIv, keyAuthTag) {
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    KEY,
    Buffer.from(keyIv, 'hex')
  );
  decipher.setAuthTag(Buffer.from(keyAuthTag, 'hex'));

  let decrypted = decipher.update(encryptedApiKey, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

module.exports = { encryptSecret, decryptSecret };
