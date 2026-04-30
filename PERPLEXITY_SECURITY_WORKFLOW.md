# Perplexity API Security Workflow

## Overview
Perplexity API is called securely through a **Lambda proxy pattern** with client-side caching to minimize costs and protect the API key.

---

## Security Architecture

### API Key Storage
- **Location:** AWS Lambda environment variable (`PERPLEXITY_API_KEY`)
- **Lambda Function:** `vfp-api-lambda`
- **Access:** Server-side only, never exposed to client
- **Management:** AWS Secrets Manager → Lambda environment variables

### Call Flow (Secure)

```
┌─────────────────────────────────────────────────────────────────────┐
│ 1. CLIENT-SIDE: Check Cache (amochat.js)                            │
├─────────────────────────────────────────────────────────────────────┤
│ - Query normalized to lowercase                                      │
│ - Checked against localStorage ('amochat_responseCache')             │
│ - Cache key: user input text                                         │
│                                                                      │
│ If CACHE HIT: Return cached response immediately ✅                 │
│ If CACHE MISS: Continue to step 2                                   │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 2. CLIENT → LAMBDA (Secure HTTPS)                                    │
├─────────────────────────────────────────────────────────────────────┤
│ POST https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod/perplexity
│                                                                      │
│ Request body:                                                        │
│ {                                                                    │
│   "model": "sonar",                                                  │
│   "messages": [                                                      │
│     { "role": "system", "content": "system prompt..." },             │
│     { "role": "user", "content": "user query" }                      │
│   ]                                                                  │
│ }                                                                    │
│                                                                      │
│ ✅ API key NOT sent to client                                       │
│ ✅ User message NOT sent to Perplexity directly                      │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 3. LAMBDA: Handle Perplexity Request (vfp-api-lambda/index.js)      │
├─────────────────────────────────────────────────────────────────────┤
│ - Receive request from client                                       │
│ - Retrieve PERPLEXITY_API_KEY from process.env                      │
│ - Validate request body                                             │
│ - Add Authorization header with API key                             │
│                                                                      │
│ POST https://api.perplexity.ai/chat/completions                     │
│ Headers: {                                                          │
│   'Content-Type': 'application/json',                               │
│   'Authorization': `Bearer ${PERPLEXITY_API_KEY}`  ← SECURE        │
│ }                                                                    │
│ Body: request from client                                           │
│                                                                      │
│ ✅ API key stays on Lambda server                                   │
│ ✅ Never transmitted to client or publicly visible                  │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 4. LAMBDA → PERPLEXITY (Secure HTTPS)                                │
├─────────────────────────────────────────────────────────────────────┤
│ Lambda authenticates with Perplexity using API key                  │
│ Receives response containing:                                       │
│ - AI generated content                                              │
│ - Citations (if enabled)                                            │
│ - Response metadata                                                 │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 5. LAMBDA → CLIENT (Secure HTTPS)                                    │
├─────────────────────────────────────────────────────────────────────┤
│ Return Perplexity response to client                                │
│ HTTP status: response.status                                        │
│ Body: Perplexity JSON response                                      │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 6. CLIENT: Cache & Display                                           │
├─────────────────────────────────────────────────────────────────────┤
│ - Parse response in amochat.js                                      │
│ - Extract: text content + citations                                 │
│ - Save to localStorage cache:                                       │
│   {                                                                  │
│     text: "response content",                                        │
│     citations: [...]                                                │
│   }                                                                  │
│ - Display message with citations to user                            │
│ - Next identical query uses cache (no API call) ✅                  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Security Controls

### 1. **API Key Protection**
| Control | Implementation |
|---------|-----------------|
| Storage | AWS Lambda environment variable |
| Access | Server-side only (Lambda) |
| Visibility | Never logged or exposed in responses |
| Rotation | Update via AWS Lambda configuration |
| Audit | CloudWatch logs (without key values) |

### 2. **CORS & Network Security**
| Control | Implementation |
|---------|-----------------|
| Client Origin | Lambda returns CORS headers for allowed origins |
| Allowed Origins | Configured in vfp-api-lambda environment |
| Endpoint | HTTPS only (no HTTP) |
| Authentication | None required for Lambda endpoint (trust via CORS) |

### 3. **Caching Strategy**
| Benefit | How It Works |
|---------|-------------|
| Cost Reduction | Duplicate queries return cached response |
| Performance | Instant response for cached queries |
| Privacy | User queries stored locally (not on server) |
| Transparency | "Previous response" label shown when cached |

### 4. **Data Flow Security**
| Stage | Security Measure |
|-------|------------------|
| Client → Lambda | HTTPS encrypted, no API key sent |
| Lambda | Uses environment variable (not URL/header exposed) |
| Lambda → Perplexity | HTTPS encrypted with Authorization header |
| Perplexity → Lambda | Encrypted response, API key not visible |
| Lambda → Client | HTTPS encrypted, API key NOT included |

---

## Code References

### Client Implementation (amochat.js)
```javascript
// Line 129: Call Lambda proxy (NOT direct Perplexity)
const apiGatewayUrl = 'https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod/perplexity';
const response = await fetch(apiGatewayUrl, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    model: 'sonar',
    messages: apiMessages,
  }),
});

