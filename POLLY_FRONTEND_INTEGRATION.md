# Frontend Integration Guide - AWS Polly Speech

This guide shows how to integrate the new AWS Polly speech synthesis endpoints into your React frontend to replace the Web Speech API.

## Installation

The frontend code doesn't require any new npm packages - it uses the native `fetch` API.

## Basic Implementation

### Simple Speech Synthesis Hook

```javascript
// hooks/usePollySound.js
import { useState, useCallback } from 'react';

export const usePollySound = (apiBaseUrl) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const synthesizeSpeech = useCallback(
    async (text, voiceId = 'Joanna', engine = 'neural') => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(`${apiBaseUrl}/polly-synthesize`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text,
            voiceId,
            engine,
            outputFormat: 'mp3',
          }),
        });

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();

        // Convert base64 to audio blob and play
        const audioBuffer = Uint8Array.from(atob(data.audio), c => c.charCodeAt(0));
        const audioBlob = new Blob([audioBuffer], { type: 'audio/mpeg' });
        const audioUrl = URL.createObjectURL(audioBlob);

        const audio = new Audio();
        audio.src = audioUrl;
        audio.play();

        return audioUrl;
      } catch (err) {
        setError(err.message);
        console.error('Polly synthesis error:', err);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [apiBaseUrl]
  );

  return { synthesizeSpeech, isLoading, error };
};
```

### Component Usage

```javascript
// components/TextToSpeech.jsx
import { usePollySound } from '../hooks/usePollySound';

export const TextToSpeech = ({ text, apiBaseUrl }) => {
  const { synthesizeSpeech, isLoading, error } = usePollySound(apiBaseUrl);

  const handlePlayClick = async () => {
    try {
      await synthesizeSpeech(text, 'Joanna', 'neural');
    } catch (err) {
      console.error('Failed to play audio:', err);
    }
  };

  return (
    <div>
      <button onClick={handlePlayClick} disabled={isLoading}>
        {isLoading ? '🔊 Speaking...' : '🔊 Speak'}
      </button>
      {error && <div className="error">{error}</div>}
    </div>
  );
};
```

## Advanced Implementation - With Caching

```javascript
// hooks/usePollySound.js
import { useState, useCallback, useRef } from 'react';

export const usePollySound = (apiBaseUrl) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const audioCache = useRef(new Map()); // Cache audio URLs by text

  const synthesizeSpeech = useCallback(
    async (text, voiceId = 'Joanna', engine = 'neural') => {
      // Check cache first
      const cacheKey = `${text}:${voiceId}:${engine}`;
      if (audioCache.current.has(cacheKey)) {
        console.log('Playing cached audio');
        const cachedUrl = audioCache.current.get(cacheKey);
        const audio = new Audio();
        audio.src = cachedUrl;
        audio.play();
        return cachedUrl;
      }

      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(`${apiBaseUrl}/polly-synthesize`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text,
            voiceId,
            engine,
            outputFormat: 'mp3',
          }),
        });

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();

        // Convert base64 to audio blob
        const audioBuffer = Uint8Array.from(atob(data.audio), c => c.charCodeAt(0));
        const audioBlob = new Blob([audioBuffer], { type: 'audio/mpeg' });
        const audioUrl = URL.createObjectURL(audioBlob);

        // Cache the URL
        audioCache.current.set(cacheKey, audioUrl);

        // Play audio
        const audio = new Audio();
        audio.src = audioUrl;
        audio.play();

        return audioUrl;
      } catch (err) {
        setError(err.message);
        console.error('Polly synthesis error:', err);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [apiBaseUrl]
  );

  const clearCache = useCallback(() => {
    audioCache.current.clear();
  }, []);

  return { synthesizeSpeech, isLoading, error, clearCache };
};
```

## S3 Upload Variant - For Persistent Audio Storage

Use this when you want to save audio files to S3 for later access:

```javascript
// hooks/usePollyWithS3.js
import { useState, useCallback } from 'react';

export const usePollyWithS3 = (apiBaseUrl) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const synthesizeAndStore = useCallback(
    async (text, caseId, fileName, voiceId = 'Joanna', engine = 'neural') => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(`${apiBaseUrl}/polly-synthesize-upload`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text,
            voiceId,
            engine,
            outputFormat: 'mp3',
            caseId,
            fileName,
          }),
        });

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();
        console.log('Audio stored in S3:', data.httpUrl);

        // Return S3 URL for later playback
        return data;
      } catch (err) {
        setError(err.message);
        console.error('Polly synthesis error:', err);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [apiBaseUrl]
  );

  return { synthesizeAndStore, isLoading, error };
};
```

## Voice Selection Component

