# Assembly AI Security Workflow

## Overview
Assembly AI API is used for secure audio transcription with speaker diarization. Audio files are uploaded directly to S3 via presigned URLs, then transcribed asynchronously through a Lambda worker. The API key never leaves the server.

---

## Security Architecture

### API Key Storage
- **Location:** AWS Lambda environment variable (`ASSEMBLYAI_API_KEY`)
- **Lambda Functions:**
  - `vfp-api-lambda` (Presigned URL generation & job queuing)
  - `vfp-transcription-worker` (Audio transcription processing)
- **Access:** Server-side only, never exposed to client
- **Management:** AWS Secrets Manager → Lambda environment variables

### Audio File Storage
- **Location:** AWS S3 bucket (`vfp-studio-storage-prod`)
- **Bucket Path:** `public/{caseId}/AUDIO/{timestamp}-{filename}.mp3`
- **Access Control:** Presigned URLs (time-limited, read-only)
- **Security:** Files encrypted in transit (HTTPS/S3)

### API Endpoints
- **Submit Transcription:** `https://api.assemblyai.com/v2/transcript`
- **Poll Status:** `https://api.assemblyai.com/v2/transcript/{transcriptId}`
- **Authentication:** Authorization header with API key

---

## Call Flow (Secure)

### Step 1: Frontend Audio Processing

```
┌─────────────────────────────────────────────────────────────────────┐
│ 1. CLIENT: Select Media File (PromptMaker.js)                       │
├─────────────────────────────────────────────────────────────────────┤
│ - User selects MP4 video or MP3 audio                               │
│ - File stays in browser memory (NOT uploaded yet)                   │
│                                                                      │
│ If VIDEO:                                                            │
│   ✓ Extract audio using FFmpeg (client-side WASM)                   │
│   ✓ Convert to mono MP3 (192kbps)                                   │
│                                                                      │
│ If AUDIO:                                                            │
│   ✓ Convert to MP3 if needed                                        │
│   ✓ Use as-is if already MP3                                        │
│                                                                      │
│ Result: MP3 audio blob ready for upload                             │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 2. CLIENT: Request Presigned S3 Upload URL                           │
├─────────────────────────────────────────────────────────────────────┤
│ POST https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod/presign-upload
│                                                                      │
│ Request body:                                                        │
│ {                                                                    │
│   "obId": "case-uuid",                                               │
│   "fileName": "audio.mp3",                                           │
│   "fileType": "audio/mpeg"                                           │
│ }                                                                    │
│                                                                      │
│ ✅ No API key sent                                                  │
│ ✅ No audio file sent yet                                           │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 3. LAMBDA: Generate Presigned URL                                    │
├─────────────────────────────────────────────────────────────────────┤
│ File: vfp-api-lambda/index.js                                       │
│                                                                      │
│ - Receive presign request from client                               │
│ - Generate S3 key: public/{caseId}/AUDIO/{timestamp}-{filename}    │
│ - Use AWS SDK to create presigned PUT URL                          │
│ - Expiration: 1 hour                                                │
│ - Permission: PUT only (no GET, no DELETE)                          │
│                                                                      │
│ Response to client:                                                  │
│ {                                                                    │
│   "success": true,                                                  │
│   "presignedUrl": "https://s3.eu-west-3.amazonaws.com/vfp-studio-storage-prod?..."
│   "s3Key": "public/{caseId}/AUDIO/{timestamp}-{filename}"           │
│ }                                                                    │
│                                                                      │
│ ✅ URL expires in 1 hour                                            │
│ ✅ Can only be used for PUT (upload)                                │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 4. CLIENT: Upload Audio Directly to S3                               │
├─────────────────────────────────────────────────────────────────────┤
│ PUT {presignedUrl}                                                   │
│ Content-Type: audio/mpeg                                            │
│ Body: MP3 audio blob                                                │
│                                                                      │
│ ✅ Direct upload to S3 (NOT through Lambda)                         │
│ ✅ File NOT stored in Lambda memory                                 │
│ ✅ File NOT transmitted through API Gateway                         │
│ ✅ API key NOT used (presigned URL has temporary auth)              │
└─────────────────────────────────────────────────────────────────────┘
```

