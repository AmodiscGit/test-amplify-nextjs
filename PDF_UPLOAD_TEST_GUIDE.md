# PDF Upload Feature - Quick Test Guide

## What's New
PromptMaker now supports uploading **PDF documents** in addition to audio/video files. The extracted text is used for AI analysis, just like transcripts from video/audio.

## Testing Checklist

### 1. **File Upload (Drag & Drop)**
- [ ] Try dragging a PDF into the upload box → Should work
- [ ] Try dragging an MP3 file → Should work
- [ ] Try dragging an MP4 file → Should work
- [ ] Try dragging other file types (e.g., .txt, .doc) → Should show error
- [ ] Error message should guide user to valid formats

### 2. **File Upload (Click to Browse)**
- [ ] Click the upload box
- [ ] File picker should show all supported formats:
  - [ ] Audio files (mp3, wav, m4a, etc.)
  - [ ] Video files (mp4, webm, mov)
  - [ ] PDF documents
- [ ] Select a PDF → Should accept it
- [ ] Selected file name should display with green checkmark

### 3. **Consent & Content Level (Audio/Video Only)**
- [ ] Upload video/audio file
- [ ] Consent modal should appear → Confirm/cancel should work
- [ ] After confirming, content level modal should appear
- [ ] Upload PDF file
- [ ] Consent modal should **NOT** appear (bypass for PDFs)

### 4. **Processing**
- [ ] For video/audio: Button says "**Transcribe**"
- [ ] For PDF: Button says "**Extract Text**"
- [ ] Click button → Shows loading spinner with appropriate message
  - Audio/Video: "Transcribing audio..."
  - PDF: "Extracting text..." (or similar)
- [ ] Wait for completion

### 5. **Success States**
- [ ] Audio/Video success: "Transcript Ready! - Your audio has been transcribed successfully..."
- [ ] PDF success: "PDF Extracted! - Text has been successfully extracted..."
- [ ] Both should show a "generate" arrow button afterward

### 6. **Error Handling**
- [ ] Empty PDF → Shows "PDF appears to be empty" warning
- [ ] Insufficient text in audio → Shows "not sufficient quality" warning
- [ ] Invalid file type → Shows "Please select a valid file" error

### 7. **Downstream Flow (Same for Both)**
- [ ] After PDF extraction or transcription succeeds:
- [ ] Arrow button appears to proceed
- [ ] Click arrow → Goes to Phase 1 (Quick Summary with editable subheadings)
- [ ] Phase 1 shows the extracted/transcribed text being analyzed
- [ ] Can edit subheadings normally
- [ ] Proceed to Phase 2 (Detailed Analysis) → Same as before

### 8. **Re-upload**
- [ ] After selecting a file, "Re-upload" button should work
- [ ] Clears all state
- [ ] Can upload a different file type

## Expected User Workflow

### Option A: Video/Audio-based Case
1. Upload MP4 or MP3 file
2. Confirm consent & content level
3. Click "Transcribe"
4. Get transcript → Proceed to case creation

### Option B: PDF-based Case  
1. Upload PDF (e.g., surgical protocol, case notes, documentation)
2. **Skip** consent modal (no video/audio involved)
3. Click "Extract Text"
4. Get extracted text → Proceed to same case creation flow

## Key Differences from Original
| Aspect | Audio/Video | PDF |
|--------|-------------|-----|
| Upload | Supported (unchanged) | **NEW** |
| Consent Modal | Yes (required) | No (skipped) |
| Content Level | Yes (required) | No (skipped) |
| Processing | Transcription | **Text Extraction** |
| Button Label | "Transcribe" | **"Extract Text"** |
| Result | Transcript with diarization | Plain extracted text |
| Success Message | "Transcript Ready!" | **"PDF Extracted!"** |

## Browser Console (for debugging)
Watch the console for:
- `📄 Starting PDF text extraction for: [filename]` (PDF processing starts)
- `✅ PDF extraction complete. Pages: X, Word count: Y` (PDF success)
- `🎙️ Starting transcription for: [filename]` (Audio/video processing starts)
- Error messages prefixed with `❌`

## Supported File Types

### Audio
- MP3, WAV, M4A, OGG, FLAC, and other standard audio formats

### Video
- MP4, WebM, MOV (QuickTime), and other standard video formats

### Document
- **PDF** - Any standard PDF file (text-based or scanned with OCR)

## Limitations & Notes
- PDFs must contain extractable text (text-based PDFs)
- Scanned PDFs without OCR won't work well
- Minimum 10 characters required for both PDF and transcription
- Large PDFs may take a few seconds to process
- Speaker diarization is **only** available for audio/video (not PDFs)

## Support for Issues
If you encounter issues:
1. Check browser console for error messages
2. Verify file format and size
3. Try with a different file if possible
4. Check that PDF is text-based (not scanned image)
