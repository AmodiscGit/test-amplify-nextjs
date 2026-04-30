# Testing & Deployment Guide

## Pre-Deployment Checklist

### Code Quality
- [x] No syntax errors (verified)
- [x] All imports correct
- [x] Redux slices properly registered
- [x] Backward compatible with existing code
- [x] Comments added for clarity

### Testing Environments
- [ ] Local development (npm run dev)
- [ ] Staging environment
- [ ] Production (when ready)

---

## Manual Testing Guide

### Test 1: Draft Case Creation ✅
**Objective:** Verify case is stored locally without backend save

**Steps:**
1. Navigate to home page
2. Fill case form:
   - Case: "Test Case 001"
   - Surgeon: "Dr. Test"
   - Hospital: "Test Hospital"
   - Procedure Date: Today
   - Participant: "Test Student"
3. Click "Create Case"

**Expected Results:**
- ✅ Case form disappears
- ✅ Audio input unlocked
- ✅ Video input unlocked
- ✅ No API calls to S48 (check Network tab)

**Redux Check (Browser DevTools):**
```javascript
store.getState().caseInfo.tempCaseId     // Should be UUID like "550e8400-e29b-..."
store.getState().caseInfo.saveStatus     // Should be "draft"
store.getState().caseInfo.case           // Should be "Test Case 001"
```

---

### Test 2: Audio Upload (No Backend Save) ✅
**Objective:** Verify audio stored in pending objects, not S48

**Prerequisites:** Test 1 completed

**Steps:**
1. Upload audio file (MP3, WAV, etc.)
2. Wait for transcription to complete
3. Check that output shows in transcript section

**Expected Results:**
- ✅ Transcript appears on page
- ✅ No "Audio object created" logs in console
- ✅ Audio NOT saved to S48 backend

**Redux Check:**
```javascript
store.getState().pendingObjects.audioObjects.length  // Should be 1+
store.getState().pendingObjects.audioObjects[0].fileName  // Should be filename
store.getState().pendingObjects.audioObjects[0].transcript  // Should have text
```

**Network Check:**
- ✅ No POST to GraphQL for audio object creation
- ✅ Only transcription API calls should appear

---

### Test 3: Video Upload (Draft) ✅
**Objective:** Verify video steps stored locally

**Prerequisites:** Test 1 completed

**Steps:**
1. Click "Upload Video" button
2. Select a video file
3. Enter title "Test Step 1"
4. Confirm upload

**Expected Results:**
- ✅ Video appears in "Video Steps" section
- ✅ Can add multiple videos
- ✅ No backend save (no GraphQL calls)

**Redux Check:**
```javascript
store.getState().pendingObjects.videoSteps.length  // Should be 1+
```

---

### Test 4: Successful Analysis (Batch Save) ✅
**Objective:** Verify batch save triggers on analysis success

**Prerequisites:** Tests 1-3 completed with data

**Steps:**
1. Ensure transcript is visible
2. Click "Analyze" button
3. Wait for analysis to complete (30-60 seconds)
4. Watch console for batch save logs

**Expected Results:**
- ✅ Analysis completes successfully
- ✅ Console shows batch save logs (🔄, 📝, ✅)
- ✅ Dashboard components appear (Procedure Summary, etc.)

**Console Logs Expected:**
```
✅ Gemini analysis succeeded! Now performing batch save...
🔄 Starting batch save with tempCaseId: abc123...
📝 Creating case object...
✅ Case object created: real-obId-123...
🎙️ Processing 1 audio objects...
  ✅ Audio object created: obId-456...
✅ Batch save complete: { ... }
✅ Saving AI analysis output to S48...
✅ AI analysis output saved: obId-789...
```

**Redux Check After:**
```javascript
store.getState().caseInfo.caseObjectId    // Should be real obId (not temp)
store.getState().caseInfo.analysisId      // Should be obId of analysis
store.getState().caseInfo.saveStatus      // Should be "saved"
store.getState().pendingObjects.audioObjects  // Should be empty []
```