### Step 2: Queue Transcription Job

```
┌─────────────────────────────────────────────────────────────────────┐
│ 5. CLIENT: Queue Transcription Job                                   │
├─────────────────────────────────────────────────────────────────────┤
│ POST https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod/queue-transcription
│                                                                      │
│ Request body:                                                        │
│ {                                                                    │
│   "s3Key": "public/{caseId}/AUDIO/{timestamp}-{filename}.mp3",      │
│   "caseId": "case-uuid",                                             │
│   "fileName": "audio.mp3",                                           │
│   "fileType": "audio/mpeg",                                          │
│   "speaker_labels": true,                                            │
│   "speakers_expected": 2                                             │
│ }                                                                    │
│                                                                      │
│ ✅ S3 key included (not audio data)                                 │
│ ✅ Speaker diarization enabled                                      │
│ ✅ No Assembly AI API key sent                                      │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 6. LAMBDA: Queue Job to SQS                                          │
├─────────────────────────────────────────────────────────────────────┤
│ File: vfp-api-lambda/index.js (handleQueueTranscription)            │
│                                                                      │
│ - Receive queue request from client                                 │
│ - Generate unique jobId                                             │
│ - Create SQS message with s3Key, caseId, metadata                   │
│ - Send to SQS queue                                                 │
│ - Update job status to "queued" in database                         │
│                                                                      │
│ Response to client:                                                  │
│ {                                                                    │
│   "success": true,                                                  │
│   "jobId": "unique-job-id"                                          │
│ }                                                                    │
│                                                                      │
│ ✅ Job queued for async processing                                  │
│ ✅ Client receives jobId for status polling                         │
│ ✅ No Assembly AI calls yet (S3 file being processed)               │
└─────────────────────────────────────────────────────────────────────┘
```

### Step 3: Worker Processes Transcription

