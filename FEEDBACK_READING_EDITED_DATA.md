# 📚 Feedback Corrections - Reading Edited Analysis Data

## Problem Summary

After users save corrections in the feedback page, the application cannot read the edited/corrected analysis data. 

- ✅ **Before corrections:** Analysis data loads correctly
- ❌ **After corrections saved:** Cannot find edited data in database

## Root Cause

When corrections are saved (by the case creator), **two objects** are created/updated in the database:

| Object | Namespace | Contains |
|--------|-----------|----------|
| **AIOUTPUTS** | `AMO.USER.VFP.CASE.AIOUTPUTS` | Original + **corrected analysisData** (with markers removed) |
| **AllCorrections** | `AMO.USER.VFP.CASE.ALLCORRECTIONS` | Aggregate document with marked-up sections + individual corrections |

But `feedback.js` only looks for AIOUTPUTS and **doesn't handle the case where AIOUTPUTS might have updated analysisData**.

## Solution

The code needs to intelligently handle three scenarios:

### Scenario 1: No Corrections Yet (Initial Load)
```
User opens case → feedback.js searches outputsList
↓
Finds: AIOUTPUTS with original analysisData
↓
Returns: Original analysis data
```

### Scenario 2: Corrections Exist, But Created by Someone Else
```
User opens case → feedback.js searches outputsList
↓
Finds: AIOUTPUTS (original) + AllCorrections (aggregate with markers)
↓
Action: Can build corrected data from AllCorrections aggregate
```

### Scenario 3: Corrections Exist, Created by Case Creator
```
User (creator) opens case → feedback.js searches outputsList
↓
Finds: AIOUTPUTS (now has UPDATED analysisData with corrections applied)
     + AllCorrections (aggregate document)
↓
Action: Use the updated AIOUTPUTS analysisData directly
```

## Data Format Reference

### AIOUTPUTS analysisData Format (Original)
```javascript
{
  procedureSummary: "...",
  deepDive: [
    {
      category: "...",
      subheadings: [
        {
          title: "...",
          details: "..."
        }
      ]
    }
  ],
  mcqStructure: [...],
  quickfireStructure: [...]
}
```

### AIOUTPUTS analysisData Format (After Creator Edits)
```javascript
// SAME FORMAT as above, but with corrections applied:
{
  procedureSummary: "Corrected summary text here",
  deepDive: [
    {
      category: "Category Name",
      subheadings: [
        {
          title: "Corrected Title Here",
          details: "Corrected details with the new text..."  // Original text replaced
        }
      ]
    }
  ],
  mcqStructure: [
    {
      question: "Corrected question text",  // Original replaced
      options: {
        A: "Original option (or corrected if user edited)",
        // ...
      },
      correct_answer: "A",
      rationale: "Corrected rationale if user edited"
    }
  ]
}
```

**Key point:** The format is **identical** — only the text content changed. No markers (`|||correction|||`) in AIOUTPUTS.

### AllCorrections Aggregate Format
```javascript
{
  sections: [
    // FULL copy of original sections with |||correction||| markers
    {
      title: "Surgical Steps",
      steps: [
        {
          heading: "Step 1",
          description: "The surgeon |||correction||| inserts needle |||correction||| at angle..."
        }
      ]
    }
  ],
  corrections: [
    // Array of individual corrections made
    { selectedText: "made", correctedText: "inserts needle", ... }
  ],
  metadata: { totalCorrections: 5, timestamp: "...", ... }
}
```

## Implementation: How feedback.js Should Handle Reading

### Current (Broken) Logic
```javascript
const getAnalysisData = () => {
  // Only looks for AIOUTPUTS
  for (let i = 0; i < outputsList.length; i++) {
    const obj = outputsList[i];
    if (obj?.nameSpace === 'AMO.USER.VFP.CASE.AIOUTPUTS' && obj?.analysisData) {
      // Parses analysisData
      return parsedAnalysis;
    }
  }
  return undefined;
};
```

### Fixed Logic (What It Should Do)

