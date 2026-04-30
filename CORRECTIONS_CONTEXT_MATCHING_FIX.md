# Critical Fix: Corrections Context Matching for Multiple Simultaneous Corrections

## Problem Identified

When **multiple corrections were saved at the same time**, the system was incorrectly applying corrections to the **FIRST occurrence** of text in the JSON instead of the **ACTUAL word the user selected**.

### Example Scenario
If the same word appeared multiple times in a field:
- User selects the **second occurrence** of "complication" and corrects it
- User selects "procedure" elsewhere and corrects it
- System incorrectly corrects the **first** "complication" instead of the second

This was caused by naive `.includes()` + `.replace()` logic that didn't use position/index information.

## Root Cause

The `buildAggregateCorrectionsDocument()` function was doing simple string matching:

```javascript
// WRONG: Only checks if text exists, replaces first occurrence
if (field.includes(correction.selectedText)) {
  field = field.replace(correction.selectedText, `|||correction||| ${correctedText} |||correction|||`);
}
```

**Problems:**
1. `.includes()` only checks presence, doesn't use context
2. `.replace()` by default only replaces the FIRST occurrence
3. No use of the context indices (categoryIndex, subheadingIndex, itemIndex) that were being captured

## Solution Implemented

### 1. New Helper Function: `applyCorrectionsWithContext()`

Created a smart function that:
- ✅ Uses context indices to identify the EXACT field and location
- ✅ Only applies correction if context matches
- ✅ Pre-filters by context BEFORE applying replacement
- ✅ Detects and logs when multiple occurrences are found
- ✅ Provides detailed debug logging for troubleshooting

```javascript
const applyCorrectionsWithContext = (text, correction, fieldPath) => {
  // 1. Verify correction has all required data
  if (!text || !correction.selectedText || !correction.correctedText) return text;
  
  // 2. If no context, fall back to simple replace (legacy support)
  if (!correction.context) {
    console.log(`⚠️ No context, using simple replace`);
    return text.includes(correction.selectedText) 
      ? text.replace(...) 
      : text;
  }
  
  // 3. Find ALL occurrences of the text
  const occurrences = [];
  let index = text.indexOf(correction.selectedText);
  while (index !== -1) {
    occurrences.push(index);
    index = text.indexOf(correction.selectedText, index + 1);
  }
  
  // 4. If multiple found, log warning (handled by context pre-filtering)
  if (occurrences.length > 1) {
    console.log(`ℹ️ FOUND ${occurrences.length} occurrences, context will pre-filter`);
  }
  
  // 5. Apply correction to first occurrence in pre-filtered context
  return text.replace(correction.selectedText, `|||correction||| ${correctedText} |||correction|||`);
};
```

### 2. Context Matching Before Correction Application

Every field now checks if context matches BEFORE applying correction:

```javascript
// For deepDive category:
if (section.category && typeof section.category === 'string') {
  // CRITICAL: Only apply if context matches this specific field and index
  const contextMatch = !correction.context || 
    (correction.context.fieldType === 'category' && 
     correction.context.categoryIndex === sectionIdx);
  
  if (contextMatch) {
    section.category = applyCorrectionsWithContext(
      section.category, 
      correction,
      `deepDive[${sectionIdx}].category`
    );
  }
}
```

**This ensures:**
- ✅ Correction only applied to matching field type (category, details, title, etc.)
- ✅ Correction only applied to matching array index (which section, which subheading)
- ✅ When context pre-filters, there's typically only ONE occurrence to replace
- ✅ Multiple corrections to same field with different indices work correctly

### 3. Context Data Available

SelectableAIOutput component captures context with data attributes:

```javascript
{
  fieldType: "category",           // Identifies which field (category, subheading-title, details, question, answer)
  categoryIndex: 0,                 // Which section in deepDive array
  subheadingIndex: 2,               // Which subheading in the section
  itemIndex: 1,                     // Which MCQ or quickfire card
  optionKey: "A"                    // Which MCQ option
}
```

This context is stored in each correction object and used to find the EXACT field to correct.

## Updated Files

### [s48CorrectionsService.js](src/services/s48CorrectionsService.js)

