# Delayed Save Optimization Strategy

## Overview
Optimize the workflow to hold data in Redux store and only save to backend AFTER Gemini successfully creates AI outputs. This prevents aborted attempts from cluttering the database.

## Current Workflow
1. **Create Case** → Saves to backend immediately → Gets `obId`
2. **Upload Audio/Video** → Saves to backend immediately
3. **Upload Additional Videos** → Saves to backend immediately  
4. **Press Analyze** → Gemini creates AI outputs → Saves results

## Problem
Unsuccessful attempts fill the DB with orphaned objects and files.

## Proposed Solution

### 1. **Generate Temporary Client-Side IDs (UUID)**
Instead of waiting for `obId` from backend, generate UUIDs on the client:

```javascript
// Generate temp ID for organizing related objects
const tempCaseId = generateUUID();  // e.g., "550e8400-e29b-41d4-a716-446655440000"

// Use this for all subsequent objects:
// - Video steps
// - Audio files  
// - Transcripts
// - MCQ/Quickfire data
```

**Benefits:**
- ✅ Unlock video/audio inputs immediately
- ✅ All objects reference the same temp ID
- ✅ Works perfectly for organizing files locally

**Challenge:**
- When saving to backend, need to convert temp ID → actual obId
- Solution: Create a mapping during final save

### 2. **Store Structure Changes**

#### Extend `caseInfo` Redux slice:
```javascript
// NEW FIELDS in caseInfo
{
  // Existing fields
  case: '',
  surgeon: '',
  hospital: '',
  procedureDate: '',
  participant: '',
  
  // NEW - Temporary ID for organizing objects
  tempCaseId: null,        // UUID generated on creation
  caseObjectId: null,      // Actual S48 obId (only set after Gemini succeeds)
  
  // NEW - Track save status
  saveStatus: 'draft',     // 'draft' | 'saving' | 'saved' | 'failed'
  analysisId: null,        // obId of the AI outputs object
}
```

### 3. **Audio/Video/Files Storage Strategy**

Create a new Redux slice to hold pending uploads:

```javascript
// NEW SLICE: pendingObjects.js
{
  caseObjects: {
    [tempCaseId]: {
      case: '',
      surgeon: '',
      hospital: '',
      procedureDate: '',
      participant: '',
      createdAt: new Date().toISOString(),
    }
  },
  
  audioObjects: {
    [tempAudioId]: {
      fileName: 'surgery.wav',
      tempCaseId: tempCaseId,
      transcript: 'full transcript text...',
      createdAt: new Date().toISOString(),
    }
  },
  
  videoSteps: {
    [tempVideoId]: {
      title: 'Step 1: Incision',
      tempCaseId: tempCaseId,
      files: [File objects],
      createdAt: new Date().toISOString(),
    }
  }
}
```

### 4. **Implementation Phases**

#### Phase 1: Update Case Creation
**File:** `pages/app/home.js` - `handleCaseSubmit()`

1. Generate `tempCaseId` (UUID)
2. Store in Redux with `saveStatus: 'draft'`
3. Do NOT call `saveCaseToS48()` yet
4. Unlock audio/video inputs using `tempCaseId`

```javascript
// BEFORE (current):
const savedCaseObj = await saveCaseToS48(caseDataToSave, user.id);
dispatch(setCaseObjectId(savedCaseObj.obId));

// AFTER (new):
const tempId = generateUUID();
dispatch(setCaseInfo({
  case: caseData.case,
  surgeon: caseData.surgeon,
  hospital: caseData.hospital,
  procedureDate: caseData.procedureDate,
  participant: caseData.participant,
  tempCaseId: tempId,
  caseObjectId: null,  // Not set yet!
  saveStatus: 'draft'
}));
```

#### Phase 2: Update Audio/Video Upload
**Files:** 
- `pages/app/home.js` - audio/video upload handlers
- `src/services/s48AudioFileService.js`
- Audio/video file hooks

