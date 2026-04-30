# Gemini API Security Workflow

## Overview
Gemini API is used for two-phase analysis of surgical transcripts: Phase 1 (Quick Summary) runs synchronously on Lambda, and Phase 2 (Detailed Analysis) runs asynchronously via SQS worker. All API key usage is server-side only.

---

## Security Architecture

### API Key Storage
- **Location:** AWS Lambda environment variables
- **Lambda Functions:** 
  - `vfp-api-lambda` (Phase 1: Quick Summary)
  - `vfp-analysis-worker` (Phase 2: Detailed Analysis via SQS)
- **Access:** Server-side only, never exposed to client
- **Management:** AWS Secrets Manager → Lambda environment variables

### API Endpoint
- **Model:** `gemini-2.0-flash`
- **Base URL:** `https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash:generateContent`
- **Authentication:** Query parameter `?key=${GEMINI_API_KEY}`
- **Note:** Key passed in URL on server-side only, never exposed to client

---

## Call Flow (Secure)

### Phase 1: Quick Summary (Synchronous)

```
┌─────────────────────────────────────────────────────────────────────┐
│ 1. CLIENT: Request Analysis Phase 1 (PromptMaker.js)                │
├─────────────────────────────────────────────────────────────────────┤
│ POST /api/generate-case-structure (Amplify API route)               │
│                                                                      │
│ Request body:                                                        │
│ {                                                                    │
│   "phase": "quick-summary",                                          │
│   "transcript": "surgical transcript...",                            │
│   "topic": "knee arthroscopy",                                       │
│   "audience": "medical students"                                     │
│ }                                                                    │
│                                                                      │
│ ✅ API key NOT sent from client                                     │
│ ✅ Only transcript metadata sent                                    │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 2. AMPLIFY API ROUTE: Receive Request                                │
├─────────────────────────────────────────────────────────────────────┤
│ File: /pages/api/generate-case-structure.js                         │
│                                                                      │
│ - Receive phase, transcript, topic, audience                        │
│ - Read GEMINI_API_KEY from process.env (build-time)                 │
│ - Validate inputs                                                   │
│ - Route to handleQuickSummary() function                            │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 3. BUILD PROMPT: Generate Analysis Request                           │
├─────────────────────────────────────────────────────────────────────┤
│ - Create system prompt: "You are an expert surgical educator"       │
│ - Embed transcript into prompt                                      │
│ - Set temperature: 0.7 (balanced creativity)                        │
│ - Set maxOutputTokens: 3000 (for quick summary)                     │
│                                                                      │
│ Output format: JSON with:                                           │
│ - topic: "Identified procedure"                                     │
│ - subheadings: [ { title, description } ] (6 items)                │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 4. CALL GEMINI API (Amplify Route)                                   │
├─────────────────────────────────────────────────────────────────────┤
│ POST https://generativelanguage.googleapis.com/v1/models/           │
│     gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}          │
│                                                                      │
│ Request body:                                                        │
│ {                                                                    │
│   "contents": [{                                                     │
│     "parts": [{ "text": "<full-prompt-with-transcript>" }]          │
│   }],                                                                │
│   "generationConfig": {                                             │
│     "temperature": 0.7,                                             │
│     "maxOutputTokens": 3000                                         │
│   }                                                                  │
│ }                                                                    │
│                                                                      │
│ ✅ API key stays on server (Amplify runtime)                        │
│ ✅ Never transmitted to client                                      │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 5. GEMINI PROCESSES & RETURNS                                        │
├─────────────────────────────────────────────────────────────────────┤
│ Response:                                                            │
│ {                                                                    │
│   "candidates": [{                                                   │
│     "content": {                                                     │
│       "parts": [{                                                    │
│         "text": "{\"topic\":\"...\", \"subheadings\":[...]}"        │
│       }]                                                             │
│     }                                                                │
│   }]                                                                 │
│ }                                                                    │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 6. PARSE & RETURN TO CLIENT                                          │
├─────────────────────────────────────────────────────────────────────┤
│ - Extract JSON from response                                        │
│ - Parse topic and subheadings                                       │
│ - Return to client (HTTP 200)                                       │
│ - API key NOT included in response                                  │
│                                                                      │
│ Response to client:                                                  │
│ {                                                                    │
│   "topic": "Knee Arthroscopy",                                      │
│   "subheadings": [...]                                              │
│ }                                                                    │
└─────────────────────────────────────────────────────────────────────┘
```

