# PDF Upload Feature - Architecture Diagram

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    PromptMaker Component                          │
│                   (pages/app/PromptMaker.js)                      │
└──────────────────────┬──────────────────────────────────────────┘
                       │
         ┌─────────────┴─────────────┐
         ↓                           ↓
    ┌─────────────┐           ┌──────────────┐
    │ File Upload │           │ File Handlers│
    └──────┬──────┘           └──────┬───────┘
           │                         │
    ┌──────▼──────────────┐          │
    │ Unified Upload Box  │◄─────────┘
    │ (Audio/Video/PDF)   │
    └──────┬──────────────┘
           │
    ┌──────▼────────────────────────────────┐
    │ File Type Detection                    │
    │ (isSupportedFile + getFileSource)     │
    └──────┬──────────────────────────────┬─┘
           │                              │
           ├──► PDF? ◄──────────────────┐ │
           │                            │ │
           └──► Audio/Video? ◄──────────┘ │
                                          │
                              Not Supported?
                                          │
                                          ▼
                                   ❌ Error Message
                                      (Re-upload)
```

## Processing Pipeline

### Audio/Video Path
```
┌────────────────────┐
│  Audio/Video File  │
│  (MP3, MP4, etc.)  │
└────────┬───────────┘
         │
         ▼
┌────────────────────────┐
│  Consent Modal         │
│  (Privacy disclosure)  │
└────────┬───────────────┘
         │
         ▼
┌────────────────────────┐
│  Content Level Modal   │
│  (Graphic content?)    │
└────────┬───────────────┘
         │
         ▼
┌────────────────────────────────────┐
│  handleTranscribeSubmit()           │
│  • Calls transcribeAudio()          │
│  • AssemblyAI API                   │
└────────┬─────────────────────────┬──┘
         │                         │
         ▼                         ▼
    ✅ Success              ❌ Error
    Transcript              (Show error)
    + Diarization           (Re-upload)
         │
         ▼
┌────────────────────────┐
│  setTranscript()       │
│  setTranscriptData()   │
└────────┬───────────────┘
         │
         ▼
    "Transcript Ready!"
         │
         ▼
  Phase 1: Quick Summary
```

### PDF Path
```
┌────────────────────┐
│  PDF File          │
│  (document.pdf)    │
└────────┬───────────┘
         │
         ▼
┌────────────────────────────────┐
│  Consent Modal SKIPPED         │
│  (No video/audio data)         │
└────────┬───────────────────────┘
         │
         ▼
┌────────────────────────────────┐
│  Content Level Modal SKIPPED   │
│  (No media rating needed)      │
└────────┬───────────────────────┘
         │
         ▼
┌──────────────────────────────────────┐
│  handleTranscribeSubmit()             │
│  • Calls extractTextFromPDF()         │
│  • PDF.js (local browser)             │
└────────┬──────────────────────────┬───┘
         │                          │
         ▼                          ▼
    ✅ Success               ❌ Error
    Extracted Text           (Show error)
    (All pages)              (Re-upload)
         │
         ▼
┌────────────────────────┐
│  setTranscript()       │
│  (No diarization data) │
└────────┬───────────────┘
         │
         ▼
     "PDF Extracted!"
         │
         ▼
  Phase 1: Quick Summary
