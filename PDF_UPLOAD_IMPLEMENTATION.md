# PDF Upload & Text Extraction Implementation

## Overview
The PromptMaker component now supports both **video/audio transcription** and **PDF text extraction**, allowing users to upload either type of media for AI analysis in Gemini.

## Changes Made

### 1. **New Service: PDF Extractor Service** 
**File:** `src/services/pdfExtractorService.js`

- **`extractTextFromPDF(file)`** - Extracts text from PDF files using PDF.js
  - Handles multi-page PDFs
  - Cleans up whitespace
  - Validates minimum content (10+ characters)
  - Returns structured response with page count

- **`isSupportedFile(file)`** - Validates file type support
  - Accepts: Audio, Video, and PDF files

- **`getFileSource(file)`** - Determines file source type
  - Returns: 'audio' | 'video' | 'pdf'

### 2. **Updated PromptMaker Component**
**File:** `pages/app/PromptMaker.js`

#### New Imports
```javascript
import { extractTextFromPDF, isSupportedFile, getFileSource } from 'src/services/pdfExtractorService';
```

#### New State Variable
- `fileSource` - Tracks the type of uploaded file ('audio' | 'video' | 'pdf')

#### Updated Upload Handlers
- **`handleAudioDrop()`** - Now supports drag-drop for PDF, audio, and video files
- **`handleAudioFileSelect()`** - File input accepts PDF documents
- **Enhanced validation** - Uses `isSupportedFile()` to check all file types

#### Modified Processing Flow
- **`handleTranscribeSubmit()`** - Now handles both:
  - **PDF path**: Uses `extractTextFromPDF()` to extract text
  - **Audio/Video path**: Uses existing `transcribeAudio()` for transcription
  - Both paths set the same `transcript` state for downstream analysis

#### UI Updates
- **File upload box**:
  - Accept attribute now includes: `audio/*, video/mp4, video/webm, video/quicktime, application/pdf`
  - Help text updated: "Audio: MP3, WAV, M4A | Video: MP4, WebM, MOV | Document: PDF"
  
- **Dynamic button labels**:
  - Shows "Extract Text" for PDFs
  - Shows "Transcribe" for audio/video

- **Dynamic success messages**:
  - "PDF Extracted!" for PDFs
  - "Transcript Ready!" for audio/video

- **Conditional consent flow**:
  - PDFs skip the consent modal (no privacy concerns with document text)
  - Audio/video still show consent & content level modals

### 3. **Package Dependencies**
**File:** `package.json`

Added:
```json
"pdfjs-dist": "^3.11.174"
```

## How It Works

### Video/Audio Flow (Unchanged)
1. User uploads video/audio file
2. Shows consent modal
3. Shows content level selector
4. On "Transcribe" → uses AssemblyAI to get transcript
5. Proceeds to AI analysis

### PDF Flow (New)
1. User uploads PDF file
2. **Skips** consent modal (no video/audio data collection)
3. On "Extract Text" → PDF.js extracts text from all pages
4. Proceeds directly to same AI analysis flow

### Key Advantages
- **Unified upload experience** - Single box handles both media types
- **Same downstream flow** - Both paths use the same `transcript` state
- **Smart file detection** - Automatically determines processing method
- **No breaking changes** - Existing video/audio functionality preserved
- **Consent-aware** - PDFs skip unnecessary consent modals
- **Robust error handling** - Validates minimum content length

## User Experience

### Before
- Upload only: Audio/Video files
- Transcription only

### After
- Upload: Audio/Video **OR** PDF files
- Options:
  - Video/Audio → Transcription (with speaker diarization)
  - PDF → Text extraction
- Both feed into same case creation workflow

## Technical Details

### PDF.js Worker Setup
The service dynamically imports PDF.js and configures the worker from CDN:
```javascript
pdfjs.GlobalWorkerOptions.workerSrc = 
  `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;
```

### Error Handling
- Empty/unreadable PDFs → "PDF appears to be empty" warning
- Insufficient text content → Quality issue warning
- Invalid file types → "Please select a valid file" error

### File Validation
- Checks MIME type and uses `getFileSource()` for accurate type detection
- Minimum 10 characters required for both PDF and transcription
- Proper error messages guide users

## Future Enhancements
- [ ] Add progress indicators for large PDF processing
- [ ] Support for image-based PDFs with OCR
- [ ] Batch PDF processing
- [ ] Document preview before extraction
- [ ] Text quality metrics and warnings
