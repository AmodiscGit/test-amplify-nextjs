# Deep Dive Item Corrections Fix

## Problem

Deep Dive item corrections (like "Hip Fib Joint Angle") were not persisting after save + refresh, while other Deep Dive corrections (headings, steps) worked fine.

### Root Causes

**Issue 1: Item Name Storage Flexibility**
- Items can store their name/label in multiple places:
  - `item.name` - Standard property
  - `item.heading` - Alternative property  
  - `item[firstKey]` - Dynamic key (first property of the item object)
- Deep Dive renders items using: `item.name || item.heading || item[Object.keys(item)[0]]`
- Correction matching ONLY checked `item.name` → Missing items stored under other keys

**Issue 2: Marker Cleanup Incomplete**
- `buildCorrectedAnalysisData()` only removed markers from:
  - `item.name`
  - `item.description`
- Missing cleanup for `item.heading` and `item[dynamicKey]`
- Caused markers to remain in display or never apply in the first place

**Issue 3: Inconsistent Data Attributes**
- Typography elements didn't have `data-field-type` and `data-item-index` directly
- They were only on parent AccordionSummary
- Context capture could be unreliable depending on exact selection

## Solution Implemented

### 1. Enhanced Item Name Matching in `buildAggregateCorrectionsDocument()`

**File:** [src/services/s48CorrectionsService.js](src/services/s48CorrectionsService.js)

When `fieldType === 'name'`, now checks all three possible name sources in order:
```javascript
const possibleNameSources = [
  { key: 'name', value: item.name },
  { key: 'heading', value: item.heading },
  { key: firstKey, value: item[firstKey] }
];

for (const source of possibleNameSources) {
  if (source.value && typeof source.value === 'string' && source.value.includes(correction.selectedText)) {
    // Apply correction to whatever source contains the text
    item[source.key] = correctedValue;
    break;
  }
}
```

### 2. Complete Marker Cleanup in `buildCorrectedAnalysisData()`

**File:** [src/services/s48CorrectionsService.js](src/services/s48CorrectionsService.js)

Now removes markers from ALL item name sources:
- `item.name`
- `item.heading`
- `item[firstKey]` (dynamic key)
- Plus existing `item.description` cleanup

Ensures markers are completely removed before display.

### 3. Added Direct Data Attributes to Item Typography

**File:** [src/dashboardComponents/DeepDiveComponent.js](src/dashboardComponents/DeepDiveComponent.js)

Typography elements now have data attributes directly:
```jsx
<Typography 
  variant="h6" 
  sx={{ fontWeight: 'bold', color: '#1976d2', userSelect: 'text' }} 
  data-field-type="name" 
  data-item-index={idx}
>
  {item.name || item.heading || item[Object.keys(item)[0]]}
</Typography>
```

This ensures context capture finds the attributes even with direct selection on Typography.

## Testing the Fix

1. **Test with Deep Dive items**: Select an item name (e.g., "Hip Fib Joint Angle")
2. **Save correction** using the CorrectionsPanel
3. **Refresh the page** (or wait for refreshTrigger)
4. **Verify**: Corrected text should appear in the Deep Dive component

### What Should Work Now

✅ Item names stored in `item.name` property
✅ Item names stored in `item.heading` property  
✅ Item names stored in dynamic first key of item object
✅ Item descriptions still work as before
✅ Markers properly removed from all sources
✅ Context capture reliable with direct data attributes on Typography

## Files Modified

- [src/services/s48CorrectionsService.js](src/services/s48CorrectionsService.js)
  - Enhanced item name matching to check multiple sources
  - Expanded marker cleanup to cover all item name properties

- [src/dashboardComponents/DeepDiveComponent.js](src/dashboardComponents/DeepDiveComponent.js)
  - Added data attributes directly to Typography elements for items
  - Ensures context capture always finds the right attributes

## Architecture Notes

This fix follows the established pattern:
- **Capture**: Context includes `fieldType` and `itemIndex`
- **Mark**: Apply corrections with `|||correction|||` markers to matched fields
- **Clean**: Remove markers before saving to AIOUTPUTS
- **Display**: Fresh data loads with corrections applied

The flexibility in item structure is now handled consistently across the entire correction pipeline.
