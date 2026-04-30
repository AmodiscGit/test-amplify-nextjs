# Content Level Prop Debugging Guide

## Overview
This guide shows where to look in browser console logs to debug whether the `contentLevel` prop is being saved correctly to S48 video step objects.

## Flow
1. **home.js** - User uploads video and selects content level
2. **Pending objects Redux** - Video queued with contentLevel
3. **s48BatchSaveService.js** - Batch save creates S48 object with contentLevel prop
4. **VideoPlayerComponent** - Video displays and shows warning if Level 2/3

---

## Console Log Trace (In Order)

### 1. Video Step Queued
**Location:** Editor.js `handleTitleDialogConfirm()`
```
[DEBUG] Video step queued with contentLevel: {
  title: "Incision and Exposure",
  contentLevel: 2,
  newStep: {...}
}
```
✅ **What to check:** Is `contentLevel` showing the correct value (1, 2, or 3)?

---

### 2. Upload Button Clicked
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
📦 Case ID: case-id-123
📋 Case Object: {...}
👤 User ID: user-id-123
```
✅ **What to check:** 
- Is contentLevel present in all steps?
- Are Case ID, Case Object, and User ID all present?

---

### 3. STEP Object Created
**Location:** Editor.js video upload loop, after `createEmptyObjectV2()`
```
📹 Creating STEP object 1/1
✅ STEP object created with obId: step-uuid-123
```
✅ **What to check:** Object was created successfully with an obId

---

### 4. Object Cloned (S48 Pattern)
**Location:** Editor.js, right after object creation
```
[DEBUG] Step object cloned, has clone method: true
   Title: Incision and Exposure
   Step Number: 1
[DEBUG] Props before contentLevel: [
  { key: "title", value: "Incision and Exposure" },
  { key: "stepNumber", value: "1" }
]
```
✅ **What to check:** 
- Does the cloned object have a `clone()` method?
- Are existing props being carried over?

---

### 5. ContentLevel Prop Added
**Location:** Editor.js, in the props modification section
```
[DEBUG] Adding contentLevel prop with value: 2
[DEBUG] Creating new contentLevel prop
[DEBUG] Props after contentLevel: [
  { key: "title", value: "Incision and Exposure" },
  { key: "stepNumber", value: "1" },
  { key: "contentLevel", value: "2" }
]
```
✅ **What to check:** 
- Is the contentLevel value correct?
- Is a NEW prop being created (or was it updating existing)?
- Is the prop in the final props array?

---

### 6. Object Saved to Backend
**Location:** Editor.js, before `dispatch(objectFunctions.saveObject())`
```
💾 Saving STEP object to S48 backend...
[DEBUG] Object being saved: {
  obId: "step-uuid-123",
  title: "Incision and Exposure",
  stepNumber: "1",
  contentLevel: "2",
  propsCount: 3
}
✅ STEP object saved to backend
```
✅ **What to check:** 
- Is contentLevel showing in the saved object?
- Is propsCount = 3 (title, stepNumber, contentLevel)?
- Did save complete without errors?

---

## Common Issues & Solutions

### ❌ Issue: ContentLevel Not in Final Props Array
**Symptoms:**
- Step 4 (Props before) doesn't include contentLevel
- Step 5 shows "contentLevel: undefined"

**Likely Cause:** 
- User never selected a content level (modal was skipped)
- Modal was cancelled

**Solution:**
- Check Step 2 logs - is contentLevel being passed to handleTitleDialogConfirm()?
- User should re-do upload and explicitly select Level 1, 2, or 3

---

### ❌ Issue: Props Array Missing Entirely
**Symptoms:**
- Step 4 shows `[DEBUG] Props array was missing, created new one`
- Only contentLevel in final props, no title/stepNumber

**Likely Cause:**
- createEmptyObjectV2 returned object with empty props
- Props are being stored differently (not as array)

**Solution:**
- Check if S48 object stores props as object instead of array
- May need to modify prop addition logic

---

### ❌ Issue: Object Not Saving
**Symptoms:**
- No logs after "Saving STEP object to S48 backend..."
- Console shows error after that point

**Likely Cause:**
- dispatch(objectFunctions.saveObject()) failed
- Redux action errored

**Solution:**
- Check browser console for full error stack
- Look for Redux errors or saveObject errors
- Verify user has permission to save

---

### ❌ Issue: Prop Saved But Not Appearing on Video Object Later
**Symptoms:**
- All logs show contentLevel being saved correctly
- VideoPlayerComponent doesn't see the prop

**Likely Cause:**
- Prop was saved but then overwritten during file upload
- Object fetch from backend not including latest props
- Props array not being persisted correctly

**Solution:**
- Check if `uploadVideoFilesToS3` modifies the object after save
- Verify props are returned from backend correctly
- Try fetching the object directly to see if prop exists

---

## How to Check the Saved Object in Browser

After uploading, in browser console:

```javascript
// Get the video step object from Redux
const state = store.getState();
const videoStepId = 'your-step-obid';
const videoStep = state.objects.objectData[videoStepId];
console.log('Video Step Props:', videoStep.props);
```

Expected output:
```javascript
[
  { key: "title", value: "Incision and Exposure" },
  { key: "stepNumber", value: "1" },
  { key: "contentLevel", value: "2" }
]
```

---

## Quick Reference: What Each Log Means

| Log | Meaning |
|-----|---------|
| `[DEBUG] Video step queued` | Queuing phase - contentLevel captured from UI |
| `[DEBUG] Video steps with contentLevel` | Upload phase - checking queue before sending to backend |
| `[DEBUG] Step object cloned` | Cloning S48 object (part of save pattern) |
| `[DEBUG] Props before contentLevel` | Showing existing props before our modification |
| `[DEBUG] Adding contentLevel prop` | About to add the prop |
| `[DEBUG] Props after contentLevel` | Final props array that will be saved |
| `[DEBUG] Object being saved` | Final object snapshot before dispatch |

---

## Testing Steps

1. **Open Editor**
2. **Select a case**
3. **Open browser DevTools Console**
4. **Upload a video:**
   - Click "Add Videos"
   - Drag/drop or select video file
   - Consent modal → click confirm
   - Content level modal → select Level 2 or 3
   - Title dialog → enter title, confirm
   - Video appears in queue
5. **Click "Upload Videos" button**
6. **Watch console logs appear in order**
7. **Verify each step shows correct contentLevel**

---

## Files with Logging

- `pages/app/editor.js` - Main logging (steps 1, 2, 3, 4, 5, 6)
- `src/config/contentLevelConfig.js` - No logging yet
- `src/dashboardComponents/ContentLevelSelector.js` - No logging (just UI)
- `src/dashboardComponents/VideoPlayerComponent.js` - Has readback logging

If prop is saved but not showing in VideoPlayerComponent, also check that file's logs about extracting contentLevel from props.