```javascript
// components/VoiceSelector.jsx
export const VoiceSelector = ({ onVoiceChange, currentVoice }) => {
  const voices = [
    { id: 'Joanna', label: 'Joanna (Female, US)' },
    { id: 'Matthew', label: 'Matthew (Male, US)' },
    { id: 'Danielle', label: 'Danielle (Female, US)' },
    { id: 'Gregory', label: 'Gregory (Male, US)' },
    { id: 'Liam', label: 'Liam (Male, Irish)' },
    { id: 'Ivy', label: 'Ivy (Child, Female)' },
    { id: 'Kimberly', label: 'Kimberly (Female, US South)' },
    { id: 'Amy', label: 'Amy (Female, UK)' },
    { id: 'Emma', label: 'Emma (Female, UK)' },
    { id: 'Hannah', label: 'Hannah (Female, German)' },
    { id: 'Jorge', label: 'Jorge (Male, Spanish)' },
    { id: 'Pedro', label: 'Pedro (Male, Spanish)' },
    { id: 'Vitoria', label: 'Vitoria (Female, Portuguese)' },
  ];

  return (
    <select value={currentVoice} onChange={e => onVoiceChange(e.target.value)}>
      {voices.map(voice => (
        <option key={voice.id} value={voice.id}>
          {voice.label}
        </option>
      ))}
    </select>
  );
};
```

## Full Integration Example

```javascript
// components/TranscriptReader.jsx
import { useState } from 'react';
import { usePollySound } from '../hooks/usePollySound';
import { VoiceSelector } from './VoiceSelector';

export const TranscriptReader = ({ transcriptText, apiBaseUrl }) => {
  const [selectedVoice, setSelectedVoice] = useState('Joanna');
  const [currentAudio, setCurrentAudio] = useState(null);
  const { synthesizeSpeech, isLoading, error } = usePollySound(apiBaseUrl);

  const handleRead = async () => {
    try {
      const audioUrl = await synthesizeSpeech(transcriptText, selectedVoice);
      setCurrentAudio(audioUrl);
    } catch (err) {
      console.error('Failed to read transcript:', err);
    }
  };

  const handleStop = () => {
    if (currentAudio) {
      const audio = new Audio();
      audio.src = currentAudio;
      audio.pause();
    }
  };

  return (
    <div className="transcript-reader">
      <div className="controls">
        <VoiceSelector 
          currentVoice={selectedVoice} 
          onVoiceChange={setSelectedVoice}
        />
        <button onClick={handleRead} disabled={isLoading}>
          {isLoading ? '🔄 Generating...' : '▶ Read Aloud'}
        </button>
        <button onClick={handleStop} disabled={!currentAudio}>
          ⏹ Stop
        </button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="transcript">
        {transcriptText}
      </div>
    </div>
  );
};
```

## Configuration

Create a `.env.local` file in your React app:

```
REACT_APP_API_BASE_URL=https://your-lambda-api-url
```

Then use it:

```javascript
const apiBaseUrl = process.env.REACT_APP_API_BASE_URL || 'http://localhost:3001';
```

## Migration from Web Speech API

Replace your Web Speech API code with Polly:

**Before (Web Speech API)**:
```javascript
const synth = window.speechSynthesis;
const utterance = new SpeechSynthesisUtterance(text);
synth.speak(utterance);
```

**After (AWS Polly)**:
```javascript
const { synthesizeSpeech } = usePollySound(apiBaseUrl);
await synthesizeSpeech(text, 'Joanna', 'neural');
```

## Browser Compatibility

AWS Polly speech synthesis works on **all modern browsers**:
- ✅ Chrome/Edge
- ✅ Firefox
- ✅ Safari
- ✅ Mobile browsers
- ✅ No additional dependencies required

## Troubleshooting

### Audio not playing
- Check browser console for errors
- Verify API endpoint is correct
- Ensure audio blob is properly converted from base64
- Check browser audio permissions

### CORS errors
- Verify Lambda has CORS headers enabled (it should)
- Check origin is in allowed origins list

### Audio quality issues
- Use `neural` engine for better quality
- Choose a voice appropriate for your use case
- Test with different voices to find the best one

### Performance
- Implement caching to avoid re-synthesizing same text
- Consider batch operations for multiple texts
- Monitor CloudWatch logs for slow requests

## Best Practices

1. **Cache Audio**: Store base64 or S3 URLs client-side
2. **Show Loading State**: Inform user while audio is being generated
3. **Handle Errors**: Gracefully handle synthesis failures
4. **Limit Text Length**: Warn users if text exceeds 3000 characters
5. **Optimize Requests**: Use appropriate voice and engine settings
6. **Monitor Performance**: Track API response times
7. **Accessibility**: Provide alternative text formats

## Next Steps

1. Install in your React app
2. Test with sample text
3. Choose your preferred voice
4. Deploy to production
5. Monitor CloudWatch logs for usage patterns
