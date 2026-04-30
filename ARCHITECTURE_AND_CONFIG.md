# VFP Studio Architecture & Configuration Guide

## System Overview

VFP Studio uses a **hybrid synchronous + async architecture** with AWS Lambda, SQS, and S3:
- **Frontend → Transcription → Analysis** runs **serially** (transcription must complete before analysis)
- **Analysis result → Batch save to DB + S3 uploads** runs in **parallel** (all files upload simultaneously)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    Frontend (Next.js 15.1.6)                                │
│              (VFP-STUDIO/vfp-gen on AWS Amplify)                           │
│                                                                             │
│  User uploads audio/video → All files queued in Redux (pending state)      │
│  User clicks "Analyze" → SEQUENTIAL FLOW BEGINS:                          │
└──────────────────────┬──────────────────────────────────────────────────────┘
                       │
          ┌────────────▼──────────────┐
          │   ① TRANSCRIPTION (SERIAL) │
          │    /queue-transcription    │
          │   SQS → AssemblyAI         │
          │   Polls for result         │
          │   Returns: Transcript Text │
          └────────────┬──────────────┘
                       │ (WAITS for completion)
          ┌────────────▼──────────────┐
          │  ② ANALYSIS (SERIAL)      │
          │   /queue-analysis         │
          │   SQS → Gemini API        │
          │   Polls for result        │
          │   Returns: MCQ, Quickfire │
          └────────────┬──────────────┘
                       │ (WAITS for completion)
          ┌────────────▼────────────────────────────────┐
          │ ③ BATCH SAVE (PARALLEL TO DB & S3)        │
          │                                             │
          │  ┌──────────────────┐  ┌──────────────────┐ │
          │  │ Save to S48 DB:  │  │ Upload to S3:    │ │
          │  │ ├─ Case object   │  │ ├─ Audio files   │ │
          │  │ ├─ Audio objects ├──┤  ├─ Video files   │ │
          │  │ ├─ Video steps   │  │  └─ Progress     │ │
          │  │ ├─ Transcripts   │  │     tracking     │ │
          │  │ ├─ AI outputs    │  │                  │ │
          │  │ ├─ MCQ objects   │  │                  │ │
          │  │ └─ Quickfire obj │  │                  │ │
          │  └──────────────────┘  └──────────────────┘ │
          │                                             │
          │  ✅ Subscriptions paused during save        │
          │  ✅ Files uploaded with progress tracking  │
          │  ✅ Deferred saves happen AFTER uploads    │
          └────────────┬────────────────────────────────┘
                       │
          ┌────────────▼──────────────────┐
          │  ④ REDIRECT TO home-vfp.js   │
          │   (Files already in S3/DB)   │
          └───────────────────────────────┘