```javascript
const getAnalysisData = () => {
  if (!outputsList || outputsList.length === 0) return undefined;
  
  let aiOutputsObject = null;
  let allCorrectionsObject = null;

  // STEP 1: Search for both AIOUTPUTS and AllCorrections
  for (let i = 0; i < outputsList.length; i++) {
    const obj = outputsList[i];
    
    if (obj?.nameSpace === 'AMO.USER.VFP.CASE.AIOUTPUTS' && obj?.analysisData) {
      aiOutputsObject = obj;
    }
    
    if (obj?.nameSpace === 'AMO.USER.VFP.CASE.ALLCORRECTIONS' && obj?.correctionsSections) {
      allCorrectionsObject = obj;
    }
  }

  // STEP 2: Prefer AIOUTPUTS (has corrections baked in if creator edited)
  if (aiOutputsObject?.analysisData) {
    try {
      const analysisStr = typeof aiOutputsObject.analysisData === 'string'
        ? aiOutputsObject.analysisData
        : JSON.stringify(aiOutputsObject.analysisData);
      const rawData = JSON.parse(analysisStr);
      const parsedAnalysis = parseGeminiAnalysis(rawData);
      console.log('[feedback.js] Using AIOUTPUTS analysisData');
      return parsedAnalysis;
    } catch (e) {
      console.error('Error parsing AIOUTPUTS analysisData:', e);
    }
  }

  // STEP 3: Fallback to building from AllCorrections if AIOUTPUTS fails
  if (allCorrectionsObject?.correctionsSections) {
    try {
      const sectionsStr = typeof allCorrectionsObject.correctionsSections === 'string'
        ? allCorrectionsObject.correctionsSections
        : JSON.stringify(allCorrectionsObject.correctionsSections);
      const sections = JSON.parse(sectionsStr);
      
      // Build analysisData structure from sections (remove markers)
      const correctedData = {
        sections: sections,
        procedureSummary: sections[0]?.summary || '',
        deepDive: sections,
        // ... rebuild as needed
      };
      
      const parsedAnalysis = parseGeminiAnalysis(correctedData);
      console.log('[feedback.js] Using AllCorrections aggregate data');
      return parsedAnalysis;
    } catch (e) {
      console.error('Error parsing AllCorrections data:', e);
    }
  }

  console.warn('[feedback.js] No valid analysis data found in outputsList');
  return undefined;
};
```

## Why It's Broken

1. **Only checks AIOUTPUTS** — doesn't look for AllCorrections
2. **Doesn't verify if analysisData was updated** — needs to check timestamp or version
3. **No fallback logic** — if one source fails, doesn't try the other
4. **Doesn't distinguish between original and corrected** — should check `analysisData` vs `analysisDataOriginal` if available

## What Gets Saved Where (Complete Reference)

### When User Saves Corrections:

**Saved to AIOUTPUTS (if user is creator):**
```
analysisData = JSON.stringify(correctedData)  // With corrections applied, no markers
analysisDataOriginal = <unchanged>  // Original data preserved
updatedAt = <timestamp>
```

**Saved to AllCorrections (always):**
```
correctionsSections = JSON.stringify(sections_with_markers)
correctionsArray = JSON.stringify(corrections)
correctionsMetadata = JSON.stringify(metadata)
```

**Saved as Individual Corrections (always):**
```
For each correction:
  - Creates object with nameSpace: 'AMO.USER.VFP.CORRECTION'
  - parentId = AllCorrections.obId
  - Stores: selectedText, correctedText, context, etc.
```

## Testing Checklist

- [ ] Load case → Initial analysis displays correctly
- [ ] Make a correction and save (as creator)
- [ ] Check browser console for: `[feedback.js] Using AIOUTPUTS analysisData`
- [ ] Corrected text appears in the UI
- [ ] Refresh page → Corrected data still loads
- [ ] Non-creator users can still see corrections
- [ ] Edit corrections again → Updates properly

## Key Files

- **[FEEDBACK_CORRECTIONS_ARCHITECTURE.md](FEEDBACK_CORRECTIONS_ARCHITECTURE.md)** — Full system design
- **[MCQ_EDITING_IMPLEMENTATION.md](MCQ_EDITING_IMPLEMENTATION.md)** — MCQ-specific handling
- **[src/services/s48CorrectionsService.js](src/services/s48CorrectionsService.js)** — Save logic
- **[pages/app/feedback.js](pages/app/feedback.js)** — Needs fixing ← YOU ARE HERE

## Common Issues

### Issue: "Cannot find edited MCQ questions"
**Cause:** MCQ stored in `sections[].mcq` but code looking for `sections[].mcqStructure`
**Fix:** Check field names match between save and read

### Issue: "Corrections not appearing after save"
**Cause:** Reading old AIOUTPUTS before it's updated
**Fix:** Clear cache, force refresh, or implement polling

### Issue: "Works for creator but not other users"
**Cause:** Non-creators can only see AllCorrections, not updated AIOUTPUTS
**Fix:** Implement fallback to rebuild from AllCorrections for non-creators

---

**Last updated:** January 11, 2026
**Status:** Documentation for fixing
**Related tags:** `amplify-gemini-setup`, `feedback-corrections`
