# Token Tracking Implementation Summary

## Overview
Token tracking has been implemented across all 4 API calls to monitor usage for cost optimization and performance analysis.

---

## 1. **Assembly AI Transcription** 
**File:** `pages/api/transcribe.js`

### What's Tracked:
- `transcriptId` - Unique ID of the transcription
- `duration` - Length of audio in seconds
- `wordCount` - Number of words in transcript
- `charCount` - Character count of transcript text
- `language` - Language code (default: 'en')
- `confidence` - Overall confidence score from Assembly AI

### Response Structure:
```javascript
{
  success: true,
  text: "...",
  transcriptId: "...",
  tokenUsage: {
    requestId: "req_1234567890_abc123",
    timestamp: "2026-03-01T12:00:00.000Z",
    tokens: {
      assemblyAi: {
        transcriptId: "...",
        status: "completed",
        duration: 300,      // seconds
        wordCount: 1500,
        charCount: 8750,
        language: "en",
        confidence: 0.95
      },
      geminiQuickSummary: null,
      geminiDeepAnalysis: null,
      perplexity: null
    },
    totals: { ... }
  }
}
```

---

## 2. **Gemini Quick Summary (Phase 1)**
**File:** `pages/api/generate-case-structure.js` → `handleQuickSummary()`

### What's Tracked:
- `inputTokens` - Tokens used for input
- `outputTokens` - Tokens generated in response
- `cacheCreationInputTokens` - Tokens used to create prompt cache
- `cacheReadInputTokens` - Tokens read from existing cache
- `totalInputTokens` - Sum of all input token types
- `totalOutputTokens` - Output tokens
- `totalTokens` - Grand total of all tokens
- `cacheUsed` - Boolean indicating if cache was hit

### Response Structure:
```javascript
{
  success: true,
  phase: "quick-summary",
  data: { /* summary data */ },
  tokenUsage: {
    requestId: "req_1234567890_abc123",
    timestamp: "2026-03-01T12:00:00.000Z",
    tokens: {
      assemblyAi: null,
      geminiQuickSummary: {
        inputTokens: 1200,
        outputTokens: 450,
        cacheCreationInputTokens: 0,
        cacheReadInputTokens: 0,
        totalInputTokens: 1200,
        totalOutputTokens: 450,
        totalTokens: 1650,
        cacheUsed: false
      },
      geminiDeepAnalysis: null,
      perplexity: null
    },
    totals: {
      totalInputTokens: 1200,
      totalOutputTokens: 450,
      totalTokens: 1650
    }
  }
}
```

---

## 3. **Gemini Deep Analysis (Phase 2)**
**File:** `pages/api/generate-case-structure.js` → `handleDetailedAnalysis()`

### What's Tracked:
- Same fields as Quick Summary (above)
- `cacheReadInputTokens` - Often non-zero (cache from Phase 1 reused)
- Typically larger token counts due to longer output

### Response Structure:
```javascript
{
  success: true,
  phase: "detailed-analysis",
  data: { /* detailed analysis JSON */ },
  tokenUsage: {
    requestId: "req_1234567890_abc123",
    timestamp: "2026-03-01T12:00:00.000Z",
    tokens: {
      assemblyAi: null,
      geminiQuickSummary: null,
      geminiDeepAnalysis: {
        inputTokens: 3500,
        outputTokens: 2800,
        cacheCreationInputTokens: 0,
        cacheReadInputTokens: 1200,  // ← Cache hit!
        totalInputTokens: 4700,
        totalOutputTokens: 2800,
        totalTokens: 7500,
        cacheUsed: true
      },
      perplexity: null
    },
    totals: {
      totalInputTokens: 4700,
      totalOutputTokens: 2800,
      totalTokens: 7500
    }
  }
}
```

---

## 4. **Perplexity Research**
**File:** `vfp-api-lambda/index.js` → `handlePerplexity()`

### What's Tracked:
- `inputTokens` - Prompt tokens sent to Perplexity
- `outputTokens` - Completion tokens generated
- `totalTokens` - Sum of input + output

### Response Structure:
Perplexity API response is enriched with token tracking:
```javascript
{
  /* ... original Perplexity response ... */
  tokenUsage: {
    requestId: "req_1234567890_abc123",
    timestamp: "2026-03-01T12:00:00.000Z",
    tokens: {
      assemblyAi: null,
      geminiQuickSummary: null,
      geminiDeepAnalysis: null,
      perplexity: {
        inputTokens: 350,
        outputTokens: 1200,
        totalTokens: 1550
      }
    },
    totals: {
      totalInputTokens: 350,
      totalOutputTokens: 1200,
      totalTokens: 1550
    }
  }
}
```