```

### SQS Queues: SERIAL Processing (NOT Parallel)

**SQS Queue 1: Transcription Jobs** (eu-west-3)
- Message: Audio file S3 key + metadata
- Worker: `vfp-transcription-worker` → AssemblyAI → Updates `jobs/{jobId}/status.json` in S3
- Frontend polls: `/transcription-status/{jobId}` every 2 seconds (max 20 minutes)
- **BLOCKS**: Next queue (analysis) cannot start until this completes

**SQS Queue 2: Analysis Jobs** (eu-west-3)
- Message: Transcript text + case/user metadata
- Worker: `vfp-analysis-worker` → Gemini API → Updates `analysis/{jobId}/status.json` in S3
- Frontend polls: `/analysis-status/{jobId}` every 2 seconds
- **TRIGGERS**: Batch save ONLY after analysis succeeds

### Batch Save Stage: PARALLEL Processing

After analysis completes, the batch save runs operations in parallel:
- **Left side (DB)**: Creates objects in S48 database (immediate saves for prerequisites)
- **Right side (S3)**: Uploads all video + audio files simultaneously (with progress tracking)
- **Synchronization**: Subscriptions paused during entire sequence to prevent stale updates
- **Deferred saves**: Background saves execute 10 seconds after uploads confirm completion

This hybrid approach ensures:
✅ **Correct order**: Transcription → Analysis → DB + S3 uploads
✅ **Fast uploads**: Files upload in parallel to S3
✅ **Progress visibility**: User sees upload progress bar
✅ **Data integrity**: Objects created in DB before file uploads begin

## Deployment Architecture

| Component | Type | Location | Runtime | Timeout | Memory | Purpose |
|-----------|------|----------|---------|---------|--------|---------|
| **Main Lambda** | API Handler | `vfp-api-lambda/index.js` | Node.js 24.x | 900s | 1024MB | Routes `/queue-transcription`, `/queue-analysis`, `/transcription-status`, `/analysis-status` |
| **Transcription Worker** | SQS Consumer | `vfp-transcription-worker/index.js` | Node.js 24.x | 900s | 512MB | Consumes queue 1, calls AssemblyAI, polls result, updates S3 status |
| **Analysis Worker** | SQS Consumer | `vfp-analysis-worker/index.js` | Node.js 24.x | 900s | 512MB | Consumes queue 2, calls Gemini API, extracts MCQ/Quickfire, updates S3 status |
| **SQS Queue 1** | Messaging | AWS SQS (eu-west-3) | - | - | - | Holds transcription jobs (processes serially, one at a time) |
| **SQS Queue 2** | Messaging | AWS SQS (eu-west-3) | - | - | - | Holds analysis jobs (processes serially, one at a time) |
| **Job Status** | Storage | S3: `jobs/{jobId}/status.json` | - | - | - | Frontend polls this to track transcription progress |
| **Analysis Status** | Storage | S3: `analysis/{jobId}/status.json` | - | - | - | Frontend polls this to track analysis progress |
| **S48 DB** | Object Store | GraphQL API (on-premise) | - | - | - | Stores case, transcript, video step, MCQ, quickfire, AI output objects |

---

## Configuration Files & API Keys

### 1. **Gemini API Prompt** (Configurable)
**File:** `vfp-analysis-worker/index.js` (lines 53-103)

The prompt instructs Gemini to analyze surgical transcripts and extract:
- AI Overview
- Surgical Steps
- Anatomical Landmarks
- Instruments & Equipment
- Measurements & Technical Details
- Key Teaching Points
- Complication Risks & Precautions
- Q&A
- Tips & Tricks
- Summary
- Multiple Choice Questions (5-8)
- Quickfire Flashcards (8-10)

**To modify the prompt:**
1. Open `vfp-analysis-worker/index.js`
2. Navigate to the `callGeminiAPI()` function
3. Edit the `prompt` variable (lines 53-103)
4. Redeploy: 
   ```bash
   cd vfp-analysis-worker
   zip -r function.zip index.js node_modules/
   aws lambda update-function-code --function-name vfp-analysis-worker \
     --zip-file fileb://function.zip --region eu-west-3
   ```

### 2. **API Keys & Environment Variables**

#### Gemini API Key
- **Lambda:** `vfp-api-proxy` and `vfp-analysis-worker`
- **Environment Variable:** `GEMINI_API_KEY`
- **How to Update:**
  ```bash
  aws lambda update-function-configuration \
    --function-name vfp-analysis-worker \
    --environment Variables="{GEMINI_API_KEY=your-new-key,AWS_S3_BUCKET=vfp-studio-storage-prod}" \
    --region eu-west-3
  ```

#### AssemblyAI API Key
- **Lambda:** `vfp-transcription-worker`
- **Environment Variable:** `ASSEMBLYAI_API_KEY`
- **How to Update:**
  ```bash
  aws lambda update-function-configuration \
    --function-name vfp-transcription-worker \
    --environment Variables="{ASSEMBLYAI_API_KEY=your-new-key,AWS_S3_BUCKET=vfp-studio-storage-prod}" \
    --region eu-west-3
  ```

#### Perplexity API Key
- **Lambda:** `vfp-api-proxy`
- **Environment Variable:** `PERPLEXITY_API_KEY`
- **How to Update:**
  ```bash
  aws lambda update-function-configuration \
    --function-name vfp-api-proxy \
    --environment Variables="{PERPLEXITY_API_KEY=your-new-key,...}" \
    --region eu-west-3
  ```

---

## API Endpoints

### Async Transcription (NEW)

**Queue Job:**
```bash
POST /queue-transcription
Content-Type: application/json

