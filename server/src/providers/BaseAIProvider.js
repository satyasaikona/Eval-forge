/**
 * Base interface for AI providers.
 * Allows adding OpenAI, Anthropic, or local models in the future without changing callers.
 */
class BaseAIProvider {
  async generateResponse(_params) {
    throw new Error('generateResponse() must be implemented by provider subclass');
  }
}

module.exports = BaseAIProvider;
