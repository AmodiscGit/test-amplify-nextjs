# Frontend Token Logging Guide

## Overview
Token usage is now logged to the browser console at each stage of the VFP workflow. Monitor these logs to track API usage and costs.

---

## 📊 Where to See Token Logs

### Open Browser Developer Tools
1. **Chrome/Edge**: Press `F12` or `Ctrl+Shift+I` (Windows) / `Cmd+Option+I` (Mac)
2. **Firefox**: Press `F12`
3. Go to **Console** tab
4. Filter by entering `🎯` or `TOKEN` in the search box

---

## 🔍 Console Log Locations

### **1. Assembly AI Transcription**
**When triggered**: After transcription completes from PromptMaker.js

**Console output**:
```
🎯 [ASSEMBLY AI TOKENS]
{
  duration: 600,              // seconds
  wordCount: 2500,            // words in transcript
  charCount: 15000,           // characters in transcript
  language: "en",             // language code
  confidence: 0.95            // confidence score
}
```

**File**: `src/services/assemblyAIService.js`  
**Function**: `transcribeAudio()`

---

### **2. Gemini Quick Summary (Phase 1)**
**When triggered**: User clicks "Generate Teaching Structure" in PromptMaker.js

**Console output**:
```
🎯 [GEMINI PHASE 1 TOKENS]
{
  inputTokens: 1200,          // tokens in request
  outputTokens: 450,          // tokens generated
  cacheCreationTokens: 0,     // tokens to create cache
  totalTokens: 1650,          // input + output
  cacheUsed: false            // was cache hit
}
```

**File**: `src/services/caseStructureService.js`  
**Function**: `generateQuickSummary()`

---

### **3. Gemini Deep Analysis (Phase 2)**
**When triggered**: User edits subheadings and confirms in PromptMaker.js

**Console output**:
```
🎯 [GEMINI PHASE 2 TOKENS]
{
  inputTokens: 3500,          // tokens in request
  outputTokens: 2800,         // tokens generated
  cacheCreationTokens: 0,     // tokens to create cache
  cacheReadTokens: 1200,      // tokens read from cache (90% discount!)
  totalTokens: 7500,          // total tokens used
  cacheUsed: true,            // cache was hit
  savings: "Saved ~1080 input tokens (90% discount)"  // cost savings
}
```

**File**: `src/services/caseStructureService.js`  
**Function**: `generateDetailedAnalysis()`

---

### **4. Perplexity Research Queries**
**When triggered**: User asks a question in the AmoChat component

**Console output**:
```
🎯 [PERPLEXITY TOKENS]
{
  inputTokens: 350,           // tokens in query
  outputTokens: 1200,         // tokens generated
  totalTokens: 1550,          // total tokens used
  timestamp: "2026-03-01T12:00:00.000Z"
}
```

**File**: `src/dashboardComponents/amochat.js`  
**Function**: `handleMessage()` API call

---

## 📈 Tracking Total Session Usage

### Manual Calculation
Add up all tokens from a complete workflow:

```javascript
// Phase 1: Transcription
assemblyAi.charCount = 15000

// Phase 2: Quick Summary
geminiPhase1.totalTokens = 1650

// Phase 3: Deep Analysis
geminiPhase2.totalTokens = 7500

// Phase 4: Research (if used)
perplexity.totalTokens = 1550

// TOTAL TOKENS FOR SESSION
totalTokens = 15000 + 1650 + 7500 + 1550 = 25,700 tokens
```

### Quick Summary Template
```
📊 SESSION SUMMARY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Assembly AI:     15,000 chars
Gemini Phase 1:  1,650 tokens
Gemini Phase 2:  7,500 tokens (1,200 cached = 90% savings)
Perplexity:      1,550 tokens
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TOTAL:          25,700 tokens
```

---

## 🎯 Console Log Format

All token logs follow this pattern:
```
🎯 [SERVICE NAME TOKENS] { ... data ... }
```

**Search tips**:
- Search for `🎯` to find all token logs
- Search for specific service: `ASSEMBLY AI`, `GEMINI PHASE 1`, `GEMINI PHASE 2`, `PERPLEXITY`
- Search for `TOKENS` to see all

---

## 📝 Other Important Logs

While you're monitoring, you'll also see other useful logs:

### Assembly AI
```
🚀 [Service] Phase 1: Generating quick summary...
✓ Transcription queued with jobId: <jobId>
✓ Transcription completed successfully
```

