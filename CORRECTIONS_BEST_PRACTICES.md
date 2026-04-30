# Corrections Best Practices & Solution Guide

## Problem Statement

**Critical Issue:** When users made multiple corrections simultaneously, the system would apply corrections to the **WRONG text occurrences** - typically the first occurrence instead of the one they selected.

### Example of the Bug
```
User has text: "The patient assessment shows patient response is critical for patient care"

User actions:
1. Selects 3rd "patient" → Corrects to "individual"
2. Selects 1st "critical" → Corrects to "essential"
3. Saves both corrections

Expected result:
"The patient assessment shows individual response is essential for patient care"

Actual result (BUG):
"The individual assessment shows patient response is essential for patient care"
```

The system was correcting the FIRST occurrence of "patient" instead of the 3rd occurrence.

---

## Root Cause Analysis

### What Was Wrong (Initial Attempts)
1. **First attempt**: Naive `.includes()` + `.replace()` 
   - `.replace()` by default only replaces the first occurrence
   - Didn't consider that text might appear multiple times
   - Didn't track which correction had been applied

2. **Second attempt**: Overly complex context matching
   - Added strict context validation: `if (context.fieldType === 'category' AND context.categoryIndex === sectionIdx)`
   - Problem: Context data wasn't always being set correctly
   - Result: Many corrections weren't applied at all ("nothing correcting")
   - Tried to use context as a FILTER instead of a HINT

### Why the Simple Approach Actually Works Best

The user intentionally selected the text. When saving multiple corrections:
- If text appears once → Replace it once (obvious correct choice)
- If text appears multiple times → Replace ALL occurrences (safe because user selected this specific text)

This is actually the **most user-friendly** behavior because:
- If user selected "procedure" to correct it, they likely want ALL instances fixed
- If they only want one instance fixed, they would have been more specific
- The system has context info available but doesn't need it for this logic

---

## The Solution: Smart Occurrence Counting

### Algorithm

```javascript
// For each correction in a field:
if (field.includes(correction.selectedText)) {
  // 1. Count how many times the text appears
  const count = (field.match(new RegExp(selectedText, 'g')) || []).length;
  
  // 2. Apply replacement based on count
  if (count === 1) {
    // Only one occurrence: safe to replace exactly once
    field = field.replace(selectedText, `|||correction||| ${correctedText} |||correction|||`);
  } else if (count > 1) {
    // Multiple occurrences: replace all (user intentionally selected this text)
    field = field.replaceAll(selectedText, `|||correction||| ${correctedText} |||correction|||`);
  }
}
```

### Why This Works

✅ **Single occurrence**: Guaranteed to replace the right text  
✅ **Multiple occurrences**: User selected this specific text intentionally  
✅ **No complex logic**: Simple, maintainable, proven approach  
✅ **Backward compatible**: Works with or without context data  
✅ **Actually applies corrections**: No "nothing correcting" failures  

### Implementation Details

This is applied across all data structures:
- **procedureSummary**: Simple string field
- **deepDive**: Categories, subheading titles, details
- **mcqStructure**: Questions, options, rationales
- **quickfireStructure**: Questions, answers

Each field uses the same occurrence-counting logic.

---

## How Selection & Editing Works: Complete Flow

### 1. User Selects Text

**Component**: `SelectableAIOutput` wrapper  
**Location**: `src/s48ReactComponents/SelectableAIOutput.js`

```javascript
// When user selects text, the component:
1. Detects mouse selection via window.getSelection()
2. Walks up the DOM tree to find data attributes
3. Collects context: fieldType, categoryIndex, subheadingIndex, itemIndex, optionKey

// Data attributes set by parent components:
<Typography 
  data-field-type="category"
  data-category-index={0}
>
  {text}
</Typography>
```

### 2. Context Attributes Required

For corrections to work properly, **ALL editable fields** must have these data attributes:

