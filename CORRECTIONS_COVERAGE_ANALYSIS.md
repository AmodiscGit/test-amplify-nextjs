# Corrections System Coverage Analysis

## AnalysisData Structure Overview

The analysisData object returned by Gemini analysis contains:
```json
{
  "sections": [
    {
      "title": "Section Name",
      // Various possible structures below
    }
  ]
}
```

---

## ✅ SUPPORTED SECTIONS & FIELDS

### 1. **Summary Section**
- **Title**: "Summary"
- **Editable Fields**:
  - ✅ `details` (string) - Procedure summary text
  
**Matching Logic**: Summary + `fieldType='summary'`

---

### 2. **Deep Dive Sections** (Multiple sections with various structures)

#### A. Sections WITH Steps Array
**Examples**: "Surgical Steps", "Key Teaching Points", etc.

**Structure**:
```json
{
  "title": "Surgical Steps",
  "description": "...",  
  "steps": [
    {
      "heading": "Step 1 title",
      "subheading": "Substep",
      "description": "Details..."
    }
  ]
}
```

**Editable Fields**:
- ✅ `steps[].heading` (string)
- ✅ `steps[].subheading` (string, optional)
- ✅ `steps[].description` (string)

**Matching Logic**: Deep Dive section + `fieldType={heading|subheading|description}` + `stepIndex=N`

---

#### B. Sections WITH Items Array
**Examples**: "Anatomical Landmarks", "Instruments & Equipment", etc.

**Structure** (items can have flexible schemas):
```json
{
  "title": "Instruments & Equipment",
  "description": "...",
  "items": [
    {
      "name": "Instrument name",      // Most common
      "description": "Details..."
    },
    // OR dynamic structure:
    {
      "Hip Fib Joint Angle": "65-70 degrees"
    }
  ]
}
```

**Editable Fields** (in flexible order of precedence):
- ✅ `items[].name` (string, standard)
- ✅ `items[].heading` (string, alternative)
- ✅ `items[firstKey]` (string, dynamic first property value)
- ✅ `items[].description` (string)
- ✅ `items[].value` (string, alternative)

**Matching Logic**: 
- Name: Deep Dive + `fieldType='name'` + `itemIndex=N` → checks name, heading, firstKey
- Description: Deep Dive + `fieldType='description'` + `itemIndex=N` → checks description, value, firstKey

---

#### C. Sections WITH Content Fields
**Examples**: "AI Overview", "Q&A", etc.

**Structure** (variable):
```json
{
  "title": "AI Overview",
  "description": "Intro text",
  "content": "Detailed analysis..." // Could be string or object
}
```

**Status**: 
- ✅ Description field supported
- ⚠️ Content field: Falls through to generic rendering (SelectableAIOutput captures selection, but matching needs context)

**Note**: If content is selectable text, user can make corrections via fallback matching

---

### 3. **Quickfire (Flashcards) Section**
- **Title**: "Quickfire Flashcards"

**Structure**:
```json
{
  "title": "Quickfire Flashcards",
  "flashcards": [
    {
      "question": "What is...?",
      "answer": "The answer is..."
    }
  ]
}
```

**Editable Fields**:
- ✅ `flashcards[].question` (string)
- ✅ `flashcards[].answer` (string)

**Matching Logic**: Quickfire + `fieldType={question|answer}` + `itemIndex=N`

---

### 4. **MCQ (Multiple Choice Questions) Section**
- **Title**: "Multiple Choice Questions"

**Structure**:
```json
{
  "title": "Multiple Choice Questions",
  "mcq": [
    {
      "question": "Question text?",
      "options": {
        "A": "Option A",
        "B": "Option B",
        "C": "Option C",
        "D": "Option D"
      },
      "correct_answer": "B"
    }
  ]
}
```

**Editable Fields**:
- ⚠️ `mcq[].question` - NOT YET SUPPORTED
- ⚠️ `mcq[].options.A/B/C/D` - NOT YET SUPPORTED

**Status**: MCQ rendering doesn't use SelectableAIOutput wrapper yet, so text selection doesn't work in this component. Needs integration.

---