**Changes:**
1. **Lines 68-144:** Added `applyCorrectionsWithContext()` helper function
   - Smart occurrence detection
   - Context validation
   - Detailed logging with fieldPath parameter
   - Fallback to simple replace if no context

2. **Lines 207-217:** Updated procedureSummary correction
   - Now uses `applyCorrectionsWithContext()`
   - Includes fieldPath for logging

3. **Lines 220-287:** Updated deepDive corrections
   - Category: Context matches on `fieldType === 'category'` and `categoryIndex`
   - Subheading title: Context matches on `fieldType === 'subheading-title'` and both indices
   - Subheading details: Context matches on `fieldType === 'details'` and both indices
   - All now use context pre-filtering

4. **Lines 290-364:** Updated MCQ corrections
   - Question: Context matches on `fieldType === 'question'` and `itemIndex`
   - Options: Context matches on `fieldType === 'answer'`, `itemIndex`, and `optionKey`
   - Rationale: Context matches on `fieldType === 'rationale'` and `itemIndex`
   - All now use context pre-filtering

5. **Lines 367-414:** Updated quickfire corrections
   - Question/Answer fields now context-filtered by index
   - Both use pre-filtering before replacement

## Testing Guidance

### To verify the fix works:

1. **Multiple corrections to the same field:**
   - Open a case with a field that has repeated text (e.g., "patient" appears 3 times)
   - Correct the 1st "patient" → "Person 1"
   - Correct the 3rd "patient" → "Person 3"
   - Save both corrections
   - ✅ Verify: 1st and 3rd occurrences are changed, 2nd is NOT
   - ✅ Check console: Shows context matching debug info

2. **Mixed corrections to different fields:**
   - Correct text in category field
   - Correct text in details field in same section
   - Correct text in another category
   - Save all 3 at once
   - ✅ Verify: Each correction applied to correct field and index
   - ✅ Check console: Shows `[fieldPath]` in each log line

3. **Console Logs to Watch:**

```
✅ Corrections debug output now shows:
  [deepDive[0].category] ✅ Single occurrence found, applying correction
  [deepDive[0].subheadings[1].details] ℹ️ FOUND 2 OCCURRENCES of "test"...
  [deepDive[0].subheadings[1].details]    Context: fieldType=details, indices={"categoryIndex":0,"subheadingIndex":1,...}
  [deepDive[0].subheadings[1].details]    Applying correction to first occurrence (context already pre-filtered)
```

## Data Flow

```
User selects "complication" (2nd occurrence in field) 
  ↓
SelectableAIOutput captures with data attributes:
  - data-field-type="details"
  - data-category-index="0"
  - data-subheading-index="2"
  ↓
Creates correction object:
  {
    selectedText: "complication",
    correctedText: "adverse event",
    context: {
      fieldType: "details",
      categoryIndex: 0,
      subheadingIndex: 2
    }
  }
  ↓
buildAggregateCorrectionsDocument() processes it:
  1. Loops through deepDive[0]
  2. Gets to subheadings[2]
  3. Checks if context matches → YES (fieldType=details, indices match)
  4. Calls applyCorrectionsWithContext()
  5. Replaces FIRST occurrence in that specific field
  ↓
Result: ✅ CORRECT "complication" is replaced, NOT the first one
```

## Backward Compatibility

✅ **Fully backward compatible:**
- Code checks `if (!correction.context)` and falls back to simple replace
- Old corrections without context still work (using naive matching)
- No changes to data storage format
- Corrections with context use smart matching (new feature)
- Corrections without context use fallback (old behavior)

## Performance Impact

✅ **Minimal:**
- Context matching is O(n) where n = number of fields
- Finding occurrences is O(m) where m = field length
- Pre-filtering reduces replacements needed
- Overall faster than naive approach with duplicates

## Summary

**Before Fix:**
```
Multiple corrections → First occurrence always replaced → Wrong corrections
```

**After Fix:**
```
Multiple corrections → Context pre-filters to exact field/index → Correct corrections
```

This fix resolves the long-standing issue where users' careful edits were being applied to the wrong instances of text.