{
  "s3Key": "public/{caseId}/AUDIO/{timestamp}-{filename}.mp3",
  "caseId": "case-uuid",
  "fileName": "filename.mp3",
  "fileType": "audio/mpeg"
}

Response:
{
  "success": true,
  "jobId": "uuid",
  "status": "queued"
}
```

**Check Status:**
```bash
GET /transcription-status/{jobId}

Response (processing):
{
  "jobId": "uuid",
  "status": "processing",
  "s3Key": "...",
  "caseId": "...",
  "fileName": "...",
  "createdAt": "2025-12-28T..."
}

Response (completed):
{
  "jobId": "uuid",
  "status": "completed",
  "text": "Full transcript text...",
  "completedAt": "2025-12-28T..."
}

Response (failed):
{
  "jobId": "uuid",
  "status": "failed",
  "error": "Error message",
  "completedAt": "2025-12-28T..."
}
```

### Async Analysis (NEW)

**Queue Job:**
```bash
POST /queue-analysis
Content-Type: application/json

{
  "transcript": "Full surgical transcript text...",
  "caseObjectId": "case-uuid",
  "userId": "user-uuid",
  "caseName": "Case Name"
}

Response:
{
  "success": true,
  "jobId": "uuid",
  "status": "queued"
}
```

**Check Status:**
```bash
GET /analysis-status/{jobId}

Response (processing):
{
  "jobId": "uuid",
  "status": "processing",
  "caseObjectId": "...",
  "userId": "...",
  "caseName": "...",
  "createdAt": "2025-12-28T..."
}

Response (completed):
{
  "jobId": "uuid",
  "status": "completed",
  "analysis": {
    "sections": [
      { "title": "AI Overview", "details": "..." },
      { "title": "Surgical Steps", "steps": [...] },
      ...
    ],
    "tokenLimitReached": false
  },
  "completedAt": "2025-12-28T..."
}
```

---

## File Structure

```
/Users/adgandhe/Documents/GitHub/

VFP/
  vfp-api-lambda/
    ├─ index.js                 (Main Lambda handler)
    ├─ package.json
    ├─ package-lock.json
    └─ node_modules/
  
  vfp-transcription-worker/
    ├─ index.js                 (Transcription worker)
    ├─ package.json
    └─ node_modules/
  
  vfp-analysis-worker/
    ├─ index.js                 (Analysis worker - CONFIGURABLE)
    ├─ package.json
    └─ node_modules/

VFP-STUDIO/vfp-gen/
  src/
    services/
      ├─ assemblyAIService.js    (Frontend async calls)
      └─ ... (other services)