```

## Converged Pipeline (After Extraction)

```
┌─────────────────────────────────────┐
│ Text Content Ready                  │
│ (From transcript or PDF extraction) │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│ Phase 1: Quick Summary              │
│ • generateQuickSummary()            │
│ • AI generates 6 subheadings        │
│ • User can edit each one            │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│ Phase 2: Detailed Analysis          │
│ • generateDetailedAnalysis()        │
│ • Gemini API with edited prompts    │
│ • Full case structure created       │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│ Teaching Case Complete              │
│ • Sections                          │
│ • Quiz questions                    │
│ • Flashcards                        │
│ • Learning objectives               │
└─────────────────────────────────────┘
```

## Component Interaction Map

```
PromptMaker.js
│
├─► Import: pdfExtractorService
│   ├─► extractTextFromPDF(file)
│   ├─► isSupportedFile(file)
│   └─► getFileSource(file)
│
├─► Import: assemblyAIService (existing)
│   ├─► transcribeAudio(file, id)
│   └─► extractAudioFromVideo(file)
│
├─► Import: caseStructureService (existing)
│   ├─► generateQuickSummary()
│   └─► generateDetailedAnalysis()
│
├─► State Management
│   ├─► audioFile (file object)
│   ├─► fileSource (NEW: 'audio'|'video'|'pdf')
│   ├─► transcript (text content)
│   ├─► transcriptData (diarization - optional)
│   ├─► isTranscribing (loading state)
│   ├─► consentModalOpen (boolean)
│   └─► contentLevelModalOpen (boolean)
│
├─► Event Handlers
│   ├─► handleAudioDragOver() ✓ Enhanced
│   ├─► handleAudioDragLeave() ✓ Enhanced
│   ├─► handleAudioDrop() ✓ Enhanced
│   ├─► handleAudioFileSelect() ✓ Enhanced
│   ├─► handleTranscribeSubmit() ✓✓ Major rewrite
│   ├─► handleConsentModalConfirm() (unchanged)
│   ├─► handleConsentModalCancel() ✓ Enhanced
│   ├─► handleContentLevelConfirm() (unchanged)
│   ├─► handleContentLevelCancel() (unchanged)
│   └─► handleReupload() ✓ Enhanced
│
├─► UI Components
│   ├─► Upload Box
│   │   ├─► File input (accept: audio/*, video/*, pdf)
│   │   ├─► Drag & drop area
│   │   ├─► File selected display
│   │   ├─► Processing indicator
│   │   └─► Button (dynamic: "Extract Text" vs "Transcribe")
│   │
│   ├─► Modals
│   │   ├─► VideoUploadConsentModal (conditional for media)
│   │   └─► ContentLevelSelector (conditional for media)
│   │
│   └─► Success State
│       ├─► Icon (check circle)
│       ├─► Title (dynamic)
│       ├─► Message (dynamic)
│       └─► Proceed button (arrow)
│
└─► API Endpoints (via services)
    ├─► AssemblyAI (transcription)
    ├─► Gemini (analysis)
    └─► Browser PDF.js (extraction)
```

## File Type Detection Flow

```
User uploads file
│
├─► Check MIME type
│   ├─► audio/* → 'audio'
│   ├─► video/* → 'video'
│   ├─► application/pdf → 'pdf'
│   └─► other → null (reject)
│
├─► isSupportedFile() returns true/false
│
├─► getFileSource() returns type string
│
└─► Set fileSource state
    └─► Use for conditional logic
```

## State Management Timeline

```
Initial State:
├─ fileSource: null
├─ audioFile: null
├─ transcript: null
├─ transcriptData: null
└─ isTranscribing: false

After File Selection:
├─ fileSource: 'pdf' | 'audio' | 'video'
├─ audioFile: File object
├─ transcript: null (still)
├─ transcriptData: null (still)
└─ isTranscribing: false (still)

After Consent (audio/video only):
├─ consentModalOpen: false
└─ contentLevelModalOpen: true

After Content Level (audio/video only):
├─ contentLevelModalOpen: false
└─ selectedContentLevel: 1-4

After Processing:
├─ isTranscribing: true (during)
├─ isTranscribing: false (after)
├─ transcript: "extracted text..." (✅ Success)
├─ transcriptData: {utterances: [...]} | null
└─ Ready for Phase 1

After Re-upload:
├─ fileSource: null (reset)
├─ audioFile: null (reset)
├─ transcript: null (reset)
├─ transcriptData: null (reset)
└─ error: null (cleared)
```

## Error Handling Flow

```
User uploads file
│
├─ File validation
│  └─► Invalid type → Show error, clear file
│
├─ File processing
│  ├─► PDF errors
│  │   ├─► Empty PDF → "PDF appears empty"
│  │   ├─► No text content → "No extractable text"
│  │   └─► Parse error → "Failed to extract"
│  │
│  └─► Audio/Video errors
│      ├─► Transcription timeout → "Failed to transcribe"
│      ├─► Poor quality → "Not sufficient quality"
│      └─► API error → API-specific message
│
├─ Content validation
│  └─► < 10 characters → "Content too short"
│
└─ Show error state
   └─► User can re-upload
```

## Performance Considerations

```
PDF Processing (Client-side):
└─ Time: ~100ms - 1s (depends on PDF size)
   └─ PDF.js worker handles in background
   └─ No network latency

Audio/Video Processing (Server-side):
└─ Time: ~5s - 60s (depends on file duration)
   └─ AssemblyAI API processing
   └─ Network latency included

Downstream Analysis (Same for both):
└─ Time: ~10s - 120s
   └─ Gemini API generating structure
   └─ No difference between PDF vs media
```

## Technology Stack

```
Frontend:
├─ React 19.2.1 (state management)
├─ Next.js 15.1.6 (framework)
├─ MUI 7.3.6 (dialogs & components)
└─ Iconify (icons)

PDF Processing:
├─ PDF.js 3.11.174 (extraction)
└─ Async/await (flow control)

API Integrations:
├─ AssemblyAI (transcription)
├─ Google Gemini (analysis)
└─ AWS (hosting/storage)

Browser APIs:
├─ File API (drag & drop)
├─ FileReader API (file reading)
├─ ArrayBuffer (PDF parsing)
└─ Web Workers (PDF.js processing)
```

---

**Diagram Last Updated:** February 8, 2026
**Status:** ✅ Complete Architecture
