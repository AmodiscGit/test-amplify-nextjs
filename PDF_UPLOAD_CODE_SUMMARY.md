# PDF Upload Implementation - Code Summary

## Files Created/Modified

### 1. **NEW: `/src/services/pdfExtractorService.js`**
Core service for PDF text extraction

**Key Exports:**
```javascript
export const extractTextFromPDF(file)
export const isSupportedFile(file)  
export const getFileSource(file)
```

**Features:**
- Extracts text from multi-page PDFs using PDF.js
- Returns: `{ text, source: 'pdf', filename, pageCount }`
- Validates minimum content length (10+ chars)
- Handles errors gracefully

---

### 2. **MODIFIED: `/package.json`**
```diff
  "dependencies": {
    ...
+   "pdfjs-dist": "^3.11.174",
    ...
  }
```

---

### 3. **MODIFIED: `/pages/app/PromptMaker.js`**

#### **Imports Added**
```javascript
// Before
import { transcribeAudio, extractAudioFromVideo } from 'src/services/assemblyAIService';

// After
import { transcribeAudio, extractAudioFromVideo } from 'src/services/assemblyAIService';
import { extractTextFromPDF, isSupportedFile, getFileSource } from 'src/services/pdfExtractorService';
```

#### **State Variable Added**
```javascript
const [fileSource, setFileSource] = useState(null); // 'audio' | 'video' | 'pdf'
```

#### **Updated Handler: `handleAudioDrop()`**
```javascript
// BEFORE
const handleAudioDrop = (e) => {
    e.preventDefault();
    setAudioDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type.includes('audio') || file.type.includes('video'))) {
        setAudioFile(file);
        setConsentModalOpen(true);
    } else {
        setError('Please select a valid audio or video file...');
    }
};

// AFTER
const handleAudioDrop = (e) => {
    e.preventDefault();
    setAudioDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (!isSupportedFile(file)) {
        setError('Please select a valid file: Audio (MP3, WAV, M4A), Video (MP4, WebM, MOV), or PDF');
        return;
    }

    const source = getFileSource(file);
    setFileSource(source);
    setAudioFile(file);

    // PDFs don't require consent/content level - proceed directly
    if (source === 'pdf') {
        setError(null);
    } else {
        // Show consent modal for audio/video files
        setConsentModalOpen(true);
    }
};
```

#### **Updated Handler: `handleAudioFileSelect()`**
```javascript
// Similar logic as handleAudioDrop()
// Now supports PDFs and sets fileSource
```

#### **Updated Handler: `handleConsentModalCancel()`**
```javascript
// ADDED
setFileSource(null);  // Reset file source when cancelling
```

#### **Core Change: `handleTranscribeSubmit()`**
```javascript
// BEFORE: Only handled audio/video transcription
// AFTER: Conditional processing based on fileSource

const handleTranscribeSubmit = async () => {
    // ... setup code ...
    
    try {
        let textContent;
        let successTitle = '';
        let successMessage = '';

        if (fileSource === 'pdf') {
            // NEW: Extract text from PDF
            console.log(`📄 Starting PDF text extraction for: ${audioFile.name}`);
            const pdfResponse = await extractTextFromPDF(audioFile);
            textContent = pdfResponse.text;
            successTitle = 'PDF Text Extracted!';
            successMessage = `Extracted text from ${pdfResponse.pageCount} page(s)...`;
            console.log(`✅ PDF extraction complete. Pages: ${pdfResponse.pageCount}...`);
        } else {
            // EXISTING: Transcribe audio/video
            const tempTranscriptId = generateUUID();
            console.log(`🎙️ Starting transcription for: ${audioFile.name}`);
            const transcriptResponse = await transcribeAudio(audioFile, tempTranscriptId);
            textContent = transcriptResponse.text;
            successTitle = 'Transcript Ready!';
            successMessage = 'Your audio has been transcribed successfully...';
            
            // Store full transcript data (includes diarization)
            setTranscriptData(transcriptResponse);
            // ... logging code ...
        }

        // COMMON: Check if content is sufficient
        if (!textContent || textContent.trim().length < 10) {
            // ... error handling ...
        }

        // COMMON: Set the result
        setTranscript(textContent);
        
        // ... success message ...
    } catch (err) {
        // ... error handling with source-aware messages ...
    }
};
```

