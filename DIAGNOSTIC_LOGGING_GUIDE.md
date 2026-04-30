# Diagnostic Logging Guide - File Upload Debugging

## Problem
Files and file objects are not being uploaded/created despite code changes appearing correct. The process appears to run but silently fails.

## Solution
Added comprehensive console.log diagnostic statements throughout the upload pipeline to identify where the process breaks.

## Where Logs Are Added

### 1. **geminiService.js** - BEFORE batch save
**Location**: Line 62-75 (BEFORE batchSaveAllObjects is called)
```
🔍 DIAGNOSTIC: Full pendingObjects state:
  - videoSteps: X steps (or undefined/null)
  - audioObjects: X objects (or undefined/null)
  - mcqObjects: X objects
  - quickfireObjects: X objects
  - fullObject: [complete JSON structure]
```

**Why**: Shows if Redux pendingObjects are populated with files. If empty, files aren't being collected.

---

### 2. **geminiService.js** - File upload trigger check
**Location**: Line 115-120
```
🔍 DIAGNOSTIC: Files to upload? videoSteps=true/false, audioObjects=true/false
```

**Why**: Confirms we pass the conditional check before calling upload functions.

---

### 3. **geminiService.js** - Video upload result
**Location**: Line 125-132
```
🔍 DIAGNOSTIC: videoUploadResults type: [array|object|string], length: X
📊 X/X video files uploaded successfully, Y errors
```

**Why**: Shows what uploadVideoFilesToS3 actually returned and if it succeeded.

---

### 4. **s48BatchSaveService.js** - Video upload details
**Location**: uploadVideoFilesToS3() function
```
📹 Uploading X video step files to S3...
🔍 DIAGNOSTIC: videoSteps structure: [{id, title, filesCount}, ...]
🔍 DIAGNOSTIC: videoStepIds structure: [...]
```

**For each video:**
```
🔍 DIAGNOSTIC: Processing video step "STEP_NAME" with X files
🔍 DIAGNOSTIC: Matched stepIdInfo for "STEP_NAME": parentId=ID
  📤 Uploading video file: name.mp4 (size: X, type: video/mp4) to S3 (key: ...)
  ✅ Video file uploaded successfully. Result: {...}
  💾 Creating S48 file object with parentId: ID...
  🔍 DIAGNOSTIC: fileObj created with obId=ID (or undefined)
  ✅ S48 file object created: ID, dispatch result: {...}
```

**Why**: Tracks exact point of failure:
- If "Matched stepIdInfo" doesn't appear → step ID mismatch
- If "fileObj created with obId=undefined" → createEmptyObjectV2 returned nothing
- If "✅ Video file uploaded" doesn't appear → S3 upload failed

---

### 5. **s48BatchSaveService.js** - Audio upload details
Similar structure to video uploads at uploadAudioFilesToS3() function.

---

## How to Use

### Step 1: Run the analysis
1. Open browser DevTools (F12 → Console tab)
2. Upload a case with video/audio files
3. Start the AI analysis

### Step 2: Examine the logs
Look for these patterns:

#### ✅ **Healthy flow:**
```
🔍 DIAGNOSTIC: Full pendingObjects state:
  videoSteps: 2 steps
  audioObjects: 1 objects

🔍 DIAGNOSTIC: Files to upload? videoSteps=true, audioObjects=true

📹 Uploading 2 video step files to S3...
🔍 DIAGNOSTIC: Processing video step "Step 1" with 1 files
🔍 DIAGNOSTIC: Matched stepIdInfo for "Step 1": parentId=abc123
  📤 Uploading video file: surgery.mp4 (size: 52428800, type: video/mp4)...
  ✅ Video file uploaded successfully. Result: {...}
  🔍 DIAGNOSTIC: fileObj created with obId=def456
  ✅ S48 file object created: def456
```

#### 🔴 **Problem 1: No pending objects**
```
🔍 DIAGNOSTIC: Full pendingObjects state:
  videoSteps: undefined/null
  audioObjects: undefined/null
```
**Fix**: Redux isn't collecting files. Check where files are added to pendingObjects.

---

#### 🔴 **Problem 2: Upload function not called**
```
🔍 DIAGNOSTIC: Full pendingObjects state: (shows files)
🔍 DIAGNOSTIC: Files to upload? videoSteps=false, audioObjects=false
```
**Fix**: Conditional check is failing. Check pendingObjects structure.

---

#### 🔴 **Problem 3: S3 upload fails silently**
```
📹 Uploading 2 video step files to S3...
🔍 DIAGNOSTIC: Processing video step "Step 1" with 1 files
🔍 DIAGNOSTIC: Matched stepIdInfo for "Step 1": parentId=abc123
  📤 Uploading video file: surgery.mp4...
[NO "✅ Video file uploaded" message]
```
**Fix**: client.files.uploadFileRaw() is failing. Check S3 permissions/configuration.

---

#### 🔴 **Problem 4: S48 object creation fails**
```
  ✅ Video file uploaded successfully. Result: {...}
  💾 Creating S48 file object with parentId: abc123...
  🔍 DIAGNOSTIC: fileObj created with obId=undefined
  ⚠️ Failed to create S48 file object
```
**Fix**: objectFunctions.createEmptyObjectV2() returned no obId. Check object creation logic.

---

#### 🔴 **Problem 5: Redux dispatch fails**
```
  🔍 DIAGNOSTIC: fileObj created with obId=def456
  ✅ S48 file object created: def456, dispatch result: undefined/null
```
**Fix**: store.dispatch(saveObject()) isn't completing. Check Redux store integration.

---

## What to Share

When reporting issues, copy-paste the console output showing:
1. The DIAGNOSTIC logs
2. Any error messages
3. The last successful log message before failure

This will pinpoint exactly where the upload pipeline breaks.

---

## Files Modified
- [src/services/geminiService.js](src/services/geminiService.js) - Added pendingObjects validation + upload result logging
- [src/services/s48BatchSaveService.js](src/services/s48BatchSaveService.js) - Added detailed video/audio upload tracking