### Gemini
```
🚀 [Service] Phase 1: Generating quick summary...
✅ [Service] Quick summary generated
🚀 [Service] Phase 2: Generating detailed analysis...
✅ [Service] Detailed analysis generated
```

### Perplexity
```
Cache miss. Making API call...
Added to cache. New cache size: 5
```

---

## 💡 Tips for Monitoring

### 1. **Pin Important Logs**
```
// At start of workflow, log a session ID
console.log('🎯 [SESSION] Starting workflow', {
  startTime: new Date().toISOString(),
  user: currentUser
});
```

### 2. **Calculate Cost on the Fly**
- **Assembly AI**: Charges per minute (~$0.06/min)
  - Calculate from duration: `$0.06 * (duration / 60)`
  
- **Gemini**: Charges per million input tokens
  - Phase 1 (quick summary): ~$0.075 per million input tokens
  - Phase 2 (deep analysis): Same rate, but with 90% discount on cached reads
  - Calculate: `(inputTokens / 1_000_000) * 0.075`

- **Perplexity**: Charges per million input tokens  
  - ~$0.005 per million tokens
  - Calculate: `(inputTokens / 1_000_000) * 0.005`

### 3. **Create a Custom Dashboard**
Add this to your dev console to track sessions:

```javascript
// Paste in browser console
window.vfpTokens = {
  assemblyAi: null,
  geminiPhase1: null,
  geminiPhase2: null,
  perplexity: [],
  
  addTokens(service, data) {
    if (service === 'perplexity') {
      this.perplexity.push(data);
    } else {
      this[service] = data;
    }
    this.logSummary();
  },
  
  logSummary() {
    const inputs = [
      this.geminiPhase1?.inputTokens || 0,
      this.geminiPhase2?.inputTokens || 0,
      (this.perplexity[0]?.inputTokens || 0)
    ].reduce((a,b) => a+b, 0);
    
    const outputs = [
      this.geminiPhase1?.outputTokens || 0,
      this.geminiPhase2?.outputTokens || 0,
      (this.perplexity[0]?.outputTokens || 0)
    ].reduce((a,b) => a+b, 0);
    
    console.table({
      'Assembly AI': `${this.assemblyAi?.charCount || 0} chars`,
      'Gemini Phase 1': `${this.geminiPhase1?.totalTokens || 0} tokens`,
      'Gemini Phase 2': `${this.geminiPhase2?.totalTokens || 0} tokens`,
      'Perplexity': `${this.perplexity.length} queries`,
      'Total Input': inputs,
      'Total Output': outputs,
      'Total': inputs + outputs
    });
  }
};
```

Then when you see a token log, run:
```javascript
vfpTokens.addTokens('geminiPhase1', {
  inputTokens: 1200,
  outputTokens: 450,
  totalTokens: 1650
});
```

---

## 🚨 Troubleshooting

### **I don't see token logs**
1. Make sure you completed a full workflow step (transcription, generation, etc.)
2. Check browser console is open (F12)
3. Make sure API calls are succeeding (check for errors)
4. Verify the latest code is deployed

### **Logs show undefined/null**
1. API response may not include tokenUsage field
2. Check if API was successful (no errors in console)
3. Reload the page and try again
4. Contact support if persistent

### **How do I export logs?**
```javascript
// Copy-paste in console
console.save = function(data, filename) {
  let file = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
  let a = document.createElement('a'),
      url = URL.createObjectURL(file);
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(function() {
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);  
  }, 0);
};

// Usage
console.save(window.vfpTokens, 'token-logs.json');
```

---

## 📍 File References

**Frontend Service Files** (where logs are generated):
- `src/services/assemblyAIService.js` - Assembly AI token logging
- `src/services/caseStructureService.js` - Gemini Phase 1 & 2 token logging
- `src/dashboardComponents/amochat.js` - Perplexity token logging

**Backend API Files** (where tokens are recorded):
- `pages/api/transcribe.js` - Assembly AI response
- `pages/api/generate-case-structure.js` - Gemini responses
- `vfp-api-lambda/index.js` - Perplexity proxy

---

## 🎯 Next Steps

1. ✅ Deploy frontend code with token logging
2. ✅ Test workflow end-to-end
3. ✅ Open console and monitor token logs
4. 🔮 (Optional) Build analytics dashboard
5. 🔮 (Optional) Store logs in database for historical analysis