```

---

## Key File Locations for Configuration

| Component | File | Lines | What to Change |
|-----------|------|-------|-----------------|
| **Gemini Prompt** | `vfp-analysis-worker/index.js` | 53-103 | Analysis instructions (sections, format, etc.) |
| **Transcription Flow** | `vfp-api-lambda/index.js` | 340-420 | Queue logic, SQS URL, bucket |
| **Frontend Polling** | `VFP-STUDIO/vfp-gen/src/services/assemblyAIService.js` | 241-281 | Poll interval (2s), max attempts (600) |
| **AWS Resources** | Various | - | SQS URLs, S3 bucket, region |

---

## How Processing Works (Serial Transcription → Serial Analysis → Parallel Save + Upload)

### STAGE 1: User Uploads Files (Frontend Only)

1. User uploads audio file (via file input or drag-drop)
2. Frontend transcribes audio via `/queue-transcription` endpoint:
   - Returns `jobId` immediately (1-2 seconds)
   - Frontend gets transcript text
3. User uploads video files (optional)
4. **All files stored in Redux `pendingObjects`** (frontend memory only)
5. User clicks "Analyze Transcript" button

### STAGE 2: Serial Transcription → Analysis

**Phase A: Transcription (SERIAL - blocks analysis)**
1. Frontend calls `/queue-transcription` (if audio not already transcribed)
   - Main Lambda sends message to `vfp-transcription-jobs` SQS
   - Saves `jobs/{jobId}/status.json` to S3 with `status="queued"`
   - Returns jobId immediately to frontend
2. Frontend immediately starts polling `/transcription-status/{jobId}` (every 2 seconds)
3. SQS triggers `vfp-transcription-worker` Lambda:
   - Reads audio file from S3 (via presigned URL)
   - Submits to AssemblyAI API
   - Polls AssemblyAI every 2 seconds (up to 20 minutes timeout)
   - Updates `jobs/{jobId}/status.json` with `status="processing"`
   - On completion: Updates status to `"completed"` + transcript text
   - Deletes message from SQS (important: prevents re-processing)
4. Frontend receives transcript text in `/transcription-status/{jobId}` response
5. **Frontend displays transcript** (user can review/edit)

**Phase B: Gemini Analysis (SERIAL - waits for transcription)**
1. Frontend calls `/queue-analysis` with full transcript:
   - Main Lambda sends message to `vfp-analysis-jobs` SQS
   - Saves `analysis/{jobId}/status.json` to S3 with `status="queued"`
   - Returns analysisJobId immediately to frontend
2. Frontend immediately starts polling `/analysis-status/{analysisJobId}` (every 2 seconds)
3. SQS triggers `vfp-analysis-worker` Lambda:
   - Receives transcript text from message
   - Calls Gemini API with prompt (extracts surgical steps, MCQ, quickfire, etc.)
   - Updates `analysis/{jobId}/status.json` with `status="processing"`
   - On completion: Updates status to `"completed"` + full analysis JSON
     - Analysis includes: sections, MCQ, Quickfire, token usage, etc.
   - Deletes message from SQS
4. Frontend receives analysis data in `/analysis-status/{analysisJobId}` response

### STAGE 3: Batch Save + Parallel File Uploads

**CRITICAL: This stage is BLOCKING (user cannot navigate away)**

Once analysis completes successfully:

1. **Pause subscriptions** (set `uploadInProgress=true` in Redux cache manager)
   - Prevents stale data from overwriting current state
   
2. **Database Saves (SEQUENTIAL but fast)**
   - Create real case object in S48 → Get real `caseObjectId`
   - Create transcript objects (reference audio file via `transcriptId`)
   - Create video step objects (reference video files via `stepId`)
   - Create AI outputs object (stores full analysis JSON)
   - Create MCQ objects (from Gemini analysis)
   - Create Quickfire objects (from Gemini analysis)
   - **All saved immediately** (non-deferred) - files depend on these IDs

3. **File Uploads (PARALLEL to S3)**
   - All audio files upload simultaneously with progress tracking
   - All video files upload simultaneously with progress tracking
   - Progress bar shows: `2/15 files uploaded (1.2GB / 3.5GB)`
   - Each file uploads with:
     - S3 presigned URL (max 15min, renewed automatically)
     - AWS SDK progress events
     - Multipart upload (handles network interruptions)
     - After S3 upload: Register file in `s48Files` table (GraphQL mutation)

4. **Deferred Saves (BACKGROUND - after uploads complete)**
   - 10 second delay ensures S3 + s48Files registrations complete
   - Save case object properties (case name, surgeon, etc.)
   - These are non-critical (metadata already accessible via `obId`)

5. **Resume Subscriptions**
   - Set `uploadInProgress=false`
   - Subscriptions re-activate
   - UI re-fetches current state from backend

6. **Redirect to home-vfp.js**
   - All files now in S3 + DB
   - User can immediately see results
   - Case is saved and ready for editing

---

## Data Flow: From Pending to Persisted

```
┌──────────────────┐
│ User uploads     │
│ audio/video      │
└────────┬─────────┘
         │
         ▼
┌─────────────────────────────┐
│ Redux pendingObjects        │
│ ├─ videoSteps: [...]        │
│ ├─ audioObjects: [...]      │
│ └─ tempCaseId: "uuid-xxx"   │
└────────┬────────────────────┘
         │
         ├─ (Audio upload) ──→ S3 bucket (no backend ref yet)
         │
         ├─ /queue-transcription ──→ SQS ──→ AssemblyAI
         │
         ├─ /queue-analysis ──→ SQS ──→ Gemini
         │
         ▼ (Analysis succeeds)
