# ASInput Setup Guide

## Overview
ASInput.js is a new React page in the vfp-gen app that receives video recordings sent from callapp.html (from the awrtc_browser project). It provides a central hub for video analysis.

## Configuration

### 1. Environment Variables
Add to your `.env.local` in vfp-gen root:

```env
# URL where callapp.html can reach the ASInput page (for Initial setup - localhost)
NEXT_PUBLIC_CALLAPP_URL=http://localhost:3001/callapp.html
NEXT_PUBLIC_ASINPUT_URL=http://localhost:3000/app/asinput

# Update these when you deploy
# NEXT_PUBLIC_CALLAPP_URL=https://your-production-callapp-url/callapp.html
# NEXT_PUBLIC_ASINPUT_URL=https://your-production-vfp-url/app/asinput
```

### 2. Localhost Setup
For local development:

**Terminal 1 - awrtc_browser:**
```bash
cd /Users/adgandhe/Documents/GitHub/AMO-TEMPLATES/AMOSUPPORT/AMOCHAT/AmoVideoChat-v24.1/awrtc_browser-master
npm run build  # or webpack watch mode
# Serve build folder on port 3001
npx http-server build -p 3001
```

**Terminal 2 - vfp-gen:**
```bash
cd /Users/adgandhe/Documents/GitHub/VFP-STUDIO/vfp-gen
npm run dev
# Runs on http://localhost:3000
```

### 3. Accessing ASInput
- Open callapp.html: `http://localhost:3001/callapp.html`
- Record or upload a video
- Click the orange AI button (🔮 icon) on the recording in the storage modal
- ASInput page will open and receive the video data

## How It Works

### Message Flow
```
callapp.html (awrtc_browser)
    ↓
    Orange AI button clicked
    ↓
    Opens ASInput in new window
    ↓
    Sends SEND_VIDEO_TO_ASINPUT message via postMessage
    ↓
ASInput.js (vfp-gen)
    ↓
    Receives message
    ↓
    Displays video in list
    ↓
    User can select video for analysis
```

### PostMessage Format
callapp.html sends:
```javascript
{
    type: 'SEND_VIDEO_TO_ASINPUT',
    videoData: {
        name: 'recording-filename.webm',
        duration: 120,                    // in seconds
        size: 1024000,                    // in bytes
        recordingId: 'unique-id-123',     // recording ID from storage
        metadata: {
            timestamp: '2024-01-15T10:30:00Z',
            chapters: 1,
            originalSize: 1024000
        }
    },
    recordingId: 'unique-id-123'          // Same as videoData.recordingId
}
```

ASInput.js receives this and displays the video in a card format.

## Features

### ASInput Page
- ✅ Displays list of received videos from callapp.html
- ✅ Shows video metadata (duration, size, timestamp, recording ID)
- ✅ "Analyze" button for each video (ready for integration with analysis pipeline)
- ✅ Delete button to remove videos from the list
- ✅ Beautiful gradient background and card-based UI
- ✅ Role-based access control (requires super-user role)
- ✅ Similar authentication structure to PromptMaker.js

### Video Card Display
Each video shows:
- 📹 Video filename
- ⏱️ Duration (MM:SS format)
- 💾 File size (formatted as KB, MB, GB)
- 📅 Timestamp when received
- 🆔 Recording ID (partial)

## Integration Points

### TODO: Analysis Pipeline
The "Analyze" button in ASInput currently shows a placeholder. To connect to your analysis pipeline:

1. Update the `handleVideoAnalysis` function in ASInput.js
2. Pass the video data to your analysis services
3. You may want to:
   - Extract metadata from the video
   - Generate transcripts (via AssemblyAI, etc.)
   - Run AI analysis (via Gemini, etc.)
   - Store results in your database

### Example - Future Enhancement
```javascript
const handleVideoAnalysis = async (video) => {
    // Extract audio from video
    // Transcribe with AssemblyAI
    // Analyze with Gemini
    // Display results
    // Same pattern as PromptMaker.js templates after transcription
};
```

## Security Considerations

### PostMessage
- ⚠️ Currently accepts messages from any origin (`'*'`)
- 🔒 For production, restrict to specific origins:
  ```javascript
  if (event.origin !== EXPECTED_ORIGIN) return;
  ```

### Authentication
- ✅ ASInput requires user authentication (useAuth hook)
- ✅ Role-based access control enforces super-user requirement
- ⚠️ Ensure your callapp.html also validates user identity

### Video Data
- 🔍 Videos are stored in localStorage/IndexedDB by RecordingStorage
- ⚠️ localStorage is domain-specific (cannot be shared between different domains in production)
- 💡 Consider using a shared backend storage solution for cross-domain video access

## URLs for Production

When you're ready to deploy, update the environment variables:

```env
# vfp-gen production URL
NEXT_PUBLIC_ASINPUT_URL=https://your-vfp-domain.com/app/asinput

# awrtc_browser production URL
NEXT_PUBLIC_CALLAPP_URL=https://your-callapp-domain.com/callapp.html
```

Then update the callapp.html code to use the production URL:
```javascript
const asInputUrl = window.location.origin === 'http://localhost:3000' 
    ? 'http://localhost:3000/app/asinput'
    : process.env.NEXT_PUBLIC_ASINPUT_URL; // Use production URL
```

## Troubleshooting

### PopUp Blocked
- Check browser popup blocker settings
- Ensure callapp.html is served from http/https (not file://)

### Video Not Appearing in ASInput
- Check browser console for errors
- Verify both windows are fully loaded before sending message
- Check same-origin policy if on different domains

### Message Not Being Received
- Open browser DevTools → Console in both windows
- Check for CORS issues if on different domains
- Verify postMessage event listener is registered in ASInput.js

### RecordingStorage Not Available
- Ensure RecordingStorage.ts is properly initialized in callapp.html
- Check browser storage quota (IndexedDB/localStorage)
- Try clearing browser cache and reloading

## File References
- **New Component**: `/pages/app/ASInput.js`
- **Styles**: `/src/styles/ASInput.module.css`
- **Updated**: `/build/callapp.html` (aiAssistant method)
- **Reference**: `/pages/app/PromptMaker.js` (similar structure)
