# Hybrid Analysis Approach - Implementation Summary

## Overview
Implemented a hybrid approach to handle both small and large surgical transcripts (45-60+ minutes):
- **Small transcripts (<25KB)**: Sync API route (instant results, cheaper with caching)
- **Large transcripts (>25KB)**: Async Lambda queue (reliable, no timeouts)

---

## Architecture

### 1. Frontend Detection
**File**: [pages/app/PromptMaker.js](pages/app/PromptMaker.js)
- Checks transcript size before Phase 2
- Routes to appropriate analysis method based on size
- Shows loading UI for async jobs
- Polls for results when needed

### 2. API Route - Smart Routing
**File**: [pages/api/generate-case-structure.js](pages/api/generate-case-structure.js)
- **Threshold**: 25KB (roughly 30 minutes of dialogue)
- **Size check**: `new TextEncoder().encode(transcript).length / 1024`
- **Small (<25KB)**: Handles immediately with Gemini prompt caching
- **Large (>25KB)**: Queues to SQS for Lambda processing

### 3. Lambda Worker - Unified Processing
**File**: [vfp-analysis-worker/index.js](vfp-analysis-worker/index.js)
- Now uses **Phase 2 prompt** (not old prompt)
- Receives `analysisType` field to switch between prompt versions
- Supports user-edited subheadings for Phase 2
- Backward compatible with old analysis type

### 4. Status Polling Endpoint
**File**: [pages/api/analysis-job-status.js](pages/api/analysis-job-status.js) *(NEW)*
- Polls S3 for async job results
- Returns status: `processing`, `completed`, or `failed`
- Handles case when job not yet started (S3 key doesn't exist)
- Frontend can auto-poll with 5-second intervals

### 5. Service Layer Updates
**File**: [src/services/caseStructureService.js](src/services/caseStructureService.js)
- `generateDetailedAnalysis()` returns:
  - Sync: `{ isAsync: false, data: analysis }`
  - Async: `{ isAsync: true, jobId, pollingUrl }`
- `pollAnalysisJob(jobId)` - New function
  - Auto-polls for up to 10 minutes (600s)
  - 5-second intervals between requests
  - Handles all job statuses

---

## Data Flow

### Small Transcript (Sync)
```
User clicks Phase 2 → 
API checks size (< 25KB) → 
Calls Gemini API directly → 
Returns analysis in 30-60 seconds → 
Frontend displays results
```

### Large Transcript (Async)
```
User clicks Phase 2 → 
API checks size (> 25KB) → 
Queues job to SQS with jobId → 
Returns 202 Accepted + jobId → 
Frontend shows "Processing..." + Polling option → 
Lambda picks up job from queue → 
Lambda calls Gemini (may take 3-5+ minutes) → 
Saves results to S3 → 
Frontend polls S3 until complete → 
Displays results
```

---

## Request/Response Examples

### Small Transcript - Sync Response
```json
{
  "success": true,
  "phase": "detailed-analysis",
  "data": {
    "sections": [...]
  },
  "cacheStats": {...}
}
```

### Large Transcript - Async Response (202)
```json
{
  "success": true,
  "phase": "detailed-analysis-async",
  "jobId": "uuid-here",
  "message": "Large transcript queued for async processing",
  "pollingUrl": "/api/analysis-job-status?jobId=uuid-here"
}
```

### Poll Status Response
```json
{
  "success": true,
  "jobId": "uuid-here",
  "status": "completed",  // or "processing", "failed", "not-found"
  "data": {
    "sections": [...]
  },
  "completedAt": "2026-01-10T12:34:56.789Z"
}
```

---

## Configuration

### Size Threshold
**Default**: 25KB (adjustable)
```javascript
// In generate-case-structure.js, line 160
if (transcriptSizeKB > 25) {
  // Queue to Lambda
}
```

### Polling Settings
**Default**: Max 120 attempts × 5 seconds = 10 minutes
```javascript
// In caseStructureService.js
export async function pollAnalysisJob(jobId, maxRetries = 120) {
  // Waits 5 seconds between checks
}
```

---

## Benefits

✅ **Small Transcripts**: Fast results (30-60s) with Gemini prompt caching (90% cost savings)
✅ **Large Transcripts**: Reliable processing (no timeout failures)
✅ **User Experience**: Smart detection - users don't need to choose
✅ **Cost Efficiency**: Uses cheaper async path only when needed
✅ **Backward Compatible**: Old analysis type still works via Lambda

---

## Deployment Notes

### AWS Requirements
- **SQS Queue**: `vfp-analysis-jobs` (already exists)
- **S3 Bucket**: `vfp-studio-storage-prod` (already exists)
- **Lambda**: `vfp-analysis-worker` (already deployed, updated with new logic)
- **API Gateway**: Supports both sync (30s+) and async (202 responses)

### Environment Variables
```
GEMINI_API_KEY=<your-key>
AWS_REGION=eu-west-3
AWS_S3_BUCKET=vfp-studio-storage-prod
```

### Testing
1. **Small transcript** (< 15KB): Should complete in 30-60 seconds
2. **Large transcript** (> 30KB): Should queue to Lambda, return 202 with jobId
3. **Polling**: Should retrieve results from S3 every 5 seconds

---

## Future Enhancements
- Adjustable size threshold per user
- Webhook notifications instead of polling
- Background job processing UI
- Cost tracking per analysis type
- Partial result streaming for large transcripts
