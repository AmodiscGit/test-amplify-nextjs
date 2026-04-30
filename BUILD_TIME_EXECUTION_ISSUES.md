# Build-Time Execution Issues Analysis for vfp-gen

**Analysis Date:** April 30, 2026  
**Purpose:** Identify code patterns that execute at build time and could cause manifest generation failures during Amplify deployment

---

## Executive Summary

The vfp-gen Next.js application contains multiple patterns that could execute at build time, potentially causing the manifest generation process to fail:

1. **Module-level environment variable access** in API routes
2. **Module-level AWS client initialization** before handler functions
3. **Module-level logging** at import time
4. **Missing guard clauses** for `process` object checks
5. **Dynamic API endpoint resolution** at module level

These patterns are designed for API route execution but get executed during the build phase when Next.js loads all route files.

---

## 1. API Routes with Module-Level Environment Variable Access

### Issue: Environment variables accessed before request handler

When Next.js builds, it loads all route files to generate the build manifest. Environment variables accessed at module level (outside of handler functions) may not be available during build time.

#### Finding 1.1: [pages/api/generate-case-structure.js](pages/api/generate-case-structure.js#L15-L40)

**Lines 15-40:** Module-level environment variable access and logging

```javascript
const LAMBDA_API_ENDPOINT = (() => {
  let endpoint = process.env.NEXT_PUBLIC_API_ENDPOINT || 
                   process.env.LAMBDA_ENDPOINT || 
                   'https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod';
  
  // Remove trailing slash
  endpoint = endpoint.replace(/\/$/, '');
  
  // Ensure /prod stage is included
  if (!endpoint.includes('/prod')) {
    endpoint = endpoint + '/prod';
  }
  
  return endpoint;
})();

// Vertex AI Configuration - MODULE LEVEL
const VERTEX_AI_REGION = process.env.VERTEX_AI_REGION || 'us-central1';
const VERTEX_AI_MODEL = process.env.VERTEX_AI_MODEL || 'gemini-2.5-flash';

// ⚠️ CRITICAL: Module-level logging executed during build
console.log('[API-INIT] generate-case-structure.js module loading...');
console.log('[API-INIT] NODE_ENV:', process.env.NODE_ENV);
console.log('[API-INIT] GOOGLE_CLOUD_CREDENTIALS:', process.env.GOOGLE_CLOUD_CREDENTIALS ? '✓ Loaded' : '✗ NOT SET');
console.log('[API-INIT] VERTEX_AI_REGION:', process.env.VERTEX_AI_REGION || 'NOT SET');
console.log('[API-INIT] VERTEX_AI_MODEL:', process.env.VERTEX_AI_MODEL || 'NOT SET');
console.log('[API-INIT] NEXT_PUBLIC_API_ENDPOINT env:', process.env.NEXT_PUBLIC_API_ENDPOINT || '⚠️ NOT SET - using default');
console.log('[API-INIT] LAMBDA_API_ENDPOINT resolved to:', LAMBDA_API_ENDPOINT);
console.log('[API-INIT] ✅ Migrated to Vertex AI API with OAuth2 authentication');
```

**Impact:** 
- Executed during build when files are loaded
- Logs at build time (verbose build output)
- If environment variables are undefined, could cause issues
- CRITICAL: Line 36-40 logging happens at module load time

---

#### Finding 1.2: [pages/api/analyze-transcript.js](pages/api/analyze-transcript.js#L11-L12)

**Lines 11-12:** Module-level Vertex AI configuration

```javascript
const VERTEX_AI_REGION = process.env.VERTEX_AI_REGION || 'us-central1';
const VERTEX_AI_MODEL = process.env.VERTEX_AI_MODEL || 'gemini-2.5-flash';
```

**Impact:** Constants resolve at module load time (build time)

---

#### Finding 1.3: [pages/api/generate-teaching-structure.js](pages/api/generate-teaching-structure.js#L11-L12)

**Lines 11-12:** Module-level Vertex AI configuration (duplicate pattern)