// Lines 27-44: Cache implementation
const loadCacheFromStorage = () => {
  const storedCache = localStorage.getItem('amochat_responseCache');
  if (storedCache) {
    cache.current = new Map(JSON.parse(storedCache));
  }
};

const saveCacheToStorage = () => {
  const cacheEntries = Array.from(cache.current.entries());
  localStorage.setItem('amochat_responseCache', JSON.stringify(cacheEntries));
};

// Lines 101-115: Cache hit detection
if (cache.current.has(cacheKey)) {
  const cachedResponse = cache.current.get(cacheKey);
  // Return cached response without API call
  return;
}
```

### Lambda Implementation (vfp-api-lambda/index.js)
```javascript
// Line 2: Get API key from environment
const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY;

// Lines 65-67: Route to Perplexity handler
if (path.includes('/perplexity')) {
  return await handlePerplexity(body, headers);
}

// Lines 137-176: Handler function
async function handlePerplexity(body, headers) {
  if (!PERPLEXITY_API_KEY) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Missing PERPLEXITY_API_KEY environment variable' }),
    };
  }

  try {
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${PERPLEXITY_API_KEY}`,  // ← Key stays on server
      },
      body: JSON.stringify(body),
      timeout: 55000,
    });

    return {
      statusCode: response.status,
      headers,
      body: responseText,  // Only response body returned, not key
    };
  } catch (err) {
    // Error handling without exposing API key
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Perplexity proxy failed', details: err.message }),
    };
  }
}
```

---

## Deleted Files

- ✅ **Removed:** `/pages/api/perplexity.js`
  - **Reason:** Redundant Amplify API route that exposed unnecessary attack surface
  - **Status:** Replaced by Lambda proxy which is more secure and centralized
  - **Impact:** No functional change - Lambda proxy remains the sole entry point

---

## Best Practices Implemented

✅ **Never expose API keys to client**
- Key stored in Lambda environment, accessed server-side only
- Client communicates through Lambda proxy endpoint

✅ **HTTPS encryption throughout**
- Client ↔ Lambda: HTTPS
- Lambda ↔ Perplexity: HTTPS
- All data encrypted in transit

✅ **Client-side caching reduces costs**
- Duplicate queries skip API call entirely
- Cache stored in localStorage (user's browser)
- User can clear cache manually

✅ **Minimize secret surface area**
- Single Lambda function manages Perplexity integration
- No duplicate/redundant endpoints
- Centralized secret management

✅ **Proper error handling**
- Errors don't expose API key
- Client receives user-friendly messages
- Server logs for debugging (without sensitive data)

---

## Testing Checklist

- [ ] Chat message sent → cached after first response
- [ ] Same message asked again → uses cache (instant response)
- [ ] Different message → makes new API call
- [ ] Clear chat → cache cleared
- [ ] Refresh page → cache persists from localStorage
- [ ] Browser dev tools → no API key visible in requests/responses
- [ ] Lambda logs → verify API key not logged

---

## Summary

**Perplexity API is called securely through a Lambda proxy pattern:**
1. Client sends query to Lambda (via HTTPS)
2. Lambda retrieves API key from environment (server-side only)
3. Lambda forwards request to Perplexity with Authorization header
4. Lambda returns response to client (API key not included)
5. Client caches response to reduce costs

**The removed `/pages/api/perplexity.js` was redundant and created unnecessary security exposure. The Lambda proxy is the single, secure entry point for all Perplexity API calls.**
