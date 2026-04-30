/**
 * Text-to-Speech Configuration
 * Toggle between Amazon Polly (premium) and Web Speech API (free)
 * 
 * Set ENABLE_POLLY environment variable in Lambda to 'true' or 'false'
 * to switch providers globally across the app
 */

export const TTS_CONFIG = {
  // Set to 'polly' for Amazon Polly (paid, more natural)
  // Set to 'web-speech' for native Web Speech API (free)
  PROVIDER: process.env.NEXT_PUBLIC_TTS_PROVIDER || 'web-speech',

  // Amazon Polly settings
  POLLY: {
    // US Female voices: 'Joanna', 'Ivy', 'Kimberly', 'Hannah', 'Ava', 'Olivia', 'Danielle'
    // US Male voices: 'Matthew', 'Gregory', 'Justin', 'Liam'
    // BRITISH Female voices: 'Amy', 'Emma', 'Aria'
    // BRITISH Male voices: 'Brian', 'Arthur'
    VOICE_ID: 'Amy',  // British accent - warm, friendly female
    // Engine: 'standard' or 'neural' (neural sounds more natural, costs ~3.75x more)
    ENGINE: 'standard',  // Standard engine for reliability
    // Language code
    LANGUAGE_CODE: 'en-GB',  // Changed to British English
  },

  // Web Speech API settings
  WEB_SPEECH: {
    RATE: 1.15,  // Speech rate (1.0 = normal)
    PITCH: 1.3,  // Voice pitch (1.0 = normal)
    VOLUME: 1.0, // Volume (0.0 - 1.0)
  },
};

// Cached config from Lambda
let cachedConfig = null;
let configPromise = null;

/**
 * Fetch TTS config from Lambda /config endpoint
 */
export const fetchTtsConfig = async () => {
  if (cachedConfig) return cachedConfig;
  
  if (configPromise) return configPromise;
  
  configPromise = (async () => {
    try {
      const apiUrl = process.env.REACT_APP_API_URL || 'https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod';
      const response = await fetch(`${apiUrl}/api/config`);
      
      if (!response.ok) throw new Error(`Config fetch failed: ${response.status}`);
      
      cachedConfig = await response.json();
      console.log('✅ TTS Config loaded:', cachedConfig);
      return cachedConfig;
    } catch (err) {
      console.warn('⚠️ Error fetching TTS config, falling back to Web Speech:', err);
      // Fallback: disable Polly if config fails
      cachedConfig = { enablePolly: false, pollyRegion: 'eu-west-3' };
      return cachedConfig;
    }
  })();
  
  return configPromise;
};

/**
 * Check if using Polly (checks Lambda config first, then env var)
 * @returns {Promise<boolean>}
 */
export const isUsingPolly = async () => {
  const config = await fetchTtsConfig();
  const isPolly = config.enablePolly === true;
  console.log('✅ isUsingPolly check:', isPolly, '(config.enablePolly =', config.enablePolly, ')');
  return isPolly;
};

/**
 * Get Polly region
 */
export const getPollyRegion = async () => {
  const config = await fetchTtsConfig();
  return config.pollyRegion || 'eu-west-3';
};