#### **Updated Handler: `handleReupload()`**
```javascript
// ADDED
const handleReupload = () => {
    setAudioFile(null);
    setTranscript(null);
    setTranscriptData(null);
    setError(null);
    setFileSource(null);  // NEW: Reset file source
};
```

#### **UI Updates: File Input**
```jsx
// BEFORE
<input
    type="file"
    accept="audio/*,video/mp4,video/webm,video/quicktime"
    ...
/>

// AFTER
<input
    type="file"
    accept="audio/*,video/mp4,video/webm,video/quicktime,application/pdf"
    ...
/>
```

#### **UI Updates: Button Label**
```jsx
// BEFORE
<button onClick={handleTranscribeSubmit}>
    <Icon icon="mdi:microphone-outline" ... />
    Transcribe
</button>

// AFTER
<button onClick={handleTranscribeSubmit}>
    {fileSource === 'pdf' ? (
        <>
            <Icon icon="mdi:file-pdf-outline" ... />
            Extract Text
        </>
    ) : (
        <>
            <Icon icon="mdi:microphone-outline" ... />
            Transcribe
        </>
    )}
</button>
```

#### **UI Updates: Success Message**
```jsx
// BEFORE
<p>Transcript Ready!</p>

// AFTER
<p>
    {fileSource === 'pdf' ? 'PDF Extracted!' : 'Transcript Ready!'}
</p>
<p>
    {fileSource === 'pdf' 
        ? 'Text has been successfully extracted from your PDF...'
        : 'Your audio has been transcribed successfully...'}
</p>
```

---

## Data Flow Comparison

### **Video/Audio Path** (Existing + Enhanced)
```
Upload File (Audio/Video)
  ↓
Show Consent Modal
  ↓
Show Content Level Modal
  ↓
User clicks "Transcribe"
  ↓
transcribeAudio() via AssemblyAI
  ↓
setTranscript() + setTranscriptData()
  ↓
Proceed to Phase 1: Quick Summary
```

### **PDF Path** (New)
```
Upload File (PDF)
  ↓
Skip Consent Modal
  ↓
Skip Content Level Modal
  ↓
User clicks "Extract Text"
  ↓
extractTextFromPDF() via PDF.js
  ↓
setTranscript() [no transcriptData for PDFs]
  ↓
Proceed to Phase 1: Quick Summary (same flow)
```

---

## Key Design Decisions

1. **Single Upload Box** (not separate)
   - Better UX - users don't need to choose which box
   - File type detection is automatic
   - Reduces confusion

2. **Conditional Consent Flow**
   - PDFs skip consent/content level (not video/audio data)
   - Faster workflow for document-based cases
   - Maintains privacy controls for media

3. **Unified Transcript State**
   - Both PDF and audio/video use same `transcript` state
   - Downstream analysis (Gemini) is identical
   - No special handling needed in Phase 1 & 2

4. **Dynamic UI Labels**
   - Buttons and messages change based on file type
   - User always knows what operation will occur
   - Clear feedback throughout process

5. **Smart Error Messages**
   - Error messages mention both file types
   - Validation messages are source-aware
   - Console logging includes file source indicator

---

## Testing the Implementation

### Manual Test Checklist
- [ ] Upload PDF file via drag & drop → Should accept it
- [ ] Upload PDF file via file picker → Should accept it
- [ ] Upload video → Should show consent modal
- [ ] Upload PDF → Should NOT show consent modal
- [ ] Click "Extract Text" for PDF → Should show progress
- [ ] Wait for extraction → Should show "PDF Extracted!"
- [ ] Proceed to Phase 1 → Should analyze extracted text
- [ ] Compare with video/audio flow → Should be same downstream

### Browser Console Check
```
📄 Starting PDF text extraction for: document.pdf
✅ PDF extraction complete. Pages: 5, Word count: 3421

// vs

🎙️ Starting transcription for: surgery.mp4
✅ Transcription complete. First 100 words: ...
📊 Total transcript length: 5200 words
🎤 Speaker utterances: 24
```

---

## Backward Compatibility
✅ **Fully backward compatible**
- Existing audio/video functionality unchanged
- No breaking changes to API
- Existing cases still work
- Users can continue using audio/video as before

---

## Future Enhancements
- [ ] OCR support for scanned PDFs
- [ ] Document preview before extraction
- [ ] Batch PDF processing
- [ ] Extract metadata (title, author, dates) from PDFs
- [ ] Word count/quality metrics display
- [ ] Support for DOCX, TXT, and other text formats