```javascript
const VERTEX_AI_REGION = process.env.VERTEX_AI_REGION || 'us-central1';
const VERTEX_AI_MODEL = process.env.VERTEX_AI_MODEL || 'gemini-2.5-flash';
```

**Impact:** Same as above

---

#### Finding 1.4: [pages/api/transcribe.js](pages/api/transcribe.js#L22)

**Line 22:** Environment variable access inside handler (✅ Good pattern)

```javascript
const apiKey = process.env.ASSEMBLYAI_API_KEY;
if (!apiKey) {
  console.error('AssemblyAI API key not configured');
  return res.status(500).json({ error: 'AssemblyAI API key not configured' });
}
```

**Status:** ✅ SAFE - Inside async handler function

---

### 2. Module-Level AWS Client Initialization

### Issue: AWS clients instantiated at module level with process.env credentials

#### Finding 2.1: [pages/api/send-creator-email.js](pages/api/send-creator-email.js#L14-L19)

**Lines 14-19:** ⚠️ CRITICAL: SES client initialized at module level

```javascript
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';

const sesClient = new SESClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});
```

**Impact:**
- **CRITICAL:** Executed during build time
- If AWS credentials env vars are not set, SESClient initialization may fail
- AWS SDK v3 may throw errors if credentials are missing during initialization
- The handler function that uses this client won't execute until runtime, but the client is created at module load time

**Recommendation:** Move client initialization into the handler function or use lazy initialization

---

#### Finding 2.2: [pages/api/analysis-job-status.js](pages/api/analysis-job-status.js#L16-L34)

**Lines 16-34:** DynamoDB client at module level with environment variables

```javascript
const { DynamoDBClient, GetItemCommand } = require('@aws-sdk/client-dynamodb');
const { unmarshall } = require('@aws-sdk/util-dynamodb');

// ... later in file at module level

const dynamoClient = new DynamoDBClient({ region: process.env.AWS_REGION || 'eu-west-3' });
```

**Impact:** Same as SES client - initialized at module load time

---

### 3. Module-Level Service Account Initialization

#### Finding 3.1: [src/utils/vertexAiAuth.js](src/utils/vertexAiAuth.js#L1-L50)

**Lines 5-50:** Module-level auth client with credentials from environment variables

```javascript
import { GoogleAuth } from 'google-auth-library';

let authClient = null;

function initializeAuth() {
  if (authClient) {
    return authClient;
  }

  // Parse service account JSON from environment variable
  const serviceAccountJson = process.env.GOOGLE_CLOUD_CREDENTIALS;
  
  console.log('[VertexAI Auth] initializeAuth() called');
  console.log('[VertexAI Auth] GOOGLE_CLOUD_CREDENTIALS present:', serviceAccountJson ? 'YES' : 'NO');
  console.log('[VertexAI Auth] GOOGLE_CLOUD_CREDENTIALS length:', serviceAccountJson ? serviceAccountJson.length : 0);
  
  if (!serviceAccountJson) {
    const errorMsg = 'GOOGLE_CLOUD_CREDENTIALS environment variable is not set. ' +
      'Please provide service account JSON.';
    console.error('[VertexAI Auth] ' + errorMsg);
    throw new Error(errorMsg);
  }

  let credentials;
  try {
    credentials = JSON.parse(serviceAccountJson);
    console.log('[VertexAI Auth] Service account JSON parsed successfully');
    console.log('[VertexAI Auth] Project ID:', credentials.project_id);
    console.log('[VertexAI Auth] Client email:', credentials.client_email);
  } catch (err) {
    const errorMsg = `Failed to parse GOOGLE_CLOUD_CREDENTIALS: ${err.message}`;
    console.error('[VertexAI Auth] ' + errorMsg);
    throw new Error(errorMsg);
  }

  authClient = new GoogleAuth({
    credentials,
    scopes: [
      'https://www.googleapis.com/auth/cloud-platform',
      'https://www.googleapis.com/auth/generative-language',
    ],
```