```
┌─────────────────────────────────────────────────────────────────────┐
│ 7. SQS WORKER: Pick Up Job (vfp-transcription-worker Lambda)        │
├─────────────────────────────────────────────────────────────────────┤
│ - SQS event triggered Lambda worker                                 │
│ - Extract s3Key, caseId, speaker_labels, speakers_expected          │
│ - Retrieve ASSEMBLYAI_API_KEY from process.env                      │
│ - Update job status to "processing"                                 │
│                                                                      │
│ Processing steps:                                                    │
│ 1. Download audio from S3                                           │
│ 2. Convert to mono (if needed)                                      │
│ 3. Re-upload mono version to S3                                     │
│ 4. Generate presigned GET URL for mono audio                        │
│ 5. Submit to Assembly AI (with presigned URL, not file data)        │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 8. LAMBDA → S3: Download & Process Audio                             │
├─────────────────────────────────────────────────────────────────────┤
│ - Download from: s3://vfp-studio-storage-prod/{s3Key}               │
│ - Convert to mono: Left channel only (avoid phase cancellation)     │
│ - Bitrate: 192kbps                                                  │
│ - Format: MP3                                                        │
│ - Re-upload to: s3://vfp-studio-storage-prod/{s3Key}-mono.mp3       │
│                                                                      │
│ ✅ Mono conversion improves transcription accuracy                  │
│ ✅ Compressed file reduces Assembly AI processing cost              │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 9. LAMBDA: Generate Presigned GET URL                                │
├─────────────────────────────────────────────────────────────────────┤
│ - Create presigned GET URL for mono audio                           │
│ - Expiration: 1 hour                                                │
│ - Permission: GET only (read-only)                                  │
│ - Purpose: Allow Assembly AI to download audio                      │
│                                                                      │
│ URL format:                                                          │
│ https://s3.eu-west-3.amazonaws.com/vfp-studio-storage-prod/...?...  │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 10. LAMBDA → ASSEMBLY AI: Submit Transcription                       │
├─────────────────────────────────────────────────────────────────────┤
│ File: vfp-transcription-worker/index.js (submitToAssemblyAI)        │
│                                                                      │
│ POST https://api.assemblyai.com/v2/transcript                       │
│ Headers: {                                                          │
│   'Authorization': ASSEMBLYAI_API_KEY,  ← Server-side only         │
│   'Content-Type': 'application/json'                                │
│ }                                                                    │
│ Body:                                                                │
│ {                                                                    │
│   "audio_url": "{presigned-s3-get-url}",                            │
│   "language_code": "en",                                            │
│   "speaker_labels": true,                                           │
│   "speakers_expected": 2                                            │
│ }                                                                    │
│                                                                      │
│ Response:                                                            │
│ {                                                                    │
│   "id": "transcript-id-xxxxx",                                      │
│   "status": "queued"                                                │
│ }                                                                    │
│                                                                      │
│ ✅ API key stays on Lambda worker                                   │
│ ✅ Never transmitted to client                                      │
│ ✅ Only presigned URL sent to Assembly AI                           │
│ ✅ Assembly AI can download mono audio from S3 (1 hour window)      │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 11. LAMBDA: Poll Assembly AI for Completion                          │
├─────────────────────────────────────────────────────────────────────┤
│ File: vfp-transcription-worker/index.js (pollAssemblyAI)            │
│                                                                      │
│ Loop until completion or timeout (20 minutes):                      │
│ GET https://api.assemblyai.com/v2/transcript/{transcript-id}        │
│ Headers: {                                                          │
│   'Authorization': ASSEMBLYAI_API_KEY  ← Server-side only          │
│ }                                                                    │
│                                                                      │
│ Check status:                                                        │
│ - "processing" → Wait 2 seconds, check again                        │
│ - "completed" → Extract transcript text & utterances                │
│ - "failed" → Log error and update job status                        │
│                                                                      │
│ Response example:                                                    │
│ {                                                                    │
│   "id": "transcript-id-xxxxx",                                      │
│   "status": "completed",                                            │
│   "text": "Full transcript text...",                                │
│   "utterances": [                                                   │
│     {                                                                │
│       "speaker": 0,                                                 │
│       "start": 1024,                                                │
│       "end": 2048,                                                  │
│       "text": "Speaker 1 says..."                                   │
│     },                                                              │
│     ...                                                              │
│   ]                                                                  │
│ }                                                                    │
└─────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────┐
│ 12. LAMBDA: Save Results                                             │
├─────────────────────────────────────────────────────────────────────┤
│ - Extract transcript text                                           │
│ - Extract speaker utterances (if enabled)                           │
│ - Save to S3: {s3Key}.transcript.json                              │
│ - Save to database with caseId & jobId                              │
│ - Update job status to "completed"                                  │
│                                                                      │
│ Result format:                                                       │
│ {                                                                    │
│   "jobId": "...",                                                    │
│   "caseId": "...",                                                  │
│   "status": "completed",                                            │
│   "text": "Full transcript...",                                     │
│   "utterances": [...],                                              │
│   "completedAt": "2025-12-28T..."                                   │
│ }                                                                    │
└─────────────────────────────────────────────────────────────────────┘
```

### Step 4: Client Retrieves Transcript