**S48 Backend Verification:**
Check GraphQL queries for new objects:
- Case object (parentId: userId, namespace: 'AMO.USER.VFP.CASE')
- Audio object (parentId: caseObjectId, namespace: 'AMO.VFP.TRANSCRIPT')
- Analysis object (parentId: caseObjectId, namespace: 'AMO.USER.VFP.CASE.AIOUTPUTS')

---

### Test 5: Failed Analysis (Cleanup) ❌
**Objective:** Verify cleanup triggers on analysis failure

**Prerequisites:** Test 1 completed

**Steps:**
1. Create case (Test 1)
2. Upload INVALID/CORRUPTED audio file
   - Or manually corrupt a transcript before sending
3. Click "Analyze"
4. Wait for analysis to fail

**Expected Results:**
- ✅ Error message displayed
- ✅ Console shows cleanup logs
- ✅ pendingObjects cleared from Redux
- ✅ Nothing saved to S48 backend

**Console Logs Expected:**
```
❌ Batch save failed: [error message]
🗑️ Cleaning up temporary S3 files...
```

**Redux Check After:**
```javascript
store.getState().caseInfo.saveStatus         // Should be "failed"
store.getState().pendingObjects.audioObjects // Should be []
store.getState().caseInfo.caseObjectId       // Should still be null
```

**S48 Backend Verification:**
- No new case object created
- No new audio objects created
- No analysis objects created

---

### Test 6: Browser Refresh (Redux Persist) 🔄
**Objective:** Verify draft data persists across page refresh

**Prerequisites:** Test 2 completed (case + audio in draft)

**Steps:**
1. Complete case creation and audio upload
2. Verify Redux has data (from Test 2)
3. **Refresh browser** (F5)
4. Check Redux state after page reload

**Expected Results:**
- ✅ Draft case data restored
- ✅ Audio metadata restored
- ✅ tempCaseId still exists
- ✅ User can continue with analysis

**Redux Check After Refresh:**
```javascript
store.getState().caseInfo.tempCaseId         // Should still exist
store.getState().pendingObjects.audioObjects // Should still have audio
```

---

### Test 7: Multiple Uploads (Stress Test) 📦
**Objective:** Verify system handles multiple files

**Prerequisites:** Test 1 completed

**Steps:**
1. Upload 3-5 different audio files
2. Upload 2-3 different videos
3. Verify all appear in pending objects
4. Click analyze

**Expected Results:**
- ✅ All files stored in Redux
- ✅ Batch save creates objects for ALL files
- ✅ No errors or missing data
- ✅ S48 backend has all audio/video objects

**Redux Check:**
```javascript
store.getState().pendingObjects.audioObjects.length    // Should be 3-5
store.getState().pendingObjects.videoSteps.length      // Should be 2-3
```

---

### Test 8: Backward Compatibility 🔙
**Objective:** Verify old workflow still works if needed

**Prerequisites:** App running

**Steps:**
1. If caseObjectId passed directly (old code path):
   - Analysis should still save using old fire-and-forget method
2. Verify no errors in console
3. Verify analysis saves to S48 backend

**Expected Results:**
- ✅ Old workflow functions without changes
- ✅ No breaking changes for existing users
- ✅ Fallback logic works as intended

---

## Automated Testing (Optional)

### Unit Tests to Add
```javascript
// tests/uuidUtil.test.js
describe('generateUUID', () => {
  it('should generate valid v4 UUID', () => {
    const uuid = generateUUID();
    expect(uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });
  
  it('should generate unique UUIDs', () => {
    const uuid1 = generateUUID();
    const uuid2 = generateUUID();
    expect(uuid1).not.toBe(uuid2);
  });
});

// tests/pendingObjects.test.js
describe('pendingObjectsSlice', () => {
  it('should add audio object', () => {
    const action = addPendingAudioObject({
      id: 'test-1',
      fileName: 'test.mp3',
      transcript: 'test transcript'
    });
    // ... verify state updated
  });
  
  it('should clear pending objects', () => {
    // ... verify state reset to initial
  });
});

// tests/batchSaveService.test.js
describe('batchSaveAllObjects', () => {
  it('should create case object first', () => {
    // ... verify createEmptyObjectV2 called
  });
  
  it('should save all audio objects', () => {
    // ... verify all audios saved
  });
  
  it('should clear pending objects after success', () => {
    // ... verify dispatch clearPendingObjects
  });
});
```

