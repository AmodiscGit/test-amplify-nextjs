# Content Level Prop Debugging Guide - Updated

## Overview
This guide shows where to look in browser console logs to debug whether the `contentLevel` prop is being saved correctly to S48 video step objects.

## Two Upload Paths

### Path 1: Direct Editor.js Upload
1. User in **Editor.js** selects video
2. User selects content level
3. User creates title
4. Video queued with contentLevel
5. Click "Upload Videos"
6. Batch save to S48 with contentLevel in props

### Path 2: Home.js/Batch Save Path (MAIN PATH)
1. User in **home.js** uploads video via dialogue box
2. User confirms consent modal
3. User selects **content level** (NEW)
4. User enters title
5. Video queued in pending objects with contentLevel
6. Click "Save Case"
7. Batch save service creates S48 object with contentLevel in props

---

## Console Log Trace - HOME.JS PATH (Recommended for Testing)

### Step 1: Content Level Modal Shown
**Location:** home.js after user clicks "Upload Video"
```
User confirms consent modal
→ setContentLevelModalOpen(true) is called
```
✅ **What to check:** Modal appears with Level 1, 2, 3 options visible

---

### Step 2: User Selects Content Level
**Location:** ContentLevelSelector component
User clicks radio button for Level 2 or 3
```
State: selectedContentLevel = 2
```
✅ **What to check:** User can select all three options

---

### Step 3: Video Queued with ContentLevel
**Location:** home.js `createFullVideoStep()` → after content level confirmed
```
📹 Adding full video to pending objects (no S3 upload yet)...
[DEBUG] Adding video with contentLevel: 2
✅ Full video queued for batch save (ID: uuid-123)
```
✅ **What to check:** Is `contentLevel: 2` showing in logs?

---

### Step 4: Title Dialog Shown
**Location:** home.js `setTitleDialogOpen(true)`
```
User enters step title and confirms
→ handleTitleDialogConfirm() called
```
✅ **What to check:** Title dialog appears after content level selection

---

### Step 5: Case Saved - Batch Process Starts
**Location:** home.js `handleSaveAndUpload()` when "Save Case" clicked
```
🎬 Processing video steps from pending objects...
📦 Case ID: case-id-123
```
✅ **What to check:** Batch save initiated

---

### Step 6: Video Step Object Created in Batch Service
**Location:** src/services/s48BatchSaveService.js video step creation
```
🎬 Processing 1 video steps...
[DEBUG] Video step object cloned, has clone method: true
```
✅ **What to check:** Video step object created and cloned

---

### Step 7: Props Before ContentLevel Added
**Location:** s48BatchSaveService.js before props modification
```
[DEBUG] Props before contentLevel: [
  { key: "title", value: "Main Video" },
  { key: "stepNumber", value: "0" }
]
```
✅ **What to check:** Object has basic props

---

### Step 8: ContentLevel Prop Added to Props Array
**Location:** s48BatchSaveService.js contentLevel addition logic
```
[DEBUG] Adding contentLevel prop with value: 2
[DEBUG] Creating new contentLevel prop
[DEBUG] Props after contentLevel: [
  { key: "title", value: "Main Video" },
  { key: "stepNumber", value: "0" },
  { key: "contentLevel", value: "2" }
]
```
✅ **What to check:** 
- Is contentLevel value correct (matches what user selected)?
- Is prop in final props array?
- Is value a string ("2" not 2)?

---

### Step 9: Object Saved to S48 Backend
**Location:** s48BatchSaveService.js save dispatch
```
💾 Saving video step object immediately (required before file uploads): step-uuid-123
✅ Video step created and saved: step-uuid-123
```
✅ **What to check:** Video step saved without errors

---

### Step 10: Files Uploaded to S3
```
📤 Starting file uploads...
✅ Video file uploads complete: 1 files processed
```
✅ **What to check:** File upload after object save complete

---

## Console Log Trace - EDITOR.JS PATH