```
┌─────────────────────────────────────────────────────────────────────┐
│ 13. CLIENT: Poll for Transcription Status                            │
├─────────────────────────────────────────────────────────────────────┤
│ GET https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod/    │
│     transcription-status/{jobId}                                     │
│                                                                      │
│ Lambda checks database:                                             │
│ - If status = "queued" or "processing" → Return current status      │
│ - If status = "completed" → Return transcript + utterances          │
│                                                                      │
│ Response:                                                            │
│ {                                                                    │
│   "jobId": "...",                                                    │
│   "status": "completed",                                            │
│   "text": "Full transcript text...",                                │
│   "utterances": [...]                                               │
│ }                                                                    │
│                                                                      │
│ ✅ Transcript displayed in UI                                       │
│ ✅ Speaker segments properly labeled                                │
│ ✅ Ready for Gemini analysis (Phase 1)                              │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Security Controls

### 1. **API Key Protection**
| Control | Implementation |
|---------|-----------------|
| Storage | AWS Lambda environment variables |
| Access | Server-side only (Lambda workers) |
| Visibility | Never logged or exposed in responses |
| Rotation | Update via AWS Lambda configuration |
| Audit | CloudWatch logs (without key values) |
| Never in URLs | Key only in Authorization header |

### 2. **S3 File Security**
| Control | Implementation |
|---------|-----------------|
| Upload | Presigned PUT URL (1 hour expiration) |
| Download (Assembly AI) | Presigned GET URL (1 hour expiration) |
| Permissions | Presigned URLs are permission-limited |
| Encryption | S3 default encryption for all files |
| Access Control | Bucket policies restrict access |

### 3. **Audio Processing Security**
| Control | Implementation |
|---------|-----------------|
| File Handling | Downloaded, processed, and re-uploaded on Lambda |
| No Client Storage | Audio not stored client-side (except in memory) |
| Conversion | FFmpeg for video extraction (client-side WASM) |
| Format | MP3 mono (compression & accuracy) |
| Cleanup | Temporary files deleted after processing |

### 4. **Data Flow Security**
| Stage | Security Measure |
|-------|------------------|
| Client (frontend) | FFmpeg WASM (client-side audio extraction) |
| Client → S3 | HTTPS + presigned URL (time-limited access) |
| Client → Lambda | HTTPS encrypted, no sensitive data |
| Lambda → S3 | AWS SDK (encrypted by default) |
| Lambda → Assembly AI | HTTPS + Authorization header (API key server-side) |
| Assembly AI → S3 | HTTPS + presigned GET URL (read-only, 1-hour window) |
| Assembly AI → Lambda | HTTPS encrypted response |
| Lambda → Database | Encrypted storage |
| Lambda → Client | HTTPS encrypted, transcript data only |

### 5. **Job Tracking**
| Control | Implementation |
|---------|-----------------|
| Unique ID | UUID for each transcription job |
| Status Tracking | Database records: queued → processing → completed |
| Polling | Client polls for status (no push/webhooks needed) |
| Timeout | 20-minute max polling window |
| Error Handling | Failed status captures error message |

---

## Code References

### Client: Request Presigned URL
**File:** `/src/services/assemblyAIService.js`

```javascript
// Lines 188-211: Request presigned upload URL
const presignUrl = 'https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod/presign-upload';
const presignResponse = await fetch(presignUrl, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    obId: obId,
    fileName: audioFile.name,
    fileType: audioFile.type,
  }),
});

const presignData = await presignResponse.json();
const { presignedUrl, s3Key } = presignData;
```

### Client: Direct S3 Upload
**File:** `/src/services/assemblyAIService.js`

```javascript
// Lines 213-227: Upload directly to S3 (NOT through Lambda)
const arrayBuffer = await audioFile.arrayBuffer();

const s3UploadResponse = await fetch(presignedUrl, {
  method: 'PUT',
  headers: { 'Content-Type': audioFile.type },
  body: new Uint8Array(arrayBuffer),
});
```

### Client: Queue Transcription
**File:** `/src/services/assemblyAIService.js`

```javascript
// Lines 229-245: Queue job via Lambda
const queueUrl = 'https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod/queue-transcription';

const queueResponse = await fetch(queueUrl, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    s3Key: s3Key,
    caseId: obId,
    fileName: audioFile.name,
    speaker_labels: true,
    speakers_expected: 2,
  }),
});
```

### Lambda: API Key Usage
**File:** `/vfp-transcription-worker/index.js`

```javascript
// Line 1: Get API key from environment
const ASSEMBLYAI_API_KEY = process.env.ASSEMBLYAI_API_KEY;

// Lines 81-99: Submit to Assembly AI
async function submitToAssemblyAI(presignedUrl, speaker_labels = true, speakers_expected = 2) {
  const response = await fetch('https://api.assemblyai.com/v2/transcript', {
    method: 'POST',
    headers: {
      'Authorization': ASSEMBLYAI_API_KEY,  // ← Key stays on server
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      audio_url: presignedUrl,  // ← Only presigned URL sent to Assembly AI
      language_code: 'en',
      speaker_labels: speaker_labels ?? true,
      speakers_expected: speakers_expected ?? 2,
    }),
  });
  
  const data = await response.json();
  return data.id;  // Return only transcript ID
}