1. Use `tempCaseId` instead of `caseObjectId`
2. Store file metadata in pending slice
3. Still upload actual files to S3 (they're temporary)
4. Do NOT create S48 objects yet

```javascript
// Use tempCaseId for file organization
const audioMetadata = {
  fileName: file.name,
  tempCaseId: tempCaseId,  // NOT caseObjectId
  transcript: transcriptText,
  createdAt: new Date().toISOString()
};

// Store in Redux pending objects
dispatch(addPendingAudioObject(audioMetadata));

// Files still upload to S3 (will be cleaned up if analysis fails)
// But S48 object is NOT created yet
```

#### Phase 3: Gemini Analysis & Batch Save
**File:** `pages/app/home.js` - `handleAnalyze()`

1. Run Gemini analysis (existing logic)
2. If Gemini succeeds:
   - Create case object → Get actual `obId`
   - Update all pending objects with actual `obId`
   - Create all S48 objects in batch
   - Save transcripts, MCQ, Quickfire, AI outputs
3. If Gemini fails:
   - Clear pending objects from Redux
   - S3 files expire naturally (set lifecycle policy)
   - Nothing in S48 DB

```javascript
const handleAnalyze = async () => {
  try {
    setLoading(true);
    
    // Run Gemini analysis
    const analysis = await analyzeTranscriptWithGemini(transcript);
    
    if (!analysis) throw new Error('Analysis failed');
    
    // ✅ GEMINI SUCCEEDED - Now save everything
    dispatch(updateCaseField({ field: 'saveStatus', value: 'saving' }));
    
    // 1. Create case object in S48 → Get real obId
    const caseObj = await createCaseObjectInS48({...});
    const realCaseId = caseObj.obId;
    
    // 2. Update Redux with real ID
    dispatch(setCaseObjectId(realCaseId));
    
    // 3. Create all pending objects in batch using real ID
    await savePendingObjectsToBatch(realCaseId, pendingObjects);
    
    // 4. Save AI outputs
    await saveAnalysisResults(analysis, realCaseId);
    
    dispatch(updateCaseField({ field: 'saveStatus', value: 'saved' }));
    
  } catch (error) {
    // ❌ GEMINI FAILED - Clear everything
    dispatch(clearPendingObjects());
    dispatch(updateCaseField({ field: 'saveStatus', value: 'failed' }));
  }
};
```

### 5. **New Utility Functions**

Create `src/services/s48BatchSaveService.js`:

```javascript
/**
 * Batch save all pending objects after successful Gemini analysis
 */
export const savePendingObjectsToBatch = async (
  realCaseId,      // Actual obId from newly created case
  tempCaseId,      // Temporary UUID used during editing
  pendingAudio,    // Pending audio objects
  pendingVideos,   // Pending video steps
  userId,
  caseName
) => {
  const batchPromises = [];
  
  // Save each audio object
  pendingAudio.forEach(audio => {
    batchPromises.push(
      saveAudioFileToS48({
        ...audio,
        caseObjectId: realCaseId  // Use real ID now
      }, userId, caseName)
    );
  });
  
  // Save each video step
  pendingVideos.forEach(video => {
    batchPromises.push(
      saveVideoStepToS48({
        ...video,
        caseObjectId: realCaseId  // Use real ID now
      }, userId, caseName)
    );
  });
  
  // Wait for all to complete
  return Promise.all(batchPromises);
};

/**
 * Clean up S3 files if analysis fails
 */
export const cleanupTemporaryS3Files = async (tempCaseId) => {
  // Call S3 to delete files with prefix: temp-{tempCaseId}/
  // Or rely on S3 lifecycle policy to expire after N days
};
```

### 6. **Redux Slices**

#### Update `caseInfo.js`:
```javascript
export const { 
  setCaseInfo, 
  updateCaseField, 
  setCaseObjectId,
  setTempCaseId,      // NEW
  setSaveStatus,      // NEW
  clearCaseInfo 
} = caseInfoSlice.actions;
```

#### Create `pendingObjects.js`:
```javascript
const pendingObjectsSlice = createSlice({
  name: 'pendingObjects',
  initialState: {
    audioObjects: [],
    videoSteps: [],
  },
  reducers: {
    addPendingAudioObject: (state, action) => {
      state.audioObjects.push(action.payload);
    },
    addPendingVideoStep: (state, action) => {
      state.videoSteps.push(action.payload);
    },
    clearPendingObjects: (state) => {
      state.audioObjects = [];
      state.videoSteps = [];
    },
  }
});
```

### 7. **Updated Service Functions**

#### Update `s48CaseService.js`:
```javascript
export const createCaseObjectInS48 = async (caseData, userId) => {
  // Exactly same as saveCaseToS48, but:
  // - No dispatch needed (caller will handle save batching)
  // - Returns the caseObj with obId
  // - Caller decides when to actually save
};
```

#### Update `s48AudioFileService.js`:
```javascript
export const saveAudioFileToS48 = async (
  audioMetadata,  // { fileName, transcript, tempCaseId, etc }
  caseObjectId,   // Real obId (provided during batch save)
  userId,
  caseName
) => {
  // Use caseObjectId as parentId
};
```

### 8. **Key Benefits**

| Benefit | Impact |
|---------|--------|
| **Reduced DB clutter** | Failed attempts leave nothing in S48 |
| **Better UX** | User feels instant feedback (temp ID works) |
| **Atomic transactions** | All-or-nothing: case + files + analysis together |
| **Cleanup options** | S3 lifecycle policies handle temp file cleanup |
| **No backend changes** | Works with existing GraphQL API |
| **Reversible** | Can revert to immediate save if needed |

### 9. **Migration Path**

1. **Week 1**: Create new Redux slices + utility functions
2. **Week 2**: Update home.js with temp ID logic
3. **Week 3**: Update service functions for batch operations
4. **Week 4**: Testing + S3 lifecycle policy configuration
5. **Week 5**: Deploy with feature flag (can toggle back if issues)

### 10. **Considerations**

**Question:** What if user closes browser during draft phase?
- **Answer:** Redux persist keeps temp data. On return, they can resume or discard.

**Question:** What about real obId for organizing nested objects?
- **Answer:** Temp UUID works fine. During batch save, update all references.

**Question:** Do we need to update file names/paths when saving?
- **Answer:** Files can use temp ID. During batch save, optionally rename with real ID.

**Question:** What if Gemini succeeds but batch save fails?
- **Answer:** Retry batch save. Real obId is already created. Can manually clean if needed.

---

## Summary

The optimal approach is:
1. ✅ Generate temporary UUID on case creation
2. ✅ Use temp UUID for all draft objects
3. ✅ Hold everything in Redux store
4. ✅ Only batch-save to S48 after Gemini succeeds
5. ✅ Clear from store if Gemini fails (nothing in DB)

This is clean, requires no backend changes, and gives you the best UX + database hygiene!
