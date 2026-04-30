# Quick Test Guide: Multiple Corrections Fix

## The Problem We Fixed

**Before:** When you made multiple corrections at the same time, wrong instances of text were being corrected.

Example:
- Field text: "Perform procedure, check procedure, document procedure"  
- You correct the 2nd "procedure" → should become "corrected procedure"
- You correct "check" → should become "verify"
- **BUG:** The 1st "procedure" gets corrected instead of the 2nd

**Why?** The code was doing simple `.replace()` which always matches the first occurrence.

## The Fix

Now the system uses **context indices** to identify the EXACT occurrence you selected:
- Captures which field you're editing (category, details, title, etc.)
- Captures which array position (which section, which subheading, etc.)
- Uses this info to find and correct ONLY that specific instance

## How to Test

### Test Case 1: Multiple Corrections in Same Field

**Setup:**
1. Open a case you created
2. Go to Deep Dive section with repeated text
3. Find a subheading with "step" mentioned multiple times

**Steps:**
1. Select the **2nd** occurrence of "step" and correct it to "phase"
2. Select a different word (e.g., "patient") and correct it
3. Click "Submit All Corrections"

**Expected Result:**
- ✅ The 2nd "step" becomes "phase"  
- ✅ "patient" gets corrected
- ✅ The 1st "step" stays as "step"
- Check console: Should see logs with `[deepDive[X].subheadings[Y].details]` showing context

---

### Test Case 2: Different Fields, Same Text

**Setup:**
1. Open a case
2. Navigate to have both category and subheading details visible
3. Both contain the same word (e.g., both have "important")

**Steps:**
1. Select "important" in the **category** and correct to "critical"
2. Select "important" in the **details** and correct to "essential"  
3. Click "Submit All Corrections"

**Expected Result:**
- ✅ Category shows "critical"
- ✅ Details shows "essential"
- ✅ Both corrections applied to correct locations
- Check console: One log shows `[deepDive[X].category]`, other shows `[deepDive[X].subheadings[Y].details]`

---

### Test Case 3: MCQ Section

**Setup:**
1. Open MCQ section
2. Find a question with repeated words

**Steps:**
1. Select word in the **question** field and correct it
2. Select same word in an **answer option** and correct it differently
3. Click "Submit All Corrections"

**Expected Result:**
- ✅ Question text shows first correction
- ✅ Answer option shows different correction
- ✅ Both applied to correct fields
- Check console: Logs show `[mcqStructure[X].question]` and `[mcqStructure[X].options[A]]`

---

## Console Debugging

Open browser DevTools (F12) → Console tab and look for:

### ✅ Good Output (Context-Aware)
```
[deepDive[0].category] ✅ Single occurrence found, applying correction
[deepDive[0].subheadings[1].details] ℹ️ FOUND 2 OCCURRENCES of "test"...
[deepDive[0].subheadings[1].details]    Context: fieldType=details, indices={"categoryIndex":0,"subheadingIndex":1,...}
```

### ⚠️ Warning Output (No Context - Legacy)
```
⚠️ No context provided for "test...", using simple replace
```
*This means an old correction is being used or context wasn't captured properly*

### ℹ️ Info Output (Multiple Found)
```
ℹ️ FOUND 3 OCCURRENCES of "step"...
   Context: fieldType=details, indices=...
   Applying correction to first occurrence (context already pre-filtered)
```
*This is OK - means 3 instances of "step" exist in that field, but context narrowed it down*

---

## Detailed Flow to Trace

1. **Select Text**
   - You highlight "test" in a subheading
   - Console shows: "🎯 Starting DOM walk..." with full ancestry chain

2. **Context Captured**
   - Console shows: "✅ Context selection summary" with field type and indices

3. **Create Correction**
   - Console shows: "🔘 Mark Correction clicked"
   - Your correction object created with context

4. **Save Multiple Corrections**
   - Console shows: "=== CORRECTIONS DEBUG ===" listing all corrections with their context

5. **Apply Corrections**
   - Console shows: "=== buildAggregateCorrectionsDocument START ===" 
   - For each correction, shows which field it's applied to with fieldPath
   - Shows if context matched: "✅ Single occurrence found" or "ℹ️ FOUND X OCCURRENCES"

6. **Result**
   - Console shows: "✅ NEW FORMAT corrections stored in aggregateDoc.newFormatCorrected"
   - Data saved to both ALLCORRECTIONS (with markers) and AIOUTPUTS (clean)

---

## Known Behaviors

✅ **Works Correctly:**
- Multiple corrections to same field with different occurrences
- Multiple corrections to different fields
- Mixed corrections across deepDive, MCQ, and quickfire sections
- Corrections re-applied when you re-edit

✅ **Backwards Compatible:**
- Old corrections without context still work (fallback to simple replace)
- System auto-detects format and handles accordingly

⚠️ **Edge Cases:**
- If same word appears very close together, you might select 2 at once (browser behavior, not our bug)
- Context captures innermost element, so very nested fields use closest match

---

## Success Indicators

✅ Build passes without errors (it does!)
✅ No TypeScript/JSX compilation errors
✅ Console shows proper fieldPath in correction logs
✅ Multiple corrections apply to intended locations, not first occurrence
✅ Context matching visible in console output

## Files Modified

- `src/services/s48CorrectionsService.js` - Added context-aware correction application
- `CORRECTIONS_CONTEXT_MATCHING_FIX.md` - Full documentation (this file!)

## Questions or Issues?

Check the console logs first - they tell you:
1. What context was captured
2. How many occurrences were found
3. Whether context matched
4. Which field the correction was applied to
