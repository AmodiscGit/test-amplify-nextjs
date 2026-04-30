# Token Tracking Backend Integration Guide

## Overview

Token tracking has been set up throughout your application to capture usage data from 4 APIs:
1. **Assembly AI** - Duration cost
2. **Gemini Phase 1** - Quick summary tokens
3. **Gemini Phase 2** - Deep analysis tokens
4. **Perplexity** - Research query tokens & cost

## Current Status

All token data is being **captured and logged to console** but **NOT YET saved to backend**. Ready for you to connect!

## State Variables in PromptMaker.js

Located in `pages/app/PromptMaker.js` (lines ~105-110):

```javascript
const [assemblyCost, setAssemblyCost] = useState(0);
const [geminiFirstPassTokens, setGeminiFirstPassTokens] = useState(0);
const [geminiDeepAnalysisTokens, setGeminiDeepAnalysisTokens] = useState(0);
const [perplexityTokens, setPerplexityTokens] = useState(0);
const [perplexityCost, setPerplexityCost] = useState(0);
```

## Where Tokens Are Being Captured

### 1. Assembly AI (Transcription)
**File:** `pages/app/PromptMaker.js` → `handleTranscribeSubmit()`
**Line:** ~246
**What's captured:** `assemblyCost` = durationMinutes × rate ($0.025/min)
**Console log:** `[TOKEN-TRACKING] Assembly AI cost captured`

### 2. Gemini Phase 1 (Quick Summary)
**File:** `pages/app/PromptMaker.js` → `handleGenerateQuickSummary()`
**Line:** ~410
**What's captured:** `geminiFirstPassTokens` = totalTokens (input + output)
**Console log:** `[TOKEN-TRACKING] Gemini Phase 1 tokens captured`

### 3. Gemini Phase 2 (Deep Analysis)
**File:** `pages/app/PromptMaker.js` → `handleGenerateDetailedAnalysis()`
**Line:** ~505
**What's captured:** `geminiDeepAnalysisTokens` = totalTokens
**Console log:** `[TOKEN-TRACKING] Gemini Phase 2 tokens captured`

### 4. Perplexity (Research Queries)
**File:** `src/dashboardComponents/amochat.js` → `fetchBotResponse()`
**Line:** ~175
**What's captured:** Tokens and cost from Perplexity API response
**Console log:** `[PERPLEXITY TOKENS]`

⚠️ **Note:** Perplexity integration needs parent component callback - see section below.

## Backend Storage Function

### Location
`pages/app/PromptMaker.js` → `prepareTokenTrackingObject()` (lines ~349-395)

### What it does
- Creates an object using existing `objectFunctions.createEmptyObjectV2()` 
- Organizes with namespace: `'AMO.USER.VFP.TOKEN.TRACKING'`
- Populates with all 5 token tracking variables
- Calculates totals

### Object structure ready to save:
```javascript
{
  obId: "generated-by-backend",
  parentId: "userId",
  nameSpace: "AMO.USER.VFP.TOKEN.TRACKING",
  name: "TOKEN-USAGE||timestamp",
  siloA: "userId||{userId}",
  siloB: "TOPIC||{topic}",
  siloC: "AUDIENCE||{audience}",
  assemblyCost: 0.015,
  geminiFirstPassTokens: 483,
  geminiDeepAnalysisTokens: 939,
  perplexityTokens: 4228,
  perplexityCost: 0.00951,
  totalTokens: 5650,
  createdAt: "2026-03-01T13:17:51.201Z"
}
```

## Integration Checklist

### Step 1: Connect Perplexity Tokens (Optional)
**File:** `src/dashboardComponents/amochat.js`
**Line:** ~175-179

Currently there's a TODO comment showing how to pass Perplexity tokens back to PromptMaker:

```javascript
// 💾 TODO: CONNECT TO PARENT COMPONENT
// STEP 1: Add callback prop to this component to send Perplexity tokens back to parent
// STEP 2: Call callback function here with these token values:
// if (onPerplexityTokensCapture) {
//   onPerplexityTokensCapture({ perplexityTokens: totalTokens, perplexityCost: cost });
// }
```

**What you need to do:**
1. Find where `<AmoChat />` is imported in PromptMaker
2. Add callback prop: `onPerplexityTokensCapture={handlePerplexityTokens}`
3. Create handler in PromptMaker:
   ```javascript
   const handlePerplexityTokens = (data) => {
     setPerplexityTokens(data.perplexityTokens);
     setPerplexityCost(data.perplexityCost);
   };
   ```

### Step 2: Uncomment and Activate Token Save Code
**File:** `pages/app/PromptMaker.js` → `saveTrainingPrompts()` 
**Line:** ~445-451

Currently commented out:
```javascript
// 🎯 TODO: SAVE TOKEN TRACKING DATA
// UNCOMMENT AND IMPLEMENT THIS WHEN READY:
// const tokenTrackingObj = await prepareTokenTrackingObject(topic, audience);
// if (tokenTrackingObj) {
//   dispatch(objectFunctions.saveObject({ object: tokenTrackingObj }));
//   console.log('✅ Token tracking data saved:', tokenTrackingObj.obId);
// }
```

**What you need to do:**
1. Uncomment the code above
2. When ready, tokens will auto-save whenever `saveTrainingPrompts()` is called

## Testing Token Capture

1. **Transcribe** a file → Check console for: `💾 [TOKEN-TRACKING] Assembly AI cost captured`
2. **Generate Phase 1** → Check console for: `💾 [TOKEN-TRACKING] Gemini Phase 1 tokens captured`
3. **Generate Phase 2** → Check console for: `💾 [TOKEN-TRACKING] Gemini Phase 2 tokens captured`
4. **Use Perplexity chat** → Check console for: `🎯 [PERPLEXITY TOKENS]`

Verify state variables are updating in React DevTools:
- `assemblyCost`
- `geminiFirstPassTokens`
- `geminiDeepAnalysisTokens`
- `perplexityTokens` (once connected)
- `perplexityCost` (once connected)

## Console Keywords to Search

All token tracking logs use these prefixes for easy searching:

- `[TOKEN-TRACKING]` - Assembly AI & Gemini tokens
- `[PERPLEXITY TOKENS]` - Perplexity query tokens
- `💾` - Data ready for backend save

Open DevTools console and filter by these keywords to see all token activity.

## Notes

- Assembly AI returns 0 for duration, so we **estimate** based on word count (~150 WPM). Flag: `durationEstimated: true`
- Gemini tokens captured from `promptTokenCount` and `candidatesTokenCount` fields
- Perplexity includes cost data from API: `cost.total_cost`
- All timestamps are ISO strings for easy database storage
- Token data persists in component state during the session

## Files Modified

1. ✅ `pages/app/PromptMaker.js` - Added state variables, token capture handlers, `prepareTokenTrackingObject()` function
2. ✅ `src/dashboardComponents/amochat.js` - Added Perplexity token capture with TODO for callback
3. ✅ `src/utils/tokenTracking.js` - Fixed field name mapping for Gemini (`promptTokenCount` → `inputTokens`)

## Next Steps

When you're ready to save to backend:
1. Complete Perplexity integration (add callback)
2. Uncomment token save code in `saveTrainingPrompts()`
3. Test complete flow end-to-end
4. Deploy to AWS

All infrastructure is in place - just waiting for your backend connection!
