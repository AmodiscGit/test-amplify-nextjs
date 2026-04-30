# PromptMaker Refactor Progress Tracker

## Project Overview
Moving video/audio transcription workflow from home.js into PromptMaker.js as Phase 1 of teaching module generation.

**Final Flow:**
1. **PromptMaker** → Upload audio/video → Get transcript + audience description
2. **PromptMaker** → Pass transcript to home.js
3. **home.js** → User fills case details → Analyze transcript with Gemini
4. **Interim UI** → Show 6 teaching subheadings → User can edit & resend
5. **Confirmed** → Batch save → Redirect to home-vfp.js

---

## Phase 1: Extract Video Upload Component

### 1A: Copy UI & Handlers ✅ COMPLETE
- [x] Replaced "What topic?" textarea with audio upload box
- [x] Added drag-and-drop support
- [x] Added file input handler
- [x] Added file validation

### 1B: Add Audio Processing Logic ✅ COMPLETE
- [x] Import transcribeAudio from assemblyAIService
- [x] Import extractAudioFromVideo from assemblyAIService
- [x] Import generateUUID from uuidUtil
- [x] Add state: audioFile, audioLoading, audioDragOver, transcript, error
- [x] Implement handleAudioFileChange with error handling
- [x] Show "Transcript Ready!" success state

### 1C: Enhanced UI & Manual Submit ✅ COMPLETE (Latest)
- [x] **Swapped boxes** - teachPerson first, audio upload second
- [x] **Disabled audio upload** until teachPerson has input
- [x] **Manual submit flow** - File select → User clicks "Transcribe"
- [x] **Re-upload button** - Like home.js implementation
- [x] **Console logging** - First 100 words + total word count
- [x] **Presigned URL fix** - Generate temp UUID for S3 key
- [x] **No syntax errors** - ✅ Validated

---

## Issues to Resolve

### Issue #1: Presigned S3 URL Generation Without CaseId
**Status:** ✅ RESOLVED

**Solution Applied:** Generate temporary UUID in PromptMaker
- Generate temp UUID: `const tempTranscriptId = generateUUID()`
- Pass to assemblyAI: `transcribeAudio(file, tempTranscriptId)`
- Lambda now has valid `obId` for presigned URL generation
- S3 key created successfully: `transcript-uploads/<uuid>/<filename>`

### Issue #2: Diarization Parameters Not Forwarded Through Lambda Pipeline
**Status:** 🔄 IN PROGRESS (Latest - Jan 10, 2026)

**Current State:**
- ✅ Frontend sends diarization params: `speaker_labels: true`, `speakers_expected: 2`
- ✅ assemblyAIService.js includes them in request body
- 🔄 **API Gateway Lambda** found and analyzed - NEEDS UPDATE
- ❌ Diarization params NOT extracted/passed through SQS to worker Lambda

**What's Needed:**
1. **Update `/queue-transcription` handler** in API Gateway Lambda:
   - Extract `speaker_labels` and `speakers_expected` from request body
   - Pass them through to SQS message
   - Also store in S3 job status

2. **Update Worker Lambda** (processes SQS queue):
   - Extract diarization params from SQS message
   - Forward to AssemblyAI's transcription API call
   - Ensure `speaker_labels: true` is set in API request

**Files Involved:**
- API Gateway Lambda: Main handler with routes
- Worker Lambda: Processes vfp-transcription-jobs SQS queue (NEEDS LOCATION)
- assemblyAIService.js: Already sending params ✅

**Lambda Route:** `/queue-transcription`
- Current location: handleQueueTranscription() function ~line 290
- Issue: Lines 321-329 don't extract speaker_labels/speakers_expected

---

## Files Modified

### `/pages/app/PromptMaker.js`
**Status:** ✅ No syntax errors

**New Imports:**
```javascript
import { transcribeAudio, extractAudioFromVideo } from 'src/services/assemblyAIService';
import { generateUUID } from 'src/lib/uuidUtil';
```

**New State:**
```javascript
const [audioFile, setAudioFile] = useState(null);
const [audioLoading, setAudioLoading] = useState(false);
const [audioDragOver, setAudioDragOver] = useState(false);
const [transcript, setTranscript] = useState(null);
const [error, setError] = useState(null);
```

**New Functions:**
- `isVideoFile(file)` - detect video MIME type
- `handleAudioDragOver(e)` - drag-and-drop handler
- `handleAudioDragLeave(e)` - drag-and-drop handler
- `handleAudioDrop(e)` - drag-and-drop handler
- `handleAudioFileChange(e)` - main transcription handler

**UI Changes:**
- Box 1: Audio upload (drag-and-drop) - replaces "What topic?"
- Box 2: "Who do you want to teach?" - unchanged
- Success state: "Transcript Ready!" shown when transcribed

---

## Phase 2: Pass Data to home.js (PENDING)

### 2A: Store transcript in Router/State
- [ ] When transcript ready, store in state
- [ ] Add "Proceed to Case Builder" button
- [ ] Pass via router.query or global state