---

## Token Tracker Utility
**File:** `src/utils/tokenTracking.js`

### Class Methods:
```javascript
const tracker = new TokenTracker();

// Record methods (call after each API response)
tracker.recordAssemblyAi(apiResponse);
tracker.recordGeminiQuickSummary(usageMetadata);
tracker.recordGeminiDeepAnalysis(usageMetadata);
tracker.recordPerplexity(usageObject);

// Retrieve methods
const summary = tracker.getSummary();           // Full object
const totals = tracker.calculateTotals();       // Totals only
tracker.logSummary();                           // Log to console
const response = tracker.toResponse();          // Format for API response
```

---

## How to Use

### In Your Frontend Code
When making API calls, you'll now get `tokenUsage` in responses:

```javascript
// Phase 1: Quick Summary
const phase1Response = await fetch('/api/generate-case-structure', {
  method: 'POST',
  body: JSON.stringify({ phase: 'quick-summary', ... })
});
const phase1Data = await phase1Response.json();
console.log('Phase 1 Tokens:', phase1Data.tokenUsage);

// Assembly AI Transcription
const transcribeResponse = await fetch('/api/transcribe', {
  method: 'POST',
  body: JSON.stringify({ mediaData, fileName })
});
const transcribeData = await transcribeResponse.json();
console.log('Assembly AI Tokens:', transcribeData.tokenUsage);

// Perplexity Query (via Lambda)
const perplexityResponse = await fetch('/api/perplexity', {
  method: 'POST',
  body: JSON.stringify({ model: 'sonar', messages: [...] })
});
const perplexityData = await perplexityResponse.json();
console.log('Perplexity Tokens:', perplexityData.tokenUsage);
```

### Track Full User Session
```javascript
// Store token data after each call
let sessionTokens = {
  assemblyAi: null,
  geminiPhase1: null,
  geminiPhase2: null,
  perplexity: null,
};

// After transcription
sessionTokens.assemblyAi = transcribeData.tokenUsage.tokens.assemblyAi;

// After phase 1
sessionTokens.geminiPhase1 = phase1Data.tokenUsage.tokens.geminiQuickSummary;

// After phase 2
sessionTokens.geminiPhase2 = phase2Data.tokenUsage.tokens.geminiDeepAnalysis;

// After research query
sessionTokens.perplexity = perplexityData.tokenUsage.tokens.perplexity;

// Calculate totals
const totalTokens = {
  input: (sessionTokens.assemblyAi?.charCount || 0) +
         (sessionTokens.geminiPhase1?.totalInputTokens || 0) +
         (sessionTokens.geminiPhase2?.totalInputTokens || 0) +
         (sessionTokens.perplexity?.inputTokens || 0),
  output: (sessionTokens.geminiPhase1?.totalOutputTokens || 0) +
          (sessionTokens.geminiPhase2?.totalOutputTokens || 0) +
          (sessionTokens.perplexity?.outputTokens || 0),
};
```

---

## Cost Optimization Tips

1. **Cache Hits**: Look for `cacheReadInputTokens` > 0 in Phase 2 - these tokens cost 90% less
2. **Assembly AI**: Monitor `charCount` - this is the primary cost driver
3. **Gemini**: Track `totalTokens` across phases to identify expensive requests
4. **Perplexity**: Monitor `totalTokens` for research queries

---

## Console Logging
Every token is logged to console with `[TOKEN]` prefix for easy debugging:

```
[TOKEN] Assembly AI recorded: { transcriptId: "...", duration: 300, ... }
[TOKEN] Gemini Quick Summary recorded: { totalTokens: 1650, ... }
[TOKEN] Gemini Deep Analysis recorded: { totalTokens: 7500, cacheUsed: true }
[TOKEN] Perplexity recorded: { totalTokens: 1550 }
[TOKEN-SUMMARY] Complete token usage: { ... full summary ... }
```

---

## Next Steps
- Add database logging to track tokens over time
- Build analytics dashboard to visualize token usage patterns
- Set up cost alerts based on token thresholds
- Optimize prompts based on token usage data