┌─────────────────────────────┐
│ batchSaveAllObjects()       │
│ ├─ Create Case → obId       │
│ ├─ Create Transcripts → obId│
│ ├─ Create Steps → obId      │
│ ├─ Create AI Outputs → obId │
│ └─ Create MCQ/Quickfire → ID│
└────────┬────────────────────┘
         │
         ├─────────────────────────┐
         │                         │
         ▼ (PARALLEL)              ▼ (PARALLEL)
    S3 Uploads              Register in s48Files
    ├─ Audio files          └─ gqlAPIAddFileToObject
    ├─ Video files              (links file to obId)
    └─ Progress tracking
         │                         │
         └─────────────────────────┘
                    │
                    ▼
         ┌─────────────────────┐
         │ Everything Persisted│
         │ ├─ Case in DB       │
         │ ├─ Files in S3      │
         │ ├─ Transcripts in DB│
         │ ├─ MCQ/Quickfire in │
         │ │   DB              │
         │ └─ AI Outputs in DB │
         └─────────────────────┘
```

---

## Troubleshooting Guide

### 🔴 Transcription Not Starting?

**Symptoms:** Frontend shows "processing..." but never completes

**Check 1: SQS Queue has messages**
```bash
aws sqs get-queue-attributes \
  --queue-url https://sqs.eu-west-3.amazonaws.com/333612100454/vfp-transcription-jobs \
  --attribute-names ApproximateNumberOfMessages \
  --region eu-west-3
```

**Check 2: Worker Lambda is running**
```bash
aws logs tail /aws/lambda/vfp-transcription-worker --follow --region eu-west-3
```

**Check 3: S3 status file exists**
```bash
aws s3 ls s3://vfp-studio-storage-prod/jobs/ --recursive --region eu-west-3
```

**Check 4: AssemblyAI connection**
- Verify `ASSEMBLYAI_API_KEY` is set in Lambda environment
- Check worker logs for AssemblyAI API errors

### 🔴 Analysis Not Starting?

**Symptoms:** Transcription completes, but analysis never starts

**Check 1: Analysis queue has messages**
```bash
aws sqs get-queue-attributes \
  --queue-url https://sqs.eu-west-3.amazonaws.com/333612100454/vfp-analysis-jobs \
  --attribute-names ApproximateNumberOfMessages \
  --region eu-west-3
