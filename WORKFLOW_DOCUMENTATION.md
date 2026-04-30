# VFP Studio Workflow Documentation

## Overview

VFP Studio is a surgical training platform that captures surgical procedures, transcribes them, and generates comprehensive educational analysis. This document explains the complete workflow from case creation through analysis generation.

---

## Complete Workflow: Case Creation to Analysis

### Phase 1: Case Information Submission (Frontend)

**Location:** `pages/app/home.js`

1. User enters case information:
   - **Case Name** (required) ⚠️
   - Surgeon Name
   - Hospital
   - Procedure Date
   - Participant Role

2. User clicks "Create Case" button

3. **S48 Method Called:** `objectFunctions.create()` (from Redux)
   - Creates a temporary case object with namespace: `AMO.USER.VFP.CASE`
   - Generates temporary UUID (`tempCaseId`)
   - Status: Draft case created but not yet persisted to backend

4. Frontend transitions to file upload section with case created notification

---

### Phase 2: File Selection & Pending Storage

**Important:** Audio and video are NOT uploaded to S3 immediately. Instead, they are stored in Redux `pendingObjects` state in memory.

#### 2A. Audio File Selection

**Location:** `pages/app/home.js` → `src/services/assemblyAIService.js`

1. User selects audio file (surgical dialogue)

2. **Transcription (Local):**
   - **Service:** `transcribeAudio()` from `src/services/assemblyAIService.js`
   - Uses AssemblyAI API to transcribe audio
   - Returns: Full transcript text with speaker labels

3. **Store in Pending Objects (In-Memory):**
   - NOT uploaded to S3 yet
   - **Redux Action:** `addAudioToPendingObjects()`
   - Stored in Redux state: `pendingObjects.audioObjects[]`
   - Contains: `fileName`, `transcript`, `transcriptId`, metadata

#### 2B. Video File Selection

**Location:** `pages/app/home.js`

1. User enters video step title in dialog

2. **Store in Pending Objects (In-Memory):**
   - NOT uploaded to S3 yet
   - **Redux Action:** `addPendingVideoStep()`
   - Stored in Redux state: `pendingObjects.videoSteps[]`
   - Contains: `title`, `stepNumber`, `files` array, metadata

### Phase 3: Analysis Trigger

**Location:** `pages/app/home.js` → `src/services/geminiService.js`

⚠️ **Important:** Transcription is already complete from Phase 2. Now user analyzes the transcript.

1. User clicks "Analyze" button with transcript available