### 2B: Redirect to home.js
- [ ] Button click → router.push('/app/home?transcript=...&audience=...')
- [ ] Or use Redux to store transcript data

### 2C: Modify home.js to Accept Transcript
- [ ] Detect router.query for transcript
- [ ] Auto-populate if incoming transcript
- [ ] Skip audio upload step if transcript present

---

## Phase 3: Interim Teaching Structure UI (PENDING)

### 3A: New UI Component
- [ ] Modal/page showing 6 subheadings
- [ ] Allow editing each subheading/description
- [ ] "Resend to Gemini" button for tweaks
- [ ] "Confirm & Save" button

### 3B: Edit & Resend Logic
- [ ] User edits subheadings
- [ ] Click "Resend" → new Gemini call with tweaks
- [ ] Show updated results

### 3C: Final Save
- [ ] Click "Confirm & Save"
- [ ] Perform batch save (existing logic)
- [ ] Redirect to home-vfp.js

---

## Testing Checklist

### Phase 1B Testing
- [ ] Upload MP3 file → Should transcribe successfully
- [ ] Upload MP4 file → Should extract audio, then transcribe
- [ ] Drag-and-drop MP3 → Should work
- [ ] Drag-and-drop MP4 → Should work
- [ ] Invalid file → Should show error
- [ ] Poor audio quality → Should reject with warning

### Phase 2 Testing
- [ ] Transcript ready + audience filled → "Proceed" button appears
- [ ] Click proceed → Redirects to home.js with data
- [ ] home.js receives data → Pre-populates fields

### Phase 3 Testing
- [ ] Structure generated → Interim UI shows 6 cards
- [ ] Edit subheading → Changes show
- [ ] Resend → New Gemini response
- [ ] Confirm → Batch save completes
- [ ] Redirects → Goes to home-vfp.js

---

## Environment Variables Needed

- `NEXT_PUBLIC_SUPER_ROLES` - Determines who sees PromptMaker
- `NEXT_PUBLIC_ASSEMBLYAI_API_KEY` - AssemblyAI transcription
- `GEMINI_API_KEY` - Gemini AI for structure generation
- `AWS_REGION` - S3 presigned URL generation

---

## Key Code References

### assemblyAIService.js
- `transcribeAudio(file, caseId)` - Main function, needs caseId for S3
- Line 190: Presigned URL request
- Line 275: Error catch

### PromptMaker.js
- Line 15-20: New state declarations
- Line 23-85: Audio handler functions
- Line 310-380: Audio upload UI

### home.js
- Line 470: `handleAudioFileChange()` - Original implementation
- Line 1378: Audio upload section for reference

---

## Next Actions

### IMMEDIATE (Fix Issue #2 - Diarization Pipeline)
1. **Update API Gateway Lambda** `handleQueueTranscription()`:
   - Extract from request body: `speaker_labels`, `speakers_expected`
   - Include in SQS message payload
   - Store in S3 job status JSON
   - Console log for verification

2. **Get Worker Lambda Code**:
   - Need to locate and view the Lambda that consumes vfp-transcription-jobs SQS queue
   - Update it to extract diarization params from SQS message
   - Forward params to AssemblyAI transcription API call

3. **Test End-to-End**:
   - Upload audio via PromptMaker
   - Verify console: `🎤 Diarization enabled...`
   - Check SQS message includes speaker_labels
   - Verify AssemblyAI response includes speaker data

### THEN (Phase 2)
1. Add "Proceed to Case Builder" button
2. Pass transcript + audience to home.js
3. Modify home.js to detect incoming transcript

---

## Lambda Code Locations

### API Gateway Lambda (User-Provided)
**File:** User's Lambda workspace
**Key Function:** `handleQueueTranscription()` ~line 290-350
**Status:** ✅ PROVIDED - Needs diarization param extraction

**Current Issue (lines 321-329):**
```javascript
await sqsClient.send(new SendMessageCommand({
  QueueUrl: QUEUE_URL,
  MessageBody: JSON.stringify({
    jobId,
    s3Key,
    caseId,
    fileName,
    fileType,  // ← MISSING: speaker_labels, speakers_expected
    createdAt: new Date().toISOString(),
  }),
}));
```

### Worker Lambda (Transcription Job Consumer)
**File:** Unknown - needs to be located
**Queue:** vfp-transcription-jobs (SQS)
**Status:** ❌ NOT YET SEEN
**What it does:** 
- Consumes SQS messages with s3Key, caseId, etc.
- Generates presigned GET URL for S3
- Calls AssemblyAI transcription API
- Polls for completion
- Stores results

**Needed Update:**
- Extract `speaker_labels` and `speakers_expected` from message
- Pass to AssemblyAI API call with these params

---

## Notes & Decisions

- **Why replace "What topic?"** - Topic will be detected from transcript, user doesn't need to guess
- **Why keep "Who do you want to teach?"** - This is audience context, needed for prompt but separate from content
- **Why diarization matters** - Distinguishes surgeon from assistant in surgical audio/video
- **Frontend is ready** - Already sending params, just need backend to forward them