```

**Check 2: Analysis worker logs**
```bash
aws logs tail /aws/lambda/vfp-analysis-worker --follow --region eu-west-3
```

**Check 3: Gemini API key**
- Verify `GEMINI_API_KEY` is set
- Check for quota/rate limit errors in logs

### 🔴 Files Not Uploading to S3?

**Symptoms:** Analysis completes, batch save succeeds, but files don't appear in S3

**Check 1: Presigned URL validity**
- Presigned URLs expire after 15 minutes
- Frontend should auto-renew if upload takes longer
- Check browser Network tab for 403/SignatureDoesNotMatch errors

**Check 2: S3 bucket permissions**
- Verify IAM role has `s3:PutObject` permission on bucket
- Check S3 bucket policy for CORS restrictions

**Check 3: File size limits**
- AWS API Gateway has 10MB request payload limit
- Files larger than 10MB should use multipart upload
- Check browser console for error messages

### 🔴 Batch Save Fails, But S3 Uploads Succeed?

**Symptoms:** "Upload complete" message but redirect doesn't happen

**Check 1: S48 database connection**
```bash
# Try GraphQL query directly
curl -X POST https://[s48-api-url]/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"query { __typename }"}'
```

**Check 2: Backend logs**
```bash
# Check object creation failures
aws logs tail /aws/lambda/vfp-api-proxy --follow --region eu-west-3
```

**Check 3: Redux state**
- Open browser DevTools
- Check Redux state in Application tab
- Verify `caseInfo.caseObjectId` is set after batch save

### 🟡 Subscription Conflicts During Upload?

**Symptoms:** Data appears to revert after file upload

**Root cause:** `uploadInProgress` flag not properly paused/resumed

**Fix:** Verify in geminiService.js:
```javascript
setUploadInProgress(true);  // Before batch save
// ... batch save + file uploads ...
setUploadInProgress(false); // After uploads complete
```

Check browser console for:
```
🔴 [UPLOAD SEQUENCE] Paused subscriptions for batch save + file uploads
🟢 [UPLOAD SEQUENCE] Resumed subscriptions
```

### 🟡 Deferred Saves Not Executing?

**Symptoms:** Case properties (surgeon, hospital) not saved

**Expected behavior:** 
- Deferred saves happen 10 seconds after file uploads
- Appears in logs as `[BACKGROUND] Now saving case object...`

**Check:** Browser console should show:
```
💾 === QUEUING 1 DEFERRED SAVES (execute after return) ===
[After 10s delay]
💾 [BACKGROUND] Starting deferred saves...
✅ [BACKGROUND] All deferred saves complete
```

If missing, check that `s48BatchSaveService.js` timeout is working correctly.

---

## Performance Monitoring

### Monitor Frontend → Lambda → SQS Flow

```bash
# Terminal 1: Watch SQS queue depth
watch -n 5 'aws sqs get-queue-attributes \
  --queue-url https://sqs.eu-west-3.amazonaws.com/333612100454/vfp-transcription-jobs \
  --attribute-names ApproximateNumberOfMessages \
  --region eu-west-3 | jq .Attributes.ApproximateNumberOfMessages'

# Terminal 2: Watch Lambda logs
aws logs tail /aws/lambda/vfp-transcription-worker --follow --region eu-west-3

# Terminal 3: Monitor S3 file count
watch -n 10 'aws s3 ls s3://vfp-studio-storage-prod/public/ \
  --recursive --region eu-west-3 | wc -l'