// Lines 106-133: Poll for completion
async function pollAssemblyAI(transcriptId) {
  let attempts = 0;
  const maxAttempts = 600; // 20 minutes

  while (attempts < maxAttempts) {
    const response = await fetch(`https://api.assemblyai.com/v2/transcript/${transcriptId}`, {
      headers: {
        'Authorization': ASSEMBLYAI_API_KEY,  // ← Key stays on server
      },
    });

    const data = await response.json();

    if (data.status === 'completed') {
      return data;  // Returns text + utterances
    }

    attempts++;
    await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
  }
}
```

---

## Best Practices Implemented

✅ **Never expose API keys to client**
- Key stored in Lambda environment only
- Client never receives or sees the key
- Key never appears in request URLs to client

✅ **Presigned URLs for secure file access**
- Upload URLs: time-limited (1 hour), PUT-only
- Download URLs: time-limited (1 hour), GET-only
- No static credentials needed
- Perfect for temporary file access

✅ **Direct S3 uploads (bypass Lambda)**
- Audio files bypass API Gateway (no size limits)
- Lambda not used as intermediary for large files
- Reduces Lambda memory/timeout issues
- Faster upload for large audio files

✅ **Audio processing on Lambda (not client)**
- Mono conversion happens server-side
- FFmpeg used client-side only for video extraction
- Lambda handles format conversion & optimization
- Reduces client-side processing load

✅ **Speaker diarization enabled**
- Identifies different speakers in transcript
- Extracted with speaker labels & timestamps
- Useful for multi-person surgical procedures
- Stored with utterance data

✅ **Async processing with SQS**
- Long-running transcriptions don't block client
- Client polls for status (no long-lived connections)
- Reliable job queuing with retries
- Scalable worker architecture

✅ **Proper error handling**
- Failed transcriptions logged with jobId
- Client receives error status
- Errors don't expose API key
- Automatic retry mechanism

---

## Cost Management

| Component | Cost Driver | Optimization |
|-----------|------------|--------------|
| Audio Upload | File size | Converted to mono MP3 (192kbps) |
| Transcription | Audio duration | ~$0.10 per minute |
| Speaker Diarization | +20% on transcription | Enabled for 2 expected speakers |
| S3 Storage | File size + duration | Auto-cleanup after processing |
| Lambda | Execution time | Optimized for fast completion |

**Estimated cost per transcription (10 min audio):** ~$1.00

---

## Testing Checklist

- [ ] Select video file → extracts audio successfully
- [ ] Select audio file → uses as-is or converts to MP3
- [ ] Request presigned URL → receives valid 1-hour URL
- [ ] Upload audio → S3 upload completes
- [ ] Queue job → receives jobId immediately
- [ ] Poll status → returns "queued" initially
- [ ] Poll status → transitions to "processing"
- [ ] Poll status → returns "completed" with transcript
- [ ] Transcript text → contains full speech
- [ ] Speaker utterances → properly segmented with times
- [ ] Browser dev tools → no API key in requests/responses
- [ ] Lambda logs → verify API key not logged
- [ ] S3 files → presigned URLs expire after 1 hour
- [ ] Error handling → failed jobs return proper status

---

## Summary

**Assembly AI API is called securely through a multi-step workflow:**

1. **Client processes audio:** FFmpeg extracts audio from video (WASM, client-side)
2. **Request presigned URL:** Client asks Lambda for temporary S3 upload access
3. **Direct S3 upload:** Audio uploaded directly to S3 (bypasses Lambda)
4. **Queue transcription:** Client queues job with S3 key (not audio data)
5. **Lambda worker processes:** Worker Lambda downloads audio, converts to mono
6. **Generate presigned GET:** Lambda creates read-only URL for Assembly AI
7. **Submit to Assembly AI:** Worker calls Assembly AI with presigned URL + API key (server-side)
8. **Poll for completion:** Lambda polls Assembly AI status
9. **Store results:** Transcript saved to S3 & database
10. **Client retrieves:** Client polls Lambda for transcript status

**The API key never leaves the Lambda worker, never appears in responses to the client, and all data is encrypted in transit. Audio files are processed efficiently with compression and speaker diarization for optimal transcription accuracy.**