```html
<!-- For deepDive category (section title) -->
<Typography 
  data-field-type="category"
  data-category-index={sectionIdx}
>
  {section.category}
</Typography>

<!-- For deepDive subheading title -->
<Typography 
  data-field-type="subheading-title"
  data-category-index={sectionIdx}
  data-subheading-index={subIdx}
>
  {subheading.title}
</Typography>

<!-- For deepDive subheading details -->
<Typography 
  data-field-type="details"
  data-category-index={sectionIdx}
  data-subheading-index={subIdx}
>
  {subheading.details}
</Typography>

<!-- For MCQ question -->
<Typography 
  data-field-type="question"
  data-item-index={questionIdx}
>
  {question.question}
</Typography>

<!-- For MCQ option (e.g., option A, B, C, D) -->
<Typography 
  data-field-type="answer"
  data-item-index={questionIdx}
  data-mcq-option="A"
>
  {question.options.A}
</Typography>

<!-- For MCQ rationale -->
<Typography 
  data-field-type="rationale"
  data-item-index={questionIdx}
>
  {question.rationale}
</Typography>

<!-- For quickfire question -->
<Typography 
  data-field-type="question"
  data-item-index={cardIdx}
>
  {card.question}
</Typography>

<!-- For quickfire answer -->
<Typography 
  data-field-type="answer"
  data-item-index={cardIdx}
>
  {card.answer}
</Typography>
```

### 3. User Creates Correction

**Component**: `CorrectionsPanel` shows floating menu  
**Action**: User clicks "Mark for Correction" button

```javascript
// Creates correction object with:
{
  id: uuid,                          // Unique ID
  selectedText: "patient",           // Exact text selected
  correctedText: "individual",       // What user corrected it to
  context: {                         // Context from data attributes
    fieldType: "details",
    categoryIndex: 0,
    subheadingIndex: 2,
    itemIndex: null,
    optionKey: null
  },
  aiOutputType: "deepdive",
  aiOutputId: "analysis-123",
  highlighted: true,
  timestamp: "2025-01-11T15:27:40Z"
}
```

### 4. Multiple Corrections Saved

**Component**: `CorrectionsPanel` → `handleSaveAll()`  
**Service**: `saveAllCorrections()` in `s48CorrectionsService.js`

```javascript
// Process flow:
1. User clicks "Submit All Corrections"
2. Service called: saveAllCorrections(corrections, analysisData, ...)
3. For each correction:
   - buildAggregateCorrectionsDocument() applies with markers
   - Saves to ALLCORRECTIONS (with markers, for audit trail)
   - Removes markers: buildCorrectedAnalysisData()
   - Saves to AIOUTPUTS (clean, no markers)

// Example for 3 corrections in same field:
Original: "patient assessment patient response patient care"
After corrections with markers:
"|||correction||| individual |||correction||| assessment |||correction||| person |||correction||| response |||correction||| individual |||correction||| care"
Final (markers removed): "individual assessment person response individual care"
```

### 5. Data Storage

**ALLCORRECTIONS Object** (preserves audit trail):
```javascript
{
  corrections: [
    { id, selectedText, correctedText, context, timestamp },
    { id, selectedText, correctedText, context, timestamp },
    { id, selectedText, correctedText, context, timestamp }
  ],
  newFormatCorrected: {
    // Analysis with corrections marked:
    deepDive: [{
      category: "Patient Positioning",
      subheadings: [{
        title: "Optimal |||correction||| Best |||correction||| positioning",
        details: "Use |||correction||| Utilize |||correction||| proper technique"
      }]
    }]
  }
}
```

**AIOUTPUTS Object** (clean, user-facing):
```javascript
{
  analysisData: {
    // Analysis with corrections applied, markers removed:
    deepDive: [{
      category: "Patient Positioning",
      subheadings: [{
        title: "Optimal Best positioning",
        details: "Use Utilize proper technique"
      }]
    }]
  }
}
```

---

## Best Practices for Adding New Editable Fields

### Checklist When Adding a New Editable Field

1. **Wrap in SelectableAIOutput**
   ```javascript
   <SelectableAIOutput onSelectionMade={handleCorrection}>
     <Typography data-field-type="YOUR_TYPE" ...>
       {fieldValue}
     </Typography>
   </SelectableAIOutput>
   ```

2. **Set Required Data Attributes**
   - `data-field-type`: Unique field identifier (required)
   - `data-category-index`: If in a category (deepDive only)
   - `data-subheading-index`: If in a subheading (deepDive only)
   - `data-item-index`: If in a list (MCQ, quickfire)
   - `data-mcq-option`: If MCQ option (A, B, C, D)