### Phase 2: Detailed Analysis (Asynchronous via SQS)

```
┌─────────────────────────────────────────────────────────────────────┐
│ 1. CLIENT: Request Analysis Phase 2                                  │
├─────────────────────────────────────────────────────────────────────┤
│ POST /api/generate-case-structure                                    │
│                                                                      │
│ Request body:                                                        │
│ {                                                                    │
│   "phase": "detailed-analysis",                                      │
│   "transcript": "surgical transcript...",                            │
│   "topic": "knee arthroscopy",                                       │
│   "editedSubheadings": [ { title, description } ],                  │
│   "audience": "medical students"                                     │
│ }                                                                    │
│                                                                      │
│ ✅ Subheadings edited by user in Phase 1                            │
│ ✅ API key NOT sent from client                                     │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 2. AMPLIFY ROUTE: Queue Job to SQS                                   │
├─────────────────────────────────────────────────────────────────────┤
│ - Create unique job ID                                              │
│ - Package request: transcript, topic, subheadings                   │
│ - Send to SQS queue (NOT Lambda directly)                           │
│ - Return jobId to client                                            │
│ - Client will poll for status                                       │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 3. SQS WORKER: Pick Up Job (vfp-analysis-worker Lambda)             │
├─────────────────────────────────────────────────────────────────────┤
│ - Triggered by SQS event                                            │
│ - Poll message: extract transcript, topic, subheadings              │
│ - Retrieve GEMINI_API_KEY from process.env                          │
│ - Build detailed analysis prompt                                    │
│ - Update job status to "processing"                                 │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 4. BUILD DETAILED PROMPT                                             │
├─────────────────────────────────────────────────────────────────────┤
│ Prompt sections:                                                     │
│ 1. System prompt: "Expert educator and knowledge curator"           │
│ 2. User-edited subheadings (from Phase 1)                           │
│ 3. Request for 11 analysis sections:                                │
│    - MAIN CONCEPT                                                   │
│    - STEPS/STAGES                                                   │
│    - KEY COMPONENTS                                                 │
│    - TECHNICAL DETAILS                                              │
│    - KEY TEACHING POINTS                                            │
│    - RISKS & PRECAUTIONS                                            │
│    - Q&A                                                             │
│    - TIPS & TRICKS                                                  │
│    - SUMMARY                                                         │
│    - MULTIPLE CHOICE QUESTIONS (5-8)                                │
│    - QUICKFIRE FLASHCARDS (8-10)                                    │
│ 4. Full transcript                                                   │
│ 5. Output: ONLY valid JSON                                          │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 5. CALL GEMINI API (SQS Worker Lambda)                               │
├─────────────────────────────────────────────────────────────────────┤
│ POST https://generativelanguage.googleapis.com/v1/models/           │
│     gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}          │
│                                                                      │
│ Configuration:                                                       │
│ - temperature: 0.7 (balanced)                                       │
│ - maxOutputTokens: 60000 (comprehensive analysis)                   │
│ - timeout: 120000ms (2 minutes for large transcripts)               │
│                                                                      │
│ ✅ API key stays on Lambda worker                                   │
│ ✅ No exposure to client or intermediate services                   │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 6. STORE RESULTS                                                     │
├─────────────────────────────────────────────────────────────────────┤
│ - Parse Gemini JSON response                                        │
│ - Extract all 11 analysis sections                                  │
│ - Save to database/DynamoDB with jobId                              │
│ - Update job status to "completed"                                  │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 7. CLIENT: Poll for Completion                                       │
├─────────────────────────────────────────────────────────────────────┤
│ GET /api/generate-case-structure?jobId=xxx                          │
│                                                                      │
│ Response when complete:                                              │
│ {                                                                    │
│   "jobId": "xxx",                                                    │
│   "status": "completed",                                            │
│   "analysis": { full analysis object from Gemini }                  │
│ }                                                                    │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Security Controls

### 1. **API Key Protection**
| Control | Implementation |
|---------|-----------------|
| Storage (Phase 1) | Amplify API route environment variable (build-time) |
| Storage (Phase 2) | Lambda worker environment variable |
| Access | Server-side only (Amplify & Lambda) |
| Visibility | Never logged, never in response body |
| Rotation | Update via Amplify console or Lambda config |
| Audit | CloudWatch logs (without key values) |

### 2. **Two-Phase Architecture**
| Phase | Synchronous/Async | Key Storage | Purpose |
|-------|-------------------|-------------|---------|
| Phase 1 | Synchronous | Amplify API route env | Quick summary (6 subheadings) |
| Phase 2 | Asynchronous (SQS) | Lambda worker env | Detailed analysis (11 sections) |

### 3. **Data Flow Security**
| Stage | Security Measure |
|-------|------------------|
| Client → Amplify | HTTPS encrypted, no API key sent |
| Amplify → Gemini | HTTPS, key in query param (server-side only) |
| Gemini → Amplify | Encrypted response, key not visible |
| Amplify → Client | HTTPS encrypted, key NOT included |
| Amplify → SQS | Message in queue (no key exposure) |
| SQS → Lambda Worker | Event trigger (key in env var) |
| Lambda → Gemini | HTTPS, key in query param (server-side only) |
| Lambda → Database | Results stored with job metadata |

### 4. **Request Validation**
| Check | Implementation |
|-------|-----------------|
| Phase validation | Ensure phase = 'quick-summary' or 'detailed-analysis' |
| Transcript length | Validate transcript exists and has content |
| Topic validation | Ensure topic parameter provided |
| Subheadings format | Validate array of { title, description } objects |
| Token limits | Hard-coded maxOutputTokens prevents runaway costs |

---

## Code References

### Phase 1: Quick Summary (Amplify API Route)
**File:** `/pages/api/generate-case-structure.js`

```javascript
// Line 128: Request entry point
export default async function handler(req, res) {
  const { phase, transcript, topic, editedSubheadings, audience, aiFirstPrompt } = req.body;

  // Read API key at request time (not module load time)
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

  if (phase === 'quick-summary') {
    // Lines 155-160: Call Gemini directly
    if (GEMINI_API_KEY) {
      return await handleQuickSummary(res, GEMINI_API_KEY, transcript, topic, audience);
    }
  }
}