```

### Expected Timing

| Phase | Typical Duration | Max Duration |
|-------|------------------|--------------|
| Queue → SQS → Worker start | 1-3 seconds | 60 seconds |
| AssemblyAI transcription | 30 seconds - 20 minutes | 20 minutes |
| Gemini analysis | 10-30 seconds | 5 minutes |
| File uploads (per file) | 5-60 seconds (depends on size) | N/A (retryable) |
| Batch DB saves | <2 seconds | <5 seconds |
| Full flow (small file) | ~1 minute | 25 minutes |
| Full flow (large videos) | 5-30 minutes | 1 hour |

---

## Key Architectural Features

### ✅ Implemented: Delayed Save Pattern
- Files stored in Redux `pendingObjects` during user editing
- Files queued for upload AFTER Gemini analysis succeeds
- Prevents wasting S3 storage on incomplete/abandoned cases
- User can re-upload files before analysis without S3 clutter

### ✅ Implemented: Serial Analysis (Correct Order)
- Transcription MUST complete before analysis starts
- Analysis MUST complete before batch save begins
- Prevents downstream errors from incomplete data

### ✅ Implemented: Parallel File Uploads
- All video + audio files upload simultaneously
- Progress tracking shows per-file completion
- Multipart upload handles network interruptions
- Files registered in `s48Files` after S3 upload

### ✅ Implemented: Subscription Pause During Batch Operations
- Sets `uploadInProgress=true` before batch save
- Prevents subscription updates from overwriting in-progress saves
- Resumes subscriptions after uploads complete
- Prevents UI flicker and data inconsistencies

### ✅ Implemented: Deferred Background Saves
- Critical DB saves (case, transcripts, steps) happen immediately
- Non-critical saves (metadata) happen in background after uploads
- Improves perceived performance (user sees "complete" sooner)
- Ensures data is available even if background saves are delayed

---

## Redux State Structure

### caseInfo slice
```javascript
{
  case: 'Case name',
  surgeon: 'Surgeon name',
  hospital: 'Hospital name',
  procedureDate: '2025-01-08',
  participant: 'Participant ID',
  tempCaseId: 'uuid-before-save',    // Generated when user saves case
  caseObjectId: 'real-obId-after-analysis', // Set after batch save succeeds
  analysisId: 'ai-output-obId',
  saveStatus: 'idle' | 'draft' | 'saving' | 'saved' | 'failed'
}
```

### pendingObjects slice
```javascript
{
  videoSteps: [
    {
      id: 'uuid',
      title: 'Full Video',
      stepNumber: 0,
      files: [File],        // Browser File objects
      createdAt: 'ISO string'
    }
  ],
  audioObjects: [
    {
      id: 'uuid',
      fileName: 'audio.mp3',
      transcript: 'Full text...',
      transcriptId: 'uuid',
      file: File,           // Browser File object
      createdAt: 'ISO string'
    }
  ],
  tempCaseId: 'uuid'
}
```

### uploadProgress slice
```javascript
{
  isUploading: false,
  fileIndex: 0,
  totalFiles: 0,
  fileSize: 0,
  bytesUploaded: 0,
  totalBytes: 0,
  message: 'Uploading...',
  completedAt: null
}
```

---

## Next Steps for Enhancement

### 🔵 Future: Admin Dashboard
- View queue depths in real-time
- Manually retry failed jobs
- Update Gemini prompt without re-deployment
- Monitor Lambda execution time and memory usage
- View job history and failure rates

### 🔵 Future: Better Error Recovery
- Automatic retry for failed transcriptions
- Ability to skip failed analysis and proceed
- Partial file upload retry (resume from byte offset)
- User-friendly error messages with recovery steps

### 🔵 Future: Cost Optimization
- Compress video files before S3 upload
- Archive old cases to Glacier storage
- Monitor AssemblyAI + Gemini API spend
- Implement budget alerts

### 🔵 Future: Performance Optimization
- Cache Gemini analysis for similar transcripts
- Parallel transcription (multiple jobs simultaneously)
- Websocket instead of polling for real-time updates
- Video processing pipeline (splitting, encoding)

---

## Common Questions

**Q: Why do I have to wait for transcription before analysis?**
A: Analysis requires the transcript text as input. Gemini cannot analyze without it. This is a fundamental requirement of the workflow.

**Q: Can I cancel an upload once it starts?**
A: Currently no. The batch save is blocking - once started, it must complete. Future versions should allow cancellation during file uploads.

**Q: What happens if the browser crashes during batch save?**
A: Objects created in S48 remain (can't be undone). Files in S3 upload from browser, so they're only partially uploaded. You can re-upload files but will have duplicate DB objects. Future: Add cleanup job to delete orphaned DB objects.

**Q: Why pause subscriptions during batch save?**
A: While objects are being created and files uploaded, the backend's subscription service might return stale data. Pausing prevents race conditions where the UI updates with old data while new data is still being saved.

**Q: Can I edit the case after it's been saved?**
A: Yes, full editing is supported in home-vfp.js. Changes are saved to the real `caseObjectId`. Original analysis data is backed up to `analysisDataOriginal` field.

---

## Database Schema Relationships

```
Case (AMO.USER.VFP.CASE)
├─ Transcript (AMO.USER.VFP.CASE.TRANSCRIPT)
│  ├─ transcriptId: UUID
│  ├─ transcript: Text
│  └─ files: [Audio File Objects in S3]
│
├─ Video Step (AMO.USER.VFP.CASE.STEP)
│  ├─ stepNumber: Int
│  ├─ title: String
│  └─ files: [Video File Objects in S3]
│
├─ AI Output (AMO.USER.VFP.CASE.AIOUTPUTS)
│  ├─ analysisData: JSON (full Gemini response)
│  └─ analysisDataOriginal: JSON (backup of original)
│
├─ MCQ (AMO.USER.VFP.CASE.MCQ)
│  ├─ question: String
│  ├─ options: [String]
│  └─ correctAnswer: Int
│
└─ Quickfire (AMO.USER.VFP.CASE.QUICKFIRE)
   ├─ term: String
   ├─ definition: String
   └─ category: String
```

This document was last updated: **January 8, 2026**