**Impact:**
- The function itself is lazy-initialized (good pattern)
- ❌ **BUT:** This module is imported by API routes [pages/api/generate-case-structure.js](pages/api/generate-case-structure.js#L10), [pages/api/analyze-transcript.js](pages/api/analyze-transcript.js#L8), [pages/api/generate-teaching-structure.js](pages/api/generate-teaching-structure.js#L8)
- During build, just importing this module is safe
- ⚠️ **However:** If `getVertexAiAccessToken()` is called at module load time anywhere, it will fail

---

### 4. Client-Side Components with Environment Variable Access

#### Finding 4.1: [pages/app/PromptMaker.js](pages/app/PromptMaker.js#L58)

**Line 58:** Module-level environment variable access in client component

```javascript
const envRoles = (process.env.NEXT_PUBLIC_SUPER_ROLES || process.env.NEXT_PUBLIC_SUPER_ROLE || '')
```

**Status:** ✅ SAFE - Uses `NEXT_PUBLIC_*` variables (available at build time) and is in client component

**Similar findings:**
- [pages/app/PromptMaker.js#L273, L453, L454, L512, L513, L578, L579, L704, L705, L833, L834](pages/app/PromptMaker.js) - All use `NEXT_PUBLIC_*` prefix
- [pages/app/ASInput.js#L137, L211, L444, L445, L503, L504, L676, L882, L914](pages/app/ASInput.js) - All use `NEXT_PUBLIC_*` prefix

---

### 5. Configuration Files with Environment Variable Access

#### Finding 5.1: [src/config/ttsConfig.js](src/config/ttsConfig.js#L12)

**Line 12:** Module-level environment variable in config file

```javascript
export const TTS_CONFIG = {
  // Set to 'polly' for Amazon Polly (paid, more natural)
  // Set to 'web-speech' for native Web Speech API (free)
  PROVIDER: process.env.NEXT_PUBLIC_TTS_PROVIDER || 'web-speech',
```

**Status:** ✅ SAFE - Uses `NEXT_PUBLIC_*` variables (available at build time)

---

#### Finding 5.2: [next.config.js](next.config.js#L16)

**Line 16:** Module-level environment variable access in Next.js config

```javascript
...(() => {
    console.log('🔧 Next.js Config: NODE_ENV =', process.env.NODE_ENV);
    return {};
  })(),
```

**Impact:** 
- ✅ SAFE - This is expected in `next.config.js`
- Logs at build time (expected behavior)
- Uses standard `NODE_ENV` which is always available

---

### 6. Module-Level Logging and Side Effects

#### Finding 6.1: [src/utils/vertexAiAuth.js](src/utils/vertexAiAuth.js#L20-L30)

Logging inside the `initializeAuth()` function (not at module level, only executes if function is called)

```javascript
console.log('[VertexAI Auth] initializeAuth() called');
console.log('[VertexAI Auth] GOOGLE_CLOUD_CREDENTIALS present:', serviceAccountJson ? 'YES' : 'NO');
console.log('[VertexAI Auth] GOOGLE_CLOUD_CREDENTIALS length:', serviceAccountJson ? serviceAccountJson.length : 0);
```

**Status:** ✅ SAFE - Only logs if function is explicitly called at runtime

---

#### Finding 6.2: [pages/app/PromptMaker.js](pages/app/PromptMaker.js#L22) and [pages/app/ASInput.js](pages/app/ASInput.js#L100)

**Status:** ✅ SAFE - Wrapped in `'use client'` directive and use React hooks (only execute on client)

---

### 7. Amplify Build Configuration

#### Finding 7.1: [amplify.yml](amplify.yml)

**Lines 1-30:** Build manifest creation

```yaml
version: 1
applications:
  - appRoot: vfp-gen
    frontend:
      phases:
        preBuild:
          commands:
            - npm install
        build:
          commands:
            - pwd && echo "Current directory" && ls -la
            - npm run build
            - echo "Build completed, checking .next directory..."
            - ls -la .next | head -10
            - echo "Creating manifest..."
            - echo "{\"version\": 2, \"framework\": \"Next.js\", \"imageOptimizationFrom\": \"source\"}" > .next/deploy-manifest.json
```

**Key Lines:** 16-19
- Manifest is created AFTER `npm run build` completes
- If build fails due to module loading errors, manifest creation never happens
- **The build must complete successfully for manifest to be generated**

---

## Summary of Critical Issues

### 🔴 CRITICAL - High Risk Issues

| File | Line(s) | Issue | Impact |
|------|---------|-------|--------|
| [pages/api/send-creator-email.js](pages/api/send-creator-email.js#L14) | 14-19 | SESClient initialized at module level with process.env credentials | **Build-time initialization failure if AWS_* env vars missing** |
| [pages/api/analysis-job-status.js](pages/api/analysis-job-status.js#L34) | 34 | DynamoDBClient initialized at module level with process.env | **Build-time initialization failure if AWS_REGION missing** |
| [pages/api/generate-case-structure.js](pages/api/generate-case-structure.js#L36-L40) | 36-40 | Module-level console.log statements accessing process.env | **Verbose build logs; console logging at build time** |

### 🟡 MEDIUM - Medium Risk Issues

| File | Line(s) | Issue | Impact |
|------|---------|-------|--------|
| [pages/api/generate-case-structure.js](pages/api/generate-case-structure.js#L15-L24) | 15-24 | Lambda endpoint resolved at module level | **Hard-coded endpoint may not match deployment environment** |
| [pages/api/generate-case-structure.js](pages/api/generate-case-structure.js#L31-L32) | 31-32 | Vertex AI config constants at module level | **No flexibility for runtime configuration** |
| [pages/api/analyze-transcript.js](pages/api/analyze-transcript.js#L11-L12) | 11-12 | Vertex AI config constants at module level | **No flexibility for runtime configuration** |
| [pages/api/generate-teaching-structure.js](pages/api/generate-teaching-structure.js#L11-L12) | 11-12 | Vertex AI config constants at module level | **No flexibility for runtime configuration** |

### 🟢 LOW - Safe Patterns

| File | Pattern | Status |
|------|---------|--------|
| [pages/api/transcribe.js](pages/api/transcribe.js#L22) | Environment variable inside async handler | ✅ Safe |
| [pages/app/PromptMaker.js](pages/app/PromptMaker.js#L58) | NEXT_PUBLIC_* variables in client component | ✅ Safe |
| [next.config.js](next.config.js#L16) | process.env in next.config.js | ✅ Expected |
| [src/utils/vertexAiAuth.js](src/utils/vertexAiAuth.js#L20) | Logging inside lazy-init function | ✅ Safe |

---

## Manifest Generation Impact

### Why Manifest Generation Fails

1. **Build Phase Execution:**
   ```
   npm run build
   → Next.js loads all route files
   → Module-level code executes
   → AWS clients attempt initialization
   → Environment variables may not be set
   → Initialization fails or throws errors
   → Build process terminates
   ```

2. **Missing Manifest:**
   ```
   If build fails:
   amplify.yml line 18: npm run build ❌ FAILS
   amplify.yml line 20-21: manifest creation ⏸️ SKIPPED
   Deployment fails because .next/deploy-manifest.json doesn't exist
   ```

---

## Recommended Fixes

### Fix 1: Move AWS Client Initialization into Handlers

**File:** [pages/api/send-creator-email.js](pages/api/send-creator-email.js)

**Before:**
```javascript
const sesClient = new SESClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

export default async function handler(req, res) {
  // use sesClient
}
```

**After:**
```javascript
let sesClient = null;

function getSESClient() {
  if (!sesClient) {
    sesClient = new SESClient({
      region: process.env.AWS_REGION || 'us-east-1',
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });
  }
  return sesClient;
}

export default async function handler(req, res) {
  try {
    const client = getSESClient();
    // use client
  } catch (error) {
    console.error('Failed to initialize SES client:', error);
    return res.status(500).json({ error: 'Service initialization failed' });
  }
}
```

---

### Fix 2: Remove Module-Level Logging from API Routes

**File:** [pages/api/generate-case-structure.js](pages/api/generate-case-structure.js#L36-L40)

**Before:**
```javascript
// Log at module load time
console.log('[API-INIT] generate-case-structure.js module loading...');
console.log('[API-INIT] NODE_ENV:', process.env.NODE_ENV);
// ... more logging
```

**After:**
```javascript
// Move logging into handler function
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  
  console.log('[API] generate-case-structure request received');
  console.log('[API] NODE_ENV:', process.env.NODE_ENV);
  // ... rest of handler
}
```

---

### Fix 3: Use Lazy-Loaded Constants

**File:** [pages/api/generate-case-structure.js](pages/api/generate-case-structure.js#L31-L32)

**Before:**
```javascript
const VERTEX_AI_REGION = process.env.VERTEX_AI_REGION || 'us-central1';
const VERTEX_AI_MODEL = process.env.VERTEX_AI_MODEL || 'gemini-2.5-flash';

export default async function handler(req, res) {
  // use constants
}
```

**After:**
```javascript
function getVertexAiConfig() {
  return {
    region: process.env.VERTEX_AI_REGION || 'us-central1',
    model: process.env.VERTEX_AI_MODEL || 'gemini-2.5-flash',
  };
}

export default async function handler(req, res) {
  const config = getVertexAiConfig();
  // use config.region, config.model
}
```

---

### Fix 4: Guard API Endpoint Resolution

**File:** [pages/api/generate-case-structure.js](pages/api/generate-case-structure.js#L15-L24)

**Before:**
```javascript
const LAMBDA_API_ENDPOINT = (() => {
  let endpoint = process.env.NEXT_PUBLIC_API_ENDPOINT || 
                   process.env.LAMBDA_ENDPOINT || 
                   'https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod';
  // ... processing
  return endpoint;
})();
```

**After:**
```javascript
function getLambdaEndpoint() {
  if (typeof process !== 'undefined' && process.env) {
    let endpoint = process.env.NEXT_PUBLIC_API_ENDPOINT || 
                     process.env.LAMBDA_ENDPOINT || 
                     'https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod';
    endpoint = endpoint.replace(/\/$/, '');
    if (!endpoint.includes('/prod')) {
      endpoint = endpoint + '/prod';
    }
    return endpoint;
  }
  return 'https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod';
}

export default async function handler(req, res) {
  const endpoint = getLambdaEndpoint();
  // use endpoint
}
```

---

## Testing Checklist

Before deploying:

- [ ] Run `npm run build` locally and verify it completes without errors
- [ ] Check that `.next/deploy-manifest.json` is created after build
- [ ] Verify no AWS client initialization errors in build output
- [ ] Test API routes in development mode (`npm run dev`)
- [ ] Verify environment variables are correctly passed at build time
- [ ] Check Amplify build logs for SES/DynamoDB client initialization errors
- [ ] Confirm `.next/` directory contains all required files before deployment

---

## Environment Variables Required During Build

**During Next.js Build (`npm run build`):**
- ✅ `NEXT_PUBLIC_*` variables (must be present)
- ❌ `AWS_*` variables (typically not available during build)
- ❌ `GOOGLE_CLOUD_CREDENTIALS` (sensitive, not usually in build environment)

**At Runtime (in Lambda):**
- ✅ All of the above
- ✅ `ASSEMBLYAI_API_KEY`
- ✅ `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`
- ✅ `GOOGLE_CLOUD_CREDENTIALS`

---

## Related Files

- Build Configuration: [amplify.yml](amplify.yml)
- Next.js Config: [next.config.js](next.config.js)
- API Routes: [pages/api/](pages/api/)
- Auth Utils: [src/utils/vertexAiAuth.js](src/utils/vertexAiAuth.js)