---

## Performance Monitoring

### Metrics to Track
- **Draft creation time:** Should be < 100ms (local only)
- **Batch save time:** Should be < 5s (depends on file count)
- **Analysis time:** Should be < 60s (Gemini API)
- **Redux state size:** Should stay < 50MB (typical: 5-10MB)

### Key Events to Log
- ✅ Draft case created (log tempCaseId)
- ✅ Audio added to pending (log count)
- ✅ Batch save started (log object count)
- ✅ Batch save completed (log real obIds)
- ❌ Analysis failed (log error)
- ❌ Batch save failed (log error)

---

## Deployment Steps

### 1. Code Review
- [ ] Review all new files
- [ ] Review all modified files
- [ ] Check for console.log statements (clean up non-essential ones)
- [ ] Verify no hardcoded values or secrets

### 2. Merge to Main
```bash
git add .
git commit -m "feat: implement delayed save optimization for VFP workflow"
git push origin feature/delayed-save
# Create PR and get reviews
# Merge when approved
```

### 3. Deploy to Staging
```bash
# Staging deployment
npm run build
# Deploy to staging environment
# Run manual tests (Test 1-8 above)
```

### 4. Monitor Staging
- [ ] Check console for errors
- [ ] Monitor S48 backend for new objects
- [ ] Verify Redux state persists correctly
- [ ] Check S3 uploads (if applicable)

### 5. Deploy to Production
```bash
# Production deployment
# Follow your standard deployment process
# Monitor for errors during first 24 hours
```

### 6. Post-Deployment
- [ ] Monitor error logs for 24 hours
- [ ] Check success rate of batch saves
- [ ] Verify database cleanliness (no orphans)
- [ ] Get user feedback

---

## Rollback Plan

If issues occur:

### Quick Rollback
1. Revert commit to previous version
2. Deploy reverted code
3. Verify app works

### Data Recovery
- Redux persist will be cleared on deploy
- S48 objects created before rollback will remain
- No data loss expected

### If Batch Save Fails in Production
1. Check error logs in console
2. Verify S48 API availability
3. Check user.id availability
4. Verify storage/quotas
5. Contact AWS support if needed

---

## Success Criteria

✅ **All these must pass before considering implementation complete:**

1. Draft case creation works (no backend call)
2. Audio upload stored locally (no backend call)
3. Successful analysis triggers batch save
4. All pending objects saved to S48
5. Failed analysis clears Redux (no save)
6. Redux persist works across refreshes
7. Multiple files handled correctly
8. Old workflow still works (backward compatible)
9. No orphaned objects in S48 database
10. No errors in browser console

---

## Support & Debugging

### Common Issues & Fixes

**Issue:** tempCaseId is null
- **Cause:** Dispatch not working properly
- **Fix:** Check Redux store registration in index.js

**Issue:** Batch save creates case but no audio
- **Cause:** pendingObjects.audioObjects is empty
- **Fix:** Check addAudioToPendingObjects is being called after transcription

**Issue:** "Case object ID is required" error
- **Cause:** Real caseObjectId not obtained
- **Fix:** Check objectFunctions.createEmptyObjectV2 response

**Issue:** Analysis saves but UI doesn't update
- **Cause:** Redux dispatch not triggering UI re-render
- **Fix:** Verify setAnalysisId dispatch is called

---

## Questions?

Refer to:
- [IMPLEMENTATION_COMPLETE.md](IMPLEMENTATION_COMPLETE.md) - Full implementation details
- [QUICK_REFERENCE.md](QUICK_REFERENCE.md) - Code examples & usage
- [OPTIMIZATION_STRATEGY.md](OPTIMIZATION_STRATEGY.md) - Original design document

All documentation is in the workspace for easy reference!

---

**Status:** ✅ READY FOR TESTING & DEPLOYMENT
