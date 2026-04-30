/**
 * Text-to-Speech Service
 * Abstracts between Amazon Polly (via Lambda API) and Web Speech API
 */

import { TTS_CONFIG, isUsingPolly, getPollyRegion } from 'src/config/ttsConfig';

let currentAudio = null;
let currentUtterance = null;
let currentProvider = 'web-speech'; // Track which provider is in use

/**
 * Speak text using Polly via Lambda API endpoint
 * @param {string} text - Text to speak
 * @param {Function} onEnd - Callback when done
 * @param {Function} onError - Callback on error
 * @returns {Promise<void>}
 */
const speakWithPolly = async (text, onEnd, onError) => {
  try {
    currentProvider = 'polly';
    console.log('🔊 Using Polly for speech');
    // Call backend Lambda /polly-synthesize endpoint
    const apiUrl = process.env.REACT_APP_API_URL || 'https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod';
    const response = await fetch(`${apiUrl}/api/polly-synthesize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        voiceId: TTS_CONFIG.POLLY.VOICE_ID,
        engine: TTS_CONFIG.POLLY.ENGINE,
        outputFormat: 'mp3'
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Polly API error response:', errorData);
      throw new Error(errorData.details || errorData.error || `HTTP ${response.status}`);
    }

    const data = await response.json();
    
    if (!data.audio) {
      throw new Error('No audio data in response');
    }

    // Decode base64 audio to blob
    const binaryString = atob(data.audio);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const audioBlob = new Blob([bytes], { type: 'audio/mpeg' });
    const audioUrl = URL.createObjectURL(audioBlob);

    // Play audio
    currentAudio = new Audio(audioUrl);
    currentAudio.onended = () => {
      URL.revokeObjectURL(audioUrl);
      currentAudio = null;
      onEnd && onEnd();
    };
    currentAudio.onerror = (err) => {
      URL.revokeObjectURL(audioUrl);
      currentAudio = null;
      onError && onError(err);
    };

    await currentAudio.play();
  } catch (err) {
    console.error('❌ Polly speech error:', err);
    currentAudio = null;
    onError && onError(err);
  }
};

/**
 * Speak text using Web Speech API
 * @param {string} text - Text to speak
 * @param {Function} onEnd - Callback when done
 * @param {Function} onError - Callback on error
 * @returns {SpeechSynthesisUtterance|null}
 */
const speakWithWebSpeech = (text, onEnd, onError) => {
  currentProvider = 'web-speech';
  console.log('🔊 Using Web Speech API for speech');
  const synth = window.speechSynthesis;
  if (!synth) {
    onError && onError(new Error('Web Speech API not supported'));
    return null;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  currentUtterance = utterance;
  utterance.rate = TTS_CONFIG.WEB_SPEECH.RATE;
  utterance.pitch = TTS_CONFIG.WEB_SPEECH.PITCH;
  utterance.volume = TTS_CONFIG.WEB_SPEECH.VOLUME;

  utterance.onend = onEnd;
  utterance.onerror = onError;

  synth.speak(utterance);
  return utterance;
};

/**
 * Start speaking text
 * Automatically selects between Polly and Web Speech based on Lambda config
 * @param {string} text - Text to speak
 * @param {Function} onEnd - Callback when done
 * @param {Function} onError - Callback on error
 * @returns {Promise<void>|SpeechSynthesisUtterance|null}
 */
export const startSpeech = async (text, onEnd, onError) => {
  const usePolly = await isUsingPolly();
  if (usePolly) {
    return speakWithPolly(text, onEnd, onError);
  } else {
    return speakWithWebSpeech(text, onEnd, onError);
  }
};

/**
 * Stop speaking
 */
export const stopSpeech = () => {
  console.log('⏹️ Stopping speech, current provider:', currentProvider);
  if (currentProvider === 'polly') {
    // Polly: stop the currently playing audio
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      currentAudio = null;
    }
  } else {
    // Web Speech API
    const synth = window.speechSynthesis;
    if (synth) {
      synth.cancel();
    }
    if (currentUtterance) {
      currentUtterance = null;
    }
  }
};

/**
 * Get current TTS provider info for debugging
 * @returns {object}
 */
export const getTTSInfo = () => {
  return {
    provider: isUsingPolly() ? 'polly' : 'web-speech',
    voiceConfig: isUsingPolly() ? TTS_CONFIG.POLLY : TTS_CONFIG.WEB_SPEECH,
  };
};