### Step 1: Video Queued with ContentLevel
**Location:** Editor.js `handleTitleDialogConfirm()`
```
[DEBUG] Video step queued with contentLevel: {
  title: "Incision and Exposure",
  contentLevel: 2,
  newStep: {...}
}
```

### Step 2: Upload Videos Button Clicked
**Location:** Editor.js `handleUploadEditorVideos()`
```
🎬 Queued videos to upload: [...]
[DEBUG] Video steps with contentLevel: [
  {
    title: "Incision and Exposure",
    contentLevel: 2,
    id: "uuid-123"
  }
]
```

### Step 3-9: Same as Home.js path (steps 6-9)
STEP object created, cloned, contentLevel added, saved

---

## Testing Checklist

### For HOME.JS Path (Main):
- [ ] Open case in home.js
- [ ] Upload video via dialogue box
- [ ] See consent modal → click confirm
- [ ] See content level modal with all 3 options
- [ ] Select Level 2 (yellow/amber)
- [ ] See "[DEBUG] Adding video with contentLevel: 2" in console
- [ ] Enter title for video step
- [ ] Click "Save Case"
- [ ] See batch save logs with contentLevel
- [ ] See "Props after contentLevel" log with the prop in array
- [ ] See "Saving video step object" and "Video file uploads complete"

### For EDITOR.JS Path:
- [ ] Open editor
- [ ] Click "Add Videos"
- [ ] Select video file
- [ ] Consent modal → confirm
- [ ] Content level modal → select Level 3
- [ ] Title dialog → enter title
- [ ] Click "Create Step"
- [ ] See "[DEBUG] Video step queued with contentLevel: 3" in console
- [ ] Click "Upload Videos"
- [ ] See all batch save logs with contentLevel

---

## Common Issues & Solutions

### ❌ Issue: No ContentLevel Log After Upload
**Symptoms:**
- "Adding video with contentLevel" log doesn't appear
- Props array doesn't include contentLevel

**Likely Cause:**
- User cancelled content level modal
- Modal wasn't shown (bug)

**Solution:**
- Check that modal opens after consent
- Select a content level explicitly
- Look at browser console for any errors

---

### ❌ Issue: ContentLevel Not in Final Props Array
**Symptoms:**
- Step 8 shows contentLevel being added
- Step 8 Props after doesn't include it

**Likely Cause:**
- Props array modified incorrectly
- videoData.contentLevel undefined

**Solution:**
- Check Step 3 - is contentLevel being passed?
- Verify videoData object has contentLevel property
- Check if Redux store has correct data

---

### ❌ Issue: Object Saved But Prop Not Appearing Later
**Symptoms:**
- All logs show contentLevel being saved correctly
- VideoPlayerComponent doesn't see the prop

**Likely Cause:**
- Prop saved but object refetch not getting latest data
- Redis cache issue

**Solution:**
- Try clearing browser cache
- Refresh page after upload
- Check if object fetch returns latest props

---

## Verifying in Browser

After upload completes, in browser console:

```javascript
// Get video step object
const state = store.getState();
const videoStepObId = 'the-obid-from-logs';
const videoStep = state.objects.objectData[videoStepObId];
console.log('Video Step Props:', videoStep.props);
```

Expected output:
```javascript
[
  { key: "title", value: "Main Video" },
  { key: "stepNumber", value: "0" },
  { key: "contentLevel", value: "2" }
]
```

---

## Files with Logging

| File | Logs |
|------|------|
| pages/app/home.js | Step 1, 3, 5 |
| src/services/s48BatchSaveService.js | Step 6, 7, 8, 9 |
| src/dashboardComponents/ContentLevelSelector.js | Selection tracking |
| src/dashboardComponents/VideoPlayerComponent.js | Readback of contentLevel |

---

## Key Insight
The contentLevel is now selected **in home.js** when the user uploads the video from the dialogue box. This is passed through Redux pending objects → batch save service → S48 object props.

