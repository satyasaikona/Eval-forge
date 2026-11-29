const prisma = require('../config/db');
const env = require('../config/env');
const { encryptSecret, decryptSecret } = require('../utils/crypto');
const { DEFAULT_EVALUATION_WEIGHTS } = require('./authService');

async function getUserSettings(userId) {
  let config = await prisma.aPIConfiguration.findUnique({
    where: { userId_provider: { userId, provider: 'GEMINI' } },
  });

  if (!config) {
    config = await prisma.aPIConfiguration.create({
      data: {
        userId,
        provider: 'GEMINI',
        defaultModel: 'gemini-2.5-flash',
        defaultEvaluator: 'gemini-2.5-flash',
        evaluationWeights: DEFAULT_EVALUATION_WEIGHTS,
        passThreshold: 70,
      },
    });
  }

  return {
    provider: config.provider,
    hasApiKey: Boolean(config.encryptedApiKey),
    keyLastFour: config.keyLastFour,
    hasServerFallbackKey: Boolean(env.GEMINI_API_KEY && !env.GEMINI_API_KEY.startsWith('your-')),
    defaultModel: config.defaultModel,
    defaultEvaluator: config.defaultEvaluator,
    evaluationWeights: config.evaluationWeights,
    passThreshold: config.passThreshold,
  };
}

async function updateUserSettings(userId, payload) {
  const existing = await prisma.aPIConfiguration.findUnique({
    where: { userId_provider: { userId, provider: 'GEMINI' } },
  });

  let keyFields = {};
  if (payload.apiKey && payload.apiKey.trim().length > 0) {
    keyFields = encryptSecret(payload.apiKey.trim());
  } else if (payload.clearApiKey) {
    keyFields = {
      encryptedApiKey: null,
      keyIv: null,
      keyAuthTag: null,
      keyLastFour: null,
    };
  }

  const data = {
    defaultModel: payload.defaultModel ?? existing?.defaultModel ?? 'gemini-2.5-flash',
    defaultEvaluator: payload.defaultEvaluator ?? existing?.defaultEvaluator ?? 'gemini-2.5-flash',
    evaluationWeights: payload.evaluationWeights ?? existing?.evaluationWeights ?? DEFAULT_EVALUATION_WEIGHTS,
    passThreshold: payload.passThreshold ?? existing?.passThreshold ?? 70,
    ...keyFields,
  };

  await prisma.aPIConfiguration.upsert({
    where: { userId_provider: { userId, provider: 'GEMINI' } },
    update: data,
    create: {
      userId,
      provider: 'GEMINI',
      ...data,
    },
  });

  return getUserSettings(userId);
}

/**
 * Server-side only: decrypts the user's stored Gemini API key or falls back to env.GEMINI_API_KEY.
 */
async function resolveGeminiApiKey(userId) {
  const config = await prisma.aPIConfiguration.findUnique({
    where: { userId_provider: { userId, provider: 'GEMINI' } },
  });

  if (config?.encryptedApiKey && config.keyIv && config.keyAuthTag) {
    return decryptSecret(config.encryptedApiKey, config.keyIv, config.keyAuthTag);
  }

  if (env.GEMINI_API_KEY && !env.GEMINI_API_KEY.startsWith('your-')) {
    return env.GEMINI_API_KEY;
  }

  return null;
}

module.exports = {
  getUserSettings,
  updateUserSettings,
  resolveGeminiApiKey,
};
