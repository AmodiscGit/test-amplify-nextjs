/**
 * API Route: Text-to-Speech via Amazon Polly
 * POST /api/tts/polly
 * 
 * This endpoint handles server-side Polly synthesis
 * Uses Amplify/Cognito credentials for authentication
 */

import { Polly } from '@aws-sdk/client-polly';
import { TTS_CONFIG } from 'src/config/ttsConfig';
import { fetchAuthSession } from 'aws-amplify/auth';

let pollyClient = null;

/**
 * Initialize Polly client with Amplify credentials
 */
const initPollyClient = async () => {
  if (!pollyClient) {
    try {
      // Get credentials from Amplify/Cognito
      const session = await fetchAuthSession();
      const credentials = session.credentials;

      if (!credentials) {
        throw new Error('No Amplify credentials available. User may not be authenticated.');
      }

      pollyClient = new Polly({
        region: process.env.NEXT_PUBLIC_AWS_REGION || 'eu-west-3',
        credentials: {
          accessKeyId: credentials.accessKeyId,
          secretAccessKey: credentials.secretAccessKey,
          sessionToken: credentials.sessionToken,
        },
      });
    } catch (error) {
      console.error('Failed to initialize Polly client:', error);
      throw error;
    }
  }
  return pollyClient;
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { text } = req.body;

  if (!text) {
    return res.status(400).json({ error: 'Missing text parameter' });
  }

  if (text.length > 3000) {
    return res.status(400).json({ error: 'Text exceeds 3000 character limit' });
  }

  try {
    const client = await initPollyClient();

    const params = {
      Text: text,
      OutputFormat: 'mp3',
      VoiceId: TTS_CONFIG.POLLY.VOICE_ID,
      Engine: TTS_CONFIG.POLLY.ENGINE,
      LanguageCode: TTS_CONFIG.POLLY.LANGUAGE_CODE,
    };

    console.log('Polly request params:', { VoiceId: params.VoiceId, Engine: params.Engine, TextLength: text.length });

    const response = await client.synthesizeSpeech(params);

    // Set appropriate headers for audio streaming
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 24 hours
    res.setHeader('Content-Disposition', 'inline');

    // Stream the audio data
    const audioBuffer = await response.AudioStream.transformToByteArray();
    res.send(Buffer.from(audioBuffer));
  } catch (error) {
    console.error('Polly API error:', {
      message: error.message,
      code: error.code,
      statusCode: error.$metadata?.httpStatusCode,
      region: process.env.NEXT_PUBLIC_AWS_REGION || 'eu-west-3',
    });

    // Return specific error messages for debugging
    if (error.code === 'InvalidParameterException') {
      return res.status(400).json({ error: 'Invalid Polly parameters', details: error.message });
    }

    if (error.code === 'ThrottlingException') {
      return res.status(429).json({ error: 'Rate limited - please try again later' });
    }

    if (error.code === 'AccessDenied' || error.message?.includes('Credential')) {
      console.error('AWS Credentials issue - ensure user is authenticated and has Polly permissions');
      return res.status(401).json({
        error: 'AWS credentials not available',
        details: 'Please ensure you are authenticated and have Polly permissions',
      });
    }

    if (error.code === 'ServiceUnavailable') {
      return res.status(503).json({ error: 'Polly service unavailable - please try again later' });
    }

    res.status(500).json({
      error: 'Failed to synthesize speech',
      details: error.message,
      code: error.code,
    });
  }
}