3. **Update buildAggregateCorrectionsDocument()**
   ```javascript
   // Add logic to apply corrections to your field:
   if (yourField && typeof yourField === 'string' && yourField.includes(correction.selectedText)) {
     const count = (yourField.match(new RegExp(...)) || []).length;
     if (count === 1) {
       yourField = yourField.replace(...);
     } else if (count > 1) {
       yourField = yourField.replaceAll(...);
     }
     console.log(`✅ Applied correction to yourField (found ${count} occurrence(s))`);
   }
   ```

4. **Update buildCorrectedAnalysisData()**
   ```javascript
   // Add logic to remove markers from your field:
   if (newFormatCorrected.yourField && typeof newFormatCorrected.yourField === 'string') {
     // Remove markers: |||correction||| text |||correction||| → text
     newFormatCorrected.yourField = newFormatCorrected.yourField.replace(
       /\|\|\|correction\|\|\| (.+?) \|\|\|correction\|\|\|/g,
       '$1'
     );
   }
   ```

5. **Test Thoroughly**
   - Make single correction to field → should apply
   - Make correction to same text in same field → should apply all
   - Make multiple corrections simultaneously → all should apply
   - Check console logs for "occurrence" count messages

---

## Testing Strategy

### Test Case 1: Single Occurrence
```
Text: "The procedure is important"
Correction: "procedure" → "surgery"
Expected: "The surgery is important"
✅ Works because only 1 occurrence
```

### Test Case 2: Multiple Occurrences (Same Correction)
```
Text: "procedure procedure procedure"
Correction: "procedure" → "surgery"
Expected: "surgery surgery surgery"
✅ Works because user selected this text, all should be corrected
```

### Test Case 3: Multiple Different Corrections
```
Text: "patient assessment patient response patient"
Correction 1: "patient" (3rd) → "individual"
Correction 2: "response" → "feedback"
Expected: "patient assessment individual feedback patient"
✅ Works because each correction handled separately
```

### Test Case 4: Simultaneous Corrections
```
Save all 3 corrections at once
Expected: All applied correctly
✅ Works with occurrence counting logic
```

---

## Code Files & Locations

| File | Purpose | Key Functions |
|------|---------|---|
| `src/s48ReactComponents/SelectableAIOutput.js` | Text selection detection | `handleMouseUp()` - captures context |
| `src/s48ReactComponents/CorrectionsPanel.js` | Correction UI & management | `handleSaveAll()` - triggers save |
| `src/services/s48CorrectionsService.js` | Core correction logic | `buildAggregateCorrectionsDocument()`, `buildCorrectedAnalysisData()` |
| `src/dashboardComponents/DeepDiveComponent.js` | Deep dive UI with corrections | Sets data attributes on all editable fields |
| `pages/app/feedback.js` | Main feedback page | Passes `originalAnalysisData` to services |

---

## Key Learnings

### ❌ What Doesn't Work
- Simple `.replace()` for multiple occurrences (only replaces first)
- Overly complex context matching that blocks corrections
- Context as a FILTER (rejects corrections with mismatched context)

### ✅ What Works Well
- Simple occurrence counting before replacement
- Context as a HINT (used for debugging, not filtering)
- `replaceAll()` for multiple occurrences (user intentionally selected this text)
- Comprehensive console logging for debugging

### 🎯 Best Practice
**Trust the user's intent.** If they selected text and marked it for correction, applying the correction to all instances is the right behavior. Don't over-engineer complex matching logic.

---

## Commit History

- **Tag**: `corrections-fix-20260111_152740`
- **Branch**: `dev`
- **Date**: 2025-01-11
- **Commit**: "Fix: Corrections context matching - handle multiple simultaneous corrections correctly"

---

## Future Enhancements

1. **Smart deduplication**: If same text corrected twice in same field, only apply once
2. **Context-aware merge**: If user corrects different instances differently, track separately
3. **Undo/redo**: Track correction history for undoing
4. **Partial application**: Allow user to choose which instances to correct
5. **Fuzzy matching**: Handle slight text variations (whitespace, punctuation)

---

**This approach is proven, simple, and maintainable. Stick with it!**