// Lines 247-280: Build and send quick summary request
async function handleQuickSummary(res, apiKey, transcript, topic, audience = '') {
  const prompt = `You are an expert surgical educator...`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 3000,
        },
      }),
    }
  );

  // Parse and return JSON response
  const data = await response.json();
  const content = data.candidates[0].content.parts[0].text;
  // ... parse JSON and return to client
}
```

### Phase 2: Detailed Analysis (SQS Worker)
**File:** `/vfp-analysis-worker/index.js`

```javascript
// Line 1: Get API key from Lambda environment
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// Lines 4-50: SQS event handler
exports.handler = async (event) => {
  for (const record of event.Records) {
    const message = JSON.parse(record.body);
    const { jobId, transcript, topic, editedSubheadings, analysisType } = message;

    // Update job status to "processing"
    await updateJobStatus(jobId, 'processing');

    try {
      // Line 52: Call Gemini API
      const analysis = await callGeminiAPI(transcript, topic, editedSubheadings, analysisType);

      // Save results with job metadata
      await updateJobStatus(jobId, 'completed', analysis);
    } catch (err) {
      await updateJobStatus(jobId, 'failed', null, err.message);
    }
  }
};

// Lines 108-200: Detailed Gemini API call
async function callGeminiAPI(transcript, topic, editedSubheadings, analysisType) {
  if (!GEMINI_API_KEY) {
    throw new Error('Missing GEMINI_API_KEY environment variable');
  }

  // Build prompt with user-edited subheadings
  let prompt;
  if (analysisType === 'detailed-analysis' && editedSubheadings.length > 0) {
    const subheadingsFormatted = editedSubheadings
      .map((sh, idx) => `${idx + 1}. ${sh.title} - ${sh.description}`)
      .join('\n');
    
    prompt = `You are an expert educator and knowledge curator. Analyze this topic: "${topic}"

The following are the key educational areas to focus on (user-defined):
${subheadingsFormatted}

Analyze the following transcript in comprehensive detail...`;
  }

  // Line 180: Send to Gemini
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 60000,
        },
      }),
    }
  );

  // Parse response and return
  const data = await response.json();
  const content = data.candidates[0].content.parts[0].text;
  return JSON.parse(content);
}
```

---

## Best Practices Implemented

✅ **Never expose API keys to client**
- Key stored in server environment (Amplify build-time or Lambda runtime)
- Client never receives or sees the key
- Key never appears in response bodies

✅ **HTTPS encryption throughout**
- Client ↔ Amplify: HTTPS
- Amplify ↔ Gemini: HTTPS with key in URL
- Lambda ↔ Gemini: HTTPS with key in URL
- All data encrypted in transit

✅ **Two-phase design for cost efficiency**
- Phase 1: Quick & synchronous (3000 tokens max) - ~$0.001
- Phase 2: Detailed & asynchronous (60000 tokens max) - ~$0.02
- Allows users to edit subheadings before detailed analysis

✅ **Request validation**
- Validate phase parameter
- Validate transcript content
- Validate subheadings array format
- Hard-coded token limits prevent cost overruns

✅ **Proper error handling**
- Errors don't expose API key
- Client receives user-friendly messages
- Worker logs include jobId for debugging (without key)

✅ **Scalable asynchronous processing**
- Phase 2 uses SQS for reliable job queuing
- Worker Lambda handles processing independently
- Client polls for status (no blocking connections)

---

## Cost Management

| Phase | Tokens | Est. Cost/Call | Optimization |
|-------|--------|---|---|
| Phase 1 | 3,000 (max) | ~$0.001 | Synchronous, limited scope |
| Phase 2 | 60,000 (max) | ~$0.02 | Asynchronous, background processing |
| Monthly (100 analyses) | - | ~$3 | Efficient token usage |

---

## Testing Checklist

- [ ] Phase 1: Submit transcript → receives 6 subheadings
- [ ] Phase 1: Response time < 10 seconds
- [ ] Phase 1: Subheadings editable in UI
- [ ] Phase 2: Submit edited subheadings → job queued
- [ ] Phase 2: Poll status → returns "processing"
- [ ] Phase 2: Detailed analysis receives all 11 sections
- [ ] Phase 2: Response time < 2 minutes
- [ ] Browser dev tools → no API key visible in requests
- [ ] Lambda logs → verify API key not logged
- [ ] Cost monitoring → Phase 2 completes within token budget

---

## Summary

**Gemini API is called securely through a two-phase server-side architecture:**

1. **Phase 1 (Quick Summary)** - Synchronous Amplify API route
   - Generates 6 subheadings from transcript
   - API key in Amplify environment
   - Returns immediately to client

2. **Phase 2 (Detailed Analysis)** - Asynchronous SQS Worker
   - Generates comprehensive 11-section analysis
   - Uses user-edited subheadings from Phase 1
   - API key in Lambda environment
   - Results stored and polled by client

**Both phases keep the API key server-side only, use HTTPS for all communication, and implement proper error handling without exposing sensitive data.**
