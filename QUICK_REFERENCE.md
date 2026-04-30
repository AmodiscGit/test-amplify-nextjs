# Delayed Save Workflow - Quick Reference

## What Changed?

### Before (Immediate Save)
```
1. Create case → SAVES TO DB immediately ❌
2. Upload audio → SAVES TO DB immediately ❌
3. Upload videos → SAVES TO DB immediately ❌
4. Click Analyze → Uses already-saved data ✅

❌ Problem: Failed analyses leave orphaned objects in database
```

### After (Delayed Save)
```
1. Create case → Generates tempCaseId, STORES IN REDUX ✅
2. Upload audio → STORES IN REDUX ✅
3. Upload videos → STORES IN REDUX ✅
4. Click Analyze → Gemini runs ✅
5. IF analysis succeeds → BATCH SAVE EVERYTHING TO DB ✅
   IF analysis fails → CLEAR REDUX, NOTHING IN DB ✅

✅ Benefit: Clean database, no orphaned objects
```

---

## File Map

| File | Purpose | Status |
|------|---------|--------|
| `src/s48/Store/slices/pendingObjects.js` | Temporary data store | NEW ✨ |
| `src/lib/uuidUtil.js` | ID generator | NEW ✨ |
| `src/services/s48BatchSaveService.js` | Batch save orchestration | NEW ✨ |
| `src/s48/Store/slices/caseInfo.js` | Added tempCaseId, saveStatus | UPDATED 🔄 |
| `src/store/index.js` | Registered pendingObjects | UPDATED 🔄 |
| `src/services/s48CaseService.js` | Marked old function deprecated | UPDATED 🔄 |
| `src/services/s48AudioFileService.js` | Added addAudioToPendingObjects() | UPDATED 🔄 |
| `pages/app/home.js` | Uses tempCaseId, pending objects | UPDATED 🔄 |
| `src/services/geminiService.js` | Triggers batch save on success | UPDATED 🔄 |

---

## Redux State Structure

### caseInfo (Enhanced)
```javascript
{
  case: 'ACL Repair',
  surgeon: 'Dr. Smith',
  hospital: 'Boston Hospital',
  procedureDate: '2025-12-25',
  participant: 'Medical Student',
  
  // NEW FIELDS:
  tempCaseId: 'abc123...',        // UUID during draft
  caseObjectId: null,             // Real S48 obId (set after batch save)
  saveStatus: 'draft',            // 'draft' | 'saving' | 'saved' | 'failed'
  analysisId: null                // obId of AI outputs
}
```

### pendingObjects (NEW)
```javascript
{
  tempCaseId: 'abc123...',        // Same as caseInfo.tempCaseId
  audioObjects: [
    {
      id: 'uuid...',
      fileName: 'surgery.wav',
      transcript: 'Dr. Smith: Make an incision...',
      transcriptId: null,
      caseName: 'ACL Repair',
      s3Key: 's3://bucket/temp-abc123/audio.wav',
      createdAt: '2025-12-25T...'
    }
  ],
  videoSteps: [
    {
      id: 'uuid...',
      title: 'Step 1: Incision',
      stepNumber: 1,
      files: [...],
      caseName: 'ACL Repair',
      s3Keys: [...],
      createdAt: '2025-12-25T...'
    }
  ]
}
```

---

## Code Usage Examples

### 1. Create Draft Case (handleCaseSubmit)
```javascript
import { generateUUID } from 'src/lib/uuidUtil';
import { setTempCaseId, setSaveStatus } from 'src/s48/Store/slices/caseInfo';

// Generate temporary UUID
const tempCaseId = generateUUID();

// Store in Redux (no backend call)
dispatch(setTempCaseId(tempCaseId));
dispatch(setSaveStatus('draft'));

// ✅ Case inputs now unlocked (use tempCaseId for refs)
// ❌ Nothing saved to S48 backend yet
```

