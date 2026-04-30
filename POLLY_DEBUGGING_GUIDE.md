# Polly Voice Debugging Guide

## Issues Fixed

### Issue 1: Defaulting to Web Robot Voice
**Problem:** TTS was falling back to Web Speech API instead of using Polly
**Root Cause:** Config fetch failure or ENABLE_POLLY not set
**Solution:** Now tracks which provider is active in real-time

### Issue 2: Stop Button Playing Again
**Problem:** Clicking stop triggered playback instead of stopping
**Root Cause:** `stopSpeech()` was calling async `isUsingPolly()` synchronously, failing silently
**Solution:** Now tracks `currentProvider` variable to avoid async calls in `stopSpeech()`

## How to Verify Polly is Working

### 1. Check Lambda Environment Variables
```
Lambda Function: vfp-api-proxy
Environment Variable: ENABLE_POLLY = true
```
If this is not set to `true`, Polly will be disabled globally.

### 2. Monitor Console Logs (Browser DevTools)

When clicking the speaker button, you should see:
```
✅ TTS Config loaded: {enablePolly: true, pollyRegion: 'eu-west-3', version: '1.0'}
✅ isUsingPolly check: true (config.enablePolly = true)
🔊 Using Polly for speech
```

If you see:
```
🔊 Using Web Speech API for speech
```
Then Polly is NOT enabled.

### 3. Check CloudWatch Logs

Lambda logs should show:
```
[Config] ENABLE_POLLY env var: true -> boolean: true
[Polly] Voice ID: Joanna | Engine: standard
[Polly] Selected voice: Joanna | Using engine: standard
[Polly] Audio generated successfully
```

If you don't see Polly logs, the Lambda request might not be reaching the endpoint.

### 4. Verify API Gateway URL

Make sure requests go to:
```
https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod/api/polly-synthesize
```

(Note the `/prod` stage - this is critical!)

## Stop Button Not Working?

Check console for:
```
⏹️ Stopping speech, current provider: polly
```

Should show `polly`, not `web-speech`. If it shows `web-speech`, the provider detection failed.

## Voice Quality Issues

Current voice: **Joanna** with **standard** engine

To try different voices, edit `src/config/ttsConfig.js`:
```javascript
VOICE_ID: 'Joanna',  // Try: Emma, Hannah, Ivy, Ava, Aria, Olivia, Danielle
ENGINE: 'standard',  // Try: 'neural' (more natural but 3.75x more expensive)
```

Female voices: Joanna, Amy, Ivy, Kimberly, Emma, Hannah, Aria, Ava, Olivia, Danielle
Male voices: Matthew, Gregory, Justin, Liam, Arthur

## Quick Checklist

- [ ] Lambda `ENABLE_POLLY` = `true`
- [ ] Browser console shows "Using Polly for speech" (not Web Speech)
- [ ] API URL includes `/prod` stage
- [ ] CloudWatch logs show Polly voice + engine being used
- [ ] Stop button shows "current provider: polly" in console
- [ ] AWS SDK imports present in Lambda (`@aws-sdk/client-polly`)
- [ ] S3 bucket environment variable set (if using upload endpoint)

## Testing Instructions

1. **Frontend Build**
   ```bash
   cd /Users/adgandhe/Documents/GitHub/VFP-STUDIO/vfp-gen
   npm run build
   ```

2. **Deploy Lambda**
   ```bash
   cd /Users/adgandhe/Documents/GitHub/VFP/vfp-api-lambda
   zip -r function.zip .
   # Upload to Lambda via AWS Console
   ```

3. **Test in Browser**
   - Open DeepDiveComponent
   - Click speaker button
   - Check console for logs
   - Verify audio plays with correct voice

4. **Check Lambda Logs**
   - Go to CloudWatch
   - Filter: `/aws/lambda/vfp-api-proxy`
   - Look for `[Polly]` and `[Config]` logs
