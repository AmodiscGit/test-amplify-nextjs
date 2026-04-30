# Text-to-Speech Configuration Guide

## Overview

The Deep Dive Component now supports two text-to-speech providers:

1. **Web Speech API** (Default) - Free, built-in browser feature
2. **Amazon Polly** - Premium, more natural sounding voices

## Configuration

### Quick Setup

1. **For Free Web Speech API (Default):**
   ```
   NEXT_PUBLIC_TTS_PROVIDER=web-speech
   ```
   No additional setup needed! This works out of the box.

2. **For Amazon Polly (Premium):**
   ```
   NEXT_PUBLIC_TTS_PROVIDER=polly
   ```

### Environment Variables

Set these in your `.env.local` file:

```env
# TTS Provider: 'web-speech' or 'polly'
NEXT_PUBLIC_TTS_PROVIDER=web-speech

# AWS Configuration (required for Polly)
NEXT_PUBLIC_AWS_REGION=us-east-1
```

## Installation

### For Web Speech API
No additional packages needed - it's built-in!

### For Amazon Polly
Install the AWS Polly client:

```bash
npm install @aws-sdk/client-polly
```

## Configuration Files

### Voice Settings

**Web Speech API** - Edit `src/config/ttsConfig.js`:
```javascript
WEB_SPEECH: {
  RATE: 1.15,   // 1.0 = normal speed
  PITCH: 1.3,   // 1.0 = normal pitch
  VOLUME: 1.0,  // 0.0 - 1.0
}
```

**Polly** - Edit `src/config/ttsConfig.js`:
```javascript
POLLY: {
  VOICE_ID: 'Joanna',        // Which voice to use
  ENGINE: 'neural',           // 'standard' or 'neural'
  LANGUAGE_CODE: 'en-US',    // Language
}
```

### Available Polly Voices

- **Female:** Joanna, Amy, Ivy, Kimberly, Kendra, Ravenel, Olivia
- **Male:** Matthew, Justin, Joey, Miguel
- **Neural Voices:** Available for most of the above

### Polly Pricing

- **Standard Engine:** $0.000004 per character
- **Neural Engine:** $0.000015 per character
  - 1,000 characters = ~$0.015 (neural)
  - 100,000 characters = ~$1.50 (neural)

## Switching Between Providers

To switch at runtime:

1. Edit `.env.local` and change `NEXT_PUBLIC_TTS_PROVIDER`
2. Restart your development server (`npm run dev`)

No code changes needed!

## Troubleshooting

### Web Speech API Issues

- **Not working:** Check browser support (most modern browsers support it)
- **No audio:** Check volume settings in browser
- **Choppy audio:** Reduce `RATE` in config (try 1.0)

### Polly Issues

- **"Access Denied":** Check AWS credentials in your Amplify/AWS setup
- **No audio:** Verify AWS region is correct
- **Expensive charges:** Switch back to `web-speech` provider

## Files Modified/Created

- `src/config/ttsConfig.js` - TTS configuration
- `src/services/ttsService.js` - TTS service layer
- `src/dashboardComponents/DeepDiveComponent.js` - Updated to use TTS service
- `.env.example` - Environment variables guide

## API Reference

### startSpeech(text, onEnd, onError)
Starts speaking text with the configured provider.

### stopSpeech()
Stops current speech immediately.

### isUsingPolly()
Returns boolean indicating current provider.

### getTTSInfo()
Returns debugging info about current TTS configuration.

## Notes

- Web Speech API works offline
- Polly requires internet and AWS credentials
- Switching providers can be done without redeploying
- Both providers respect the button UI state and animations