## 📊 COVERAGE SUMMARY

| Section Type | Fields | Name | Description | Steps | Items | Flashcards | MCQ | Content |
|---|---|---|---|---|---|---|---|---|
| **Summary** | - | - | ✅ | - | - | - | - | - |
| **Deep Dive (Steps)** | heading, subheading, description | - | ✅ | ✅ | - | - | - | ✅ |
| **Deep Dive (Items)** | name, description | ✅ | ✅ | - | ✅ | - | - | ✅ |
| **Deep Dive (Content)** | - | - | ✅ | - | - | - | - | ⚠️ |
| **Quickfire** | question, answer | - | - | - | ✅ | ✅ | - | - |
| **MCQ** | question, options | - | - | - | - | - | ⚠️ | - |

**Legend**:
- ✅ Fully supported
- ⚠️ Partial/needs work
- `-` Not applicable

---

## 🔍 DETAILED MATCHING LOGIC

### Context Capture (SelectableAIOutput.js)
When user selects text:
1. DOM walk collects all `data-field-type` attributes up the tree
2. Prioritizes specific field types (`name`, `description`, `heading`, `subheading`, `question`, `answer`)
3. Records fieldType + index (stepIndex, itemIndex, cardIndex)

### Correction Application (buildAggregateCorrectionsDocument)
For each correction:
1. Iterate through sections matching `aiOutputType` (e.g., 'deep-dive')
2. Apply correction logic based on fieldType and index:
   - **name**: Try `item.name` → `item.heading` → `item[firstKey]`
   - **description**: Try `item.description` → `item.value` → `item[firstKey]`
   - **heading/subheading**: Direct field match
   - **question/answer**: Direct field match
3. Wrap corrected text with `|||correction||| TEXT |||correction|||` markers

### Marker Cleanup (buildCorrectedAnalysisData)
Remove all `|||correction|||` markers from:
- Summary details
- Steps headings, subheadings, descriptions
- Items names, headings, descriptions, values, dynamic keys
- Flashcard questions, answers

---

## 🚨 GAPS & TODO

### High Priority
1. **MCQ Support** - Currently not wrapped in SelectableAIOutput
   - Need to add data attributes to MCQ component
   - Add `mcq.question` and `mcq.options[key]` to correction matching
   - Add marker cleanup for MCQ fields

2. **Content Field Variations** - Some sections have deeply nested content
   - May need fallback matching for arbitrary object structures
   - Could implement recursive field cleanup

### Medium Priority
3. **Dynamic Content Types** - If Gemini adds new section types
   - Current code uses specific field names (steps, items, flashcards)
   - Could add generic handler for unknown section structures

---

## ✅ TESTED WORKING

- ✅ Summary section corrections
- ✅ Deep Dive steps (heading, subheading, description)
- ✅ Deep Dive items (name with multiple storage locations)
- ✅ Deep Dive items (description with multiple storage locations)
- ✅ Quickfire flashcards (question, answer)
- ✅ Marker application and removal
- ✅ Corrections persist after page refresh

---

## Test Checklist

To verify full coverage, test these scenarios:

- [ ] Correct Summary details text
- [ ] Correct step heading
- [ ] Correct step subheading
- [ ] Correct step description
- [ ] Correct item name (standard `item.name` format)
- [ ] Correct item name (alternative `item.heading` format)
- [ ] Correct item name (dynamic key format like `{"Name": "value"}`)
- [ ] Correct item description (standard format)
- [ ] Correct item description (alternative `item.value` format)
- [ ] Correct flashcard question
- [ ] Correct flashcard answer
- [ ] Verify markers cleaned after save
- [ ] Verify corrections persist after page refresh
- [ ] Test MCQ section (currently not selectable)
- [ ] Test deep dive content fields

---

## Implementation Notes

1. **Pattern Used**: For flexible field locations, check multiple possible keys in order of likelihood
2. **Fallback Strategy**: If fieldType context missing, check common description fields
3. **Marker Cleanup**: Iterative cleanup handles any field that received markers
4. **Index Matching**: Uses exact index comparison (stepIndex/itemIndex/cardIndex) to avoid cross-item corrections