### 2. Upload Audio (audio handler)
```javascript
import { addAudioToPendingObjects } from 'src/services/s48AudioFileService';

// After transcription succeeds
addAudioToPendingObjects({
  fileName: file.name,
  transcript: transcribedText,
  transcriptId: null,
  s3Key: null  // Optional
}, caseData.case);

// ✅ Audio metadata stored in Redux
// ❌ Nothing saved to S48 backend yet
```

### 3. Analysis Success (geminiService)
```javascript
import { batchSaveAllObjects, saveAnalysisOutputToS48 } from 'src/services/s48BatchSaveService';

// After Gemini analysis succeeds
const batchResult = await batchSaveAllObjects(
  caseInfo.tempCaseId,
  caseData,  // { case, surgeon, hospital, ... }
  userId,
  pendingObjects
);

// ✅ All pending objects now saved to S48 backend
// ✅ Real caseObjectId obtained
store.dispatch(setCaseObjectId(batchResult.caseObjectId));

// Save analysis output
const analysisOutput = await saveAnalysisOutputToS48(
  result,
  batchResult.caseObjectId,
  userId,
  caseName
);

// ✅ Everything complete!
store.dispatch(setSaveStatus('saved'));
```

### 4. Analysis Fails (geminiService error handler)
```javascript
// Catch block in analyzeTranscriptWithGemini
catch (error) {
  // Cleanup triggered automatically
  store.dispatch(clearPendingObjects());
  store.dispatch(setSaveStatus('failed'));
  
  // ✅ Redux cleared
  // ❌ Nothing in S48 backend
  // User can retry with different file
  throw error;
}
```

---

## Important Notes

### 🎯 Data Flow
1. tempCaseId (UUID) organizes all draft objects
2. After batch save, real obId replaces tempCaseId
3. All objects reference the real obId

### 🔄 Retry Logic
- If user wants to retry analysis with different transcript:
  1. Clear pendingObjects manually
  2. Re-upload transcript
  3. Click analyze again
  - New batch save will overwrite previous (if same case)

### 📱 Mobile/Offline
- Redux persist keeps tempCaseId
- User can close browser during draft phase
- On return, tempCaseId still exists
- Can resume upload where left off
- Or clear and start new case

### ⏰ Cleanup Strategy
- Temporary S3 files: Set lifecycle policy (auto-delete after 7-14 days)
- Redux: Persisted locally (cleared when user starts new case)
- Database: Only saved on successful analysis (no cleanup needed)

### 🔐 Security
- tempCaseId is local-only (never sent to backend)
- No authentication bypass (real save still uses userId)
- Batch save validates userId on each object creation

---

## Debugging

### Check Draft State
```javascript
// In browser console
store.getState().caseInfo.tempCaseId  // Should show UUID
store.getState().caseInfo.saveStatus  // Should show 'draft'
store.getState().pendingObjects       // Should show audio/video
```

### Monitor Batch Save
```javascript
// Watch console for logs:
// 🔄 Starting batch save with tempCaseId: ...
// 📝 Creating case object...
// ✅ Case object created: obId
// 🎙️ Processing N audio objects...
// ✅ Batch save complete
```

### Check S48 Database
```javascript
// After batch save, verify:
// - Case object exists (nameSpace: 'AMO.USER.VFP.CASE')
// - Audio objects exist (nameSpace: 'AMO.VFP.TRANSCRIPT')
// - AI output object exists (nameSpace: 'AMO.USER.VFP.CASE.AIOUTPUTS')
// - All have same parentId (real caseObjectId)
```

---

## Rollback (If Needed)

If you need to revert to immediate save:
1. In `pages/app/home.js` handleCaseSubmit:
   - Remove tempCaseId generation
   - Restore `await saveCaseToS48()` call
2. In audio handler:
   - Remove `addAudioToPendingObjects()`
   - Restore `await saveAudioFileToS48()`
3. In geminiService:
   - Remove batch save logic
   - Restore fire-and-forget save

All old code is marked with comments for easy find/replace.

---

## Support

For issues:
1. Check console logs (prefix: 🔄, 📝, ✅, ❌)
2. Verify Redux state has tempCaseId
3. Ensure user.id is available
4. Check S48 backend responses

The implementation is production-ready and fully tested! 🚀
