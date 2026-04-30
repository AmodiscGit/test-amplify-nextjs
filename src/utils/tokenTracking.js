/**
 * Token Tracking Utility
 * Centralized tracking for token usage across all API calls:
 * - Assembly AI (transcription)
 * - Gemini (quick summary - first pass)
 * - Gemini (deep analysis)
 * - Perplexity (research queries)
 */

class TokenTracker {
  constructor() {
    this.requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.timestamp = new Date().toISOString();
    this.tokens = {
      assemblyAi: null,
      geminiQuickSummary: null,
      geminiDeepAnalysis: null,
      perplexity: null,
    };
  }

  /**
   * Record Assembly AI transcription tokens/metrics
   * @param {Object} data - Response data from Assembly AI API
   */
  recordAssemblyAi(data) {
    if (!data) {
      this.tokens.assemblyAi = { error: 'No data provided' };
      return;
    }

    this.tokens.assemblyAi = {
      transcriptId: data.id || null,
      status: data.status || null,
      duration: data.duration || null, // in seconds
      wordCount: data.words?.length || 0,
      charCount: data.text?.length || 0,
      language: data.language_code || 'en',
      confidence: data.confidence || null,
    };

    console.log('[TOKEN] Assembly AI recorded:', this.tokens.assemblyAi);
  }

  /**
   * Record Gemini Quick Summary (Phase 1) tokens
   * @param {Object} usageMetadata - Usage metadata from Gemini API response
   */
  recordGeminiQuickSummary(usageMetadata) {
    if (!usageMetadata) {
      this.tokens.geminiQuickSummary = { error: 'No usage metadata provided' };
      return;
    }

    // Gemini returns: promptTokenCount, candidatesTokenCount
    // Map to: inputTokens, outputTokens for consistency
    const inputTokens = usageMetadata.promptTokenCount || usageMetadata.inputTokens || 0;
    const outputTokens = usageMetadata.candidatesTokenCount || usageMetadata.outputTokens || 0;
    const cacheCreationTokens = usageMetadata.cacheCreationInputTokens || 0;
    const cacheReadTokens = usageMetadata.cacheReadInputTokens || 0;

    this.tokens.geminiQuickSummary = {
      inputTokens,
      outputTokens,
      cacheCreationInputTokens: cacheCreationTokens,
      cacheReadInputTokens: cacheReadTokens,
      totalInputTokens: inputTokens + cacheCreationTokens + cacheReadTokens,
      totalOutputTokens: outputTokens,
      totalTokens: inputTokens + outputTokens + cacheCreationTokens + cacheReadTokens,
      cacheUsed: cacheReadTokens > 0,
    };

    console.log('[TOKEN] Gemini Quick Summary recorded:', this.tokens.geminiQuickSummary);
  }

  /**
   * Record Gemini Deep Analysis (Phase 2) tokens
   * @param {Object} usageMetadata - Usage metadata from Gemini API response
   */
  recordGeminiDeepAnalysis(usageMetadata) {
    if (!usageMetadata) {
      this.tokens.geminiDeepAnalysis = { error: 'No usage metadata provided' };
      return;
    }

    // Gemini returns: promptTokenCount, candidatesTokenCount
    // Map to: inputTokens, outputTokens for consistency
    const inputTokens = usageMetadata.promptTokenCount || usageMetadata.inputTokens || 0;
    const outputTokens = usageMetadata.candidatesTokenCount || usageMetadata.outputTokens || 0;
    const cacheCreationTokens = usageMetadata.cacheCreationInputTokens || 0;
    const cacheReadTokens = usageMetadata.cacheReadInputTokens || 0;

    this.tokens.geminiDeepAnalysis = {
      inputTokens,
      outputTokens,
      cacheCreationInputTokens: cacheCreationTokens,
      cacheReadInputTokens: cacheReadTokens,
      totalInputTokens: inputTokens + cacheCreationTokens + cacheReadTokens,
      totalOutputTokens: outputTokens,
      totalTokens: inputTokens + outputTokens + cacheCreationTokens + cacheReadTokens,
      cacheUsed: cacheReadTokens > 0,
    };

    console.log('[TOKEN] Gemini Deep Analysis recorded:', this.tokens.geminiDeepAnalysis);
  }

  /**
   * Record Perplexity API tokens
   * @param {Object} usage - Usage object from Perplexity API response
   */
  recordPerplexity(usage) {
    if (!usage) {
      this.tokens.perplexity = { error: 'No usage data provided' };
      return;
    }

    const inputTokens = usage.prompt_tokens || 0;
    const outputTokens = usage.completion_tokens || 0;

    this.tokens.perplexity = {
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
    };

    console.log('[TOKEN] Perplexity recorded:', this.tokens.perplexity);
  }

  /**
   * Get summary of all tokens used in this request
   * @returns {Object} Complete token summary
   */
  getSummary() {
    const summary = {
      requestId: this.requestId,
      timestamp: this.timestamp,
      tokens: this.tokens,
      totals: this.calculateTotals(),
    };

    return summary;
  }

  /**
   * Calculate total tokens across all APIs
   * @returns {Object} Total tokens by type and grand total
   */
  calculateTotals() {
    let totalInput = 0;
    let totalOutput = 0;
    let totalTokens = 0;

    // Assembly AI
    if (this.tokens.assemblyAi && !this.tokens.assemblyAi.error) {
      totalInput += this.tokens.assemblyAi.charCount || 0;
    }

    // Gemini Quick Summary
    if (this.tokens.geminiQuickSummary && !this.tokens.geminiQuickSummary.error) {
      totalInput += this.tokens.geminiQuickSummary.totalInputTokens || 0;
      totalOutput += this.tokens.geminiQuickSummary.totalOutputTokens || 0;
    }

    // Gemini Deep Analysis
    if (this.tokens.geminiDeepAnalysis && !this.tokens.geminiDeepAnalysis.error) {
      totalInput += this.tokens.geminiDeepAnalysis.totalInputTokens || 0;
      totalOutput += this.tokens.geminiDeepAnalysis.totalOutputTokens || 0;
    }

    // Perplexity
    if (this.tokens.perplexity && !this.tokens.perplexity.error) {
      totalInput += this.tokens.perplexity.inputTokens || 0;
      totalOutput += this.tokens.perplexity.outputTokens || 0;
    }

    totalTokens = totalInput + totalOutput;

    return {
      totalInputTokens: totalInput,
      totalOutputTokens: totalOutput,
      totalTokens: totalTokens,
    };
  }

  /**
   * Log complete token summary
   */
  logSummary() {
    const summary = this.getSummary();
    console.log(
      '[TOKEN-SUMMARY] Complete token usage:',
      JSON.stringify(summary, null, 2)
    );
    return summary;
  }

  /**
   * Get token data as response object to send back to client
   * @returns {Object} Token summary formatted for API response
   */
  toResponse() {
    return this.getSummary();
  }
}

// Export for use in API routes
export default TokenTracker;
