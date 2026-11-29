const { GoogleGenAI } = require('@google/genai');
const BaseAIProvider = require('./BaseAIProvider');
const { AppError } = require('../middleware/error');

class GeminiProvider extends BaseAIProvider {
  constructor(apiKey) {
    super();
    if (!apiKey) {
      throw new AppError(
        'Gemini API key is not configured. Add your key in Settings or server .env.',
        400
      );
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  /**
   * Generates a response from Google Gemini and tracks latency + token usage.
   */
  async generateResponse({
    model = 'gemini-2.5-flash',
    systemPrompt,
    userPrompt,
    temperature = 0.7,
    maxOutputTokens = 1024,
    responseMimeType,
    timeoutMs = 45000,
  }) {
    const start = Date.now();

    const config = {
      temperature,
      maxOutputTokens,
      ...(systemPrompt ? { systemInstruction: systemPrompt } : {}),
      ...(responseMimeType ? { responseMimeType } : {}),
    };

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      const response = await this.ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          ...config,
          abortSignal: controller.signal,
        },
      });

      clearTimeout(timer);

      const executionTimeMs = Date.now() - start;
      const text = response?.text || '';
      const usage = response?.usageMetadata || {};

      return {
        text,
        modelIdentifier: model,
        executionTimeMs,
        promptTokens: usage.promptTokenCount ?? null,
        completionTokens: usage.candidatesTokenCount ?? null,
        totalTokens: usage.totalTokenCount ?? null,
      };
    } catch (err) {
      const msg = err?.message || 'Gemini API request failed.';
      if (err?.name === 'AbortError' || msg.toLowerCase().includes('timeout')) {
        const timeoutErr = new Error(`Gemini API timed out after ${timeoutMs}ms`);
        timeoutErr.retryable = true;
        throw timeoutErr;
      }
      if (err?.status === 429 || msg.includes('429') || msg.toLowerCase().includes('quota')) {
        const rateErr = new Error('Gemini API rate limit exceeded. Retrying...');
        rateErr.retryable = true;
        throw rateErr;
      }
      if (err?.status === 401 || err?.status === 403 || msg.toLowerCase().includes('api key')) {
        const authErr = new Error('Invalid Gemini API key or insufficient permissions.');
        authErr.retryable = false;
        throw authErr;
      }
      const genericErr = new Error(msg);
      genericErr.retryable = err?.status >= 500;
      throw genericErr;
    }
  }
}

module.exports = GeminiProvider;