2. **Call Gemini API (Frontend):**
   - Model: `gemini-2.0-flash`
   - Endpoint: `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`
   - API Key: From environment via Lambda fallback (frontend doesn't store keys)

3. **Analysis Prompt:**
   - Located at: `src/services/geminiService.js`
   - Analyzes the transcript collected in Phase 2
   - Generates 10 sections (see Phase 4 details)

4. **Queue Analysis Job (Async):**
   - Lambda endpoint: `/queue-analysis` (`vfp-api-lambda/index.js`)
   - Sends SQS message to `vfp-analysis-jobs` queue
   - Contains: `jobId`, `transcript`, `caseObjectId`, `userId`, `caseName`
   - Returns immediately

---

### Phase 4: Backend Analysis Processing (Async - SQS Worker)

**Location:** `vfp-analysis-worker/index.js` (Lambda)

1. SQS message received from analysis queue

2. **Job Status Update:**
   - S3 save: `analysis/{jobId}/status.json` → `status: "processing"`

3. **Call Gemini API (Backend):**
   - Model: `gemini-2.0-flash`
   - Endpoint: `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`
   - API Key: From Lambda environment variable `GEMINI_API_KEY`

4. **Analysis Prompt:**
   - Located at: `vfp-analysis-worker/index.js` lines ~43-140
   - Prompt generates 10 sections:
     1. **AI Overview** - Procedure summary
     2. **Surgical Steps** - Detailed sequential steps (heading, subheading, description)
     3. **Anatomical Landmarks** - Location, relationships, blood supply, innervation
     4. **Instruments & Equipment** - Purpose and usage for each
     5. **Measurements & Technical Details** - Quantitative parameters
     6. **Key Teaching Points** - Educational highlights
     7. **Complication Risks & Precautions** - Risk management
     8. **Tips & Tricks** - Pro tips with detailed explanations
     9. **Summary** - Comprehensive procedure summary
     10. **Multiple Choice Questions** - 5-8 medical MCQs with rationales

5. **Parse JSON Response:**
   - Gemini returns structured JSON with all 10 sections
   - Validation: Must be valid JSON (no markdown wrapping)

6. **Job Status Update:**
   - S3 save: `analysis/{jobId}/status.json` → `status: "completed"`, `analysis: {...}`

6. **Job Status Update:**
   - S3 save: `analysis/{jobId}/status.json` → `status: "completed"`, `analysis: {...}`

---

### Phase 5: Video File Upload (After Successful Transcription + Analysis)

### Phase 5: File Upload to S3 (After Analysis Success)

**Location:** `src/services/s48BatchSaveService.js`

⚠️ **Critical:** Files are uploaded ONLY AFTER analysis succeeds

1. **Analysis Success Detected:**
   - Frontend receives successful Gemini response

2. **Trigger Batch Save:**
   - Calls `batchSaveAllObjects()` with pending objects

3. **Upload Audio Files:**
   - **Function:** `uploadAudioFilesToS3()`
   - S3 path: `s3://{bucket}/audio/{objectId}/{timestamp}-{filename}`
   - **S48 Method:** `FileManager.uploadFileRaw()`
     - Calls `uploadFileToS3()` which uses AWS Amplify `uploadData()`
     - Progress callback: dispatches Redux `updateUploadProgress` with byte counts
   - File registered via: `gqlAPIAddFileToObject()`

4. **Upload Video Files:**
   - **Function:** `uploadVideoFilesToS3()`
   - S3 path: `s3://{bucket}/video/{stepId}/{timestamp}-{filename}`
   - **S48 Method:** `FileManager.uploadFileRaw()` (same as audio)
   - File registered via: `gqlAPIAddFileToObject()`

5. **Upload Progress Display:**
   - Redux slice: `uploadProgress.js`
   - Progress bar shows: `bytesUploaded / totalBytes * 100`
   - Real S3 byte progress via `onProgress` callback
   - Combines audio + video progress in single progress bar

---

### Phase 6: Backend Persistence (Deferred from Upload Phase)

**Location:** `src/services/s48BatchSaveService.js`

After all files upload successfully (audio + videos), backend saves (deferred):

1. **Convert Draft to Real Case Object:**
   - **S48 Method:** Already created in Phase 1, now persisted
   - Real `caseObjectId` obtained

2. **Create Transcript Objects:**
   - **S48 Method:** `objectFunctions.create()` with namespace `AMO.USER.VFP.TRANSCRIPT`
   - Parent: `caseObjectId`
   - Content: Full transcript text
   - Linked to audio file via: `gqlAPIAddFileToObject()`

3. **Register Files to Objects:**
   - **GraphQL Method:** `gqlAPIAddFileToObject()`
   - Links S3 files to S48 objects
   - Creates file registry entries
   - Called for: audio files, video files, transcript

4. **Create Analysis Objects:**
   - **S48 Method:** `objectFunctions.create()` with namespace `AMO.USER.VFP.ANALYSIS`
   - Parent: `caseObjectId`
   - Content: All 10 sections from Gemini
   - Broken into child objects by section type:
     - MCQ objects: `AMO.USER.VFP.MCQ`
     - Flashcard objects: `AMO.USER.VFP.FLASHCARD`
     - Teaching points: `AMO.USER.VFP.TEACHING`

5. **Clear Redux State:**
   - **Redux:** `clearPendingObjects()`
   - Clears temporary objects and pending upload flags

---

## Key S48 Methods Used Throughout Workflow

| Method | Location | Purpose |
|--------|----------|---------|
| `objectFunctions.create()` | Redux slice | Create new S48 objects (case, audio, video, transcript, analysis, MCQ, etc.) |
| `FileManager.uploadFileToS48()` | `s48/Core/s48Clients/FileManager.ts` | Upload file to S3 and return metadata |
| `uploadFileToS3()` | `s48/Core/s48FileStorage/s3Manager.js` | Low-level S3 upload via AWS Amplify with progress callback |
| `gqlAPIAddFileToObject()` | `s48/Core/s48GQL/gqlAPI.ts` | Link S3 file to S48 object via GraphQL mutation |
| `useFiles()` | `s48/Hooks/useFiles.js` | React hook to fetch files for an object |
| `useParentNamespaceList()` | `s48/Hooks/useLists.js` | React hook to fetch child objects of parent |
| `useObject()` | `s48/Hooks/useObject.js` | React hook to fetch single object properties |
| `useAuth()` | `s48/Hooks/useAuth.js` | React hook to fetch authenticated user info |

---

## How to Modify Prompts

### Gemini Analysis Prompt

**File:** `/Users/adgandhe/Documents/GitHub/VFP/vfp-analysis-worker/index.js`

**Location:** Lines ~43-140 in the `callGeminiAPI()` function

**Current Sections Generated:**
1. AI Overview
2. Surgical Steps
3. Anatomical Landmarks
4. Instruments & Equipment
5. Measurements & Technical Details
6. Key Teaching Points
7. Complication Risks & Precautions
8. Tips & Tricks
9. Summary
10. Multiple Choice Questions

**To Modify:**

1. Open the file and find the `prompt` variable in `callGeminiAPI()`
2. Edit the instructions for each section
3. Example: To change MCQ count from 5-8 to 10-15:
   ```javascript
   // Find this section:
   10. MULTIPLE CHOICE QUESTIONS - Generate 5-8 medical multiple choice questions...
   
   // Change to:
   10. MULTIPLE CHOICE QUESTIONS - Generate 10-15 medical multiple choice questions...
   ```

4. To add a new section:
   - Add `11. YOUR_SECTION_NAME - Description of what to extract`
   - Add corresponding entry in the JSON response structure
   - Ensure JSON format matches expected structure

5. Deploy: Push changes to vfp-analysis-worker Lambda function

### AssemblyAI Transcription Configuration

**Files:**
- `vfp-transcription-worker/index.js` (lines ~71-88)
- `vfp-api-lambda/index.js` (lines ~763-773)

**Current Configuration:**
```javascript
{
  audio_url: presignedUrl,
  language_code: 'en',
  speaker_labels: true,
  // speaker_diarization: true,  // TODO: Enable later for better speaker separation
}
```

**Available Options to Uncomment or Modify:**

| Option | Description | Status |
|--------|-------------|--------|
| `speaker_diarization: true` | Advanced speaker separation algorithm | **Commented out** - Can enable for multi-speaker accuracy |
| `language_code` | Language of audio | Currently: `'en'` (English) |
| `speaker_labels: true` | Identify different speakers | Currently: enabled |
| `punctuate: true` | Add punctuation to transcript | Can enable for better formatting |
| `entity_detection: true` | Identify medical entities | Can enable for medical context |
| `profanity_filter: true` | Filter profanity | Can enable if needed |

**To Enable Speaker Diarization:**

1. Open `vfp-transcription-worker/index.js`
2. Find line ~82:
   ```javascript
   // speaker_diarization: true,  // TODO: Enable for better speaker separation later
   ```
3. Uncomment to:
   ```javascript
   speaker_diarization: true,
   ```
4. Open `vfp-api-lambda/index.js`
5. Find line ~768 and do the same
6. Deploy both Lambda functions

**To Add Punctuation:**

1. In both files, add:
   ```javascript
   punctuate: true,
   ```
2. This improves transcript readability in analysis

**To Enable Medical Entity Detection:**

1. In both files, add:
   ```javascript
   entity_detection: true,
   ```
2. Identifies medical terms, medications, procedures, etc.

---

## Environment Variables

### Lambda: `vfp-api-lambda`
- `GEMINI_API_KEY` - Google Gemini API key
- `ASSEMBLYAI_API_KEY` - AssemblyAI API key
- `AWS_REGION` - AWS region (default: `eu-west-3`)
- `AWS_S3_BUCKET` - S3 bucket name (default: `vfp-studio-storage-prod`)

### Lambda: `vfp-transcription-worker`
- `ASSEMBLYAI_API_KEY` - AssemblyAI API key
- `AWS_REGION` - AWS region
- `AWS_S3_BUCKET` - S3 bucket name

### Lambda: `vfp-analysis-worker`
- `GEMINI_API_KEY` - Google Gemini API key
- `AWS_REGION` - AWS region
- `AWS_S3_BUCKET` - S3 bucket name

---

## Async Processing Queues

### Transcription Queue
- **Queue URL:** `https://sqs.eu-west-3.amazonaws.com/333612100454/vfp-transcription-jobs`
- **Message Format:**
  ```json
  {
    "jobId": "uuid",
    "s3Key": "audio/caseId/file.mp3",
    "caseId": "case-object-id",
    "fileName": "file.mp3",
    "fileType": "audio/mpeg"
  }
  ```
- **Processing:** `vfp-transcription-worker` Lambda

### Analysis Queue
- **Queue URL:** `https://sqs.eu-west-3.amazonaws.com/333612100454/vfp-analysis-jobs`
- **Message Format:**
  ```json
  {
    "jobId": "uuid",
    "transcript": "full transcript text",
    "caseObjectId": "AMO.USER.VFP.CASE#12345",
    "userId": "user-id",
    "caseName": "Medial Subvastus Approach"
  }
  ```
- **Processing:** `vfp-analysis-worker` Lambda

---

## Storage Structure

### S3 Bucket: `vfp-studio-storage-prod`

```
├── audio/
│   └── {caseObjectId}/
│       ├── {timestamp}-{filename}.mp3
│       └── ...
├── video/
│   └── {stepObjectId}/
│       ├── {timestamp}-{filename}.mp4
│       └── ...
├── jobs/
│   └── {jobId}/
│       └── status.json  (transcription job status)
└── analysis/
    └── {jobId}/
        └── status.json  (analysis job status)
```

---

## Redux State Management

### Upload Progress Slice
- **Location:** `src/s48/Store/slices/uploadProgress.js`
- **State:**
  ```javascript
  {
    isUploading: boolean,
    totalFiles: number,
    filesUploaded: number,
    bytesUploaded: number,
    totalBytes: number,
    percentComplete: number,
    currentMessage: string
  }
  ```
- **Actions:**
  - `startUpload(totalFiles)` - Initialize upload
  - `updateUploadProgress({bytesUploaded, totalBytes, message})` - Real-time progress
  - `completeFileUpload()` - Increment file counter
  - `endUpload()` - Clear upload state

### Case Info Slice
- **Location:** `src/s48/Store/slices/caseInfo.js`
- **State:** `{ tempCaseId, caseObjectId, caseData: {...} }`
- **Actions:** `updateCaseField()`, `setCaseObjectId()`, `setTempCaseId()`

### Pending Objects Slice
- **Location:** `src/s48/Store/slices/pendingObjects.js`
- **State:** Tracks objects waiting to be saved to S48 backend
- **Actions:** `addPendingVideoStep()`, `removePendingVideoStep()`, `clearPendingObjects()`

---

## Error Handling

### Upload Failures
- If S3 upload fails: Error shown to user, upload can be retried
- If file registration fails: Alert displayed, user prompted to contact support

### Transcription Failures
- If AssemblyAI fails: Job status set to "failed" in S3
- Transcription worker logs error and retries can be manual

### Analysis Failures
- If Gemini API fails: Analysis job marked as "failed"
- Frontend can retry analysis via status check endpoint

---

## Common Tasks

### Check Job Status

**Transcription Status:**
```bash
GET /transcription-status/{jobId}
```

**Analysis Status:**
```bash
GET /analysis-status/{jobId}
```

### Regenerate Analysis
1. Fetch existing transcript
2. Call `/queue-analysis` endpoint again with same transcript
3. New `jobId` returned for new analysis

### Change Gemini Model
- Edit `vfp-analysis-worker/index.js`
- Change model in API call: `models/gemini-2.0-flash` → `models/gemini-1.5-pro` (or other)
- Deploy Lambda function

---

## Testing Workflow Locally

1. **Manual Test Case Creation:**
   - Navigate to home.js
   - Fill case form with test data
   - Click "Create Case"

2. **Manual Test Audio Upload:**
   - Use sample audio file from `public/sample-transcript.txt` (for testing)
   - Upload via home.js audio input
   - Monitor progress bar for byte-level tracking

3. **Monitor SQS Queues:**
   ```bash
   aws sqs receive-message --queue-url <QUEUE_URL> --region eu-west-3
   ```

4. **Check Lambda Logs:**
   ```bash
   aws logs tail /aws/lambda/vfp-transcription-worker --follow
   aws logs tail /aws/lambda/vfp-analysis-worker --follow
   ```

5. **Verify S3 Files:**
   ```bash
   aws s3 ls s3://vfp-studio-storage-prod/audio/ --recursive
   aws s3 ls s3://vfp-studio-storage-prod/jobs/ --recursive
   ```

---

## Performance Notes

- **Audio Upload:** Depends on file size and network (typically 30-60 seconds for 100MB)
- **Transcription:** AssemblyAI processing time varies (typically 2-5 minutes for 1 hour audio)
- **Analysis:** Gemini API response time typically 30-60 seconds
- **Total Time:** Case to complete analysis usually 10-15 minutes for 1 hour surgical recording

---

## Troubleshooting

### Progress Bar Stuck at 0%
- Check Redux `uploadProgress` slice
- Verify `bytesUploaded` is being updated in S3 upload callback
- Check browser network tab for upload progress events

### Files Not Registering
- Verify `gqlAPIAddFileToObject` GraphQL mutation is successful
- Check S48 backend logs for file registry errors
- Ensure file S3 key matches expected format

### Transcription Never Completes
- Check AssemblyAI API status
- Verify presigned URL is accessible by AssemblyAI
- Check `vfp-transcription-worker` CloudWatch logs for polling errors

### Analysis Not Generated
- Verify Gemini API key is valid
- Check prompt format doesn't have unescaped quotes
- Monitor `vfp-analysis-worker` logs for JSON parsing errors

---

## Summary

The VFP Studio workflow is a fully async, event-driven system:
1. **Frontend** creates case and uploads files synchronously
2. **SQS Queues** manage async transcription and analysis jobs
3. **Lambda Workers** process jobs independently
4. **S3** stores artifacts and job status
5. **S48 Backend** persists all metadata and relationships
6. **React/Redux** manages frontend state and progress tracking

All prompts and configurations are easily modifiable for future enhancements.
