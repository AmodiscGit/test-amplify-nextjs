/**
 * API Route: /api/transcribe
 * Server-side proxy for AssemblyAI transcription
 * Protects API key from client-side exposure
 */
import TokenTracker from 'src/utils/tokenTracking'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const tokenTracker = new TokenTracker();

  try {
    const { mediaData, fileName, fileType } = req.body;

    if (!mediaData || !fileName) {
      return res.status(400).json({ error: 'Missing required fields: mediaData, fileName' });
    }

    const apiKey = process.env.ASSEMBLYAI_API_KEY;
    if (!apiKey) {
      console.error('AssemblyAI API key not configured');
      return res.status(500).json({ error: 'AssemblyAI API key not configured' });
    }

    // Convert base64 to buffer
    const buffer = Buffer.from(mediaData, 'base64');

    // Step 1: Upload audio to AssemblyAI
    console.log(`[API] Uploading audio file: ${fileName}`);
    const uploadResponse = await fetch('https://api.assemblyai.com/v2/upload', {
      method: 'POST',
      headers: {
        Authorization: apiKey,
      },
      body: buffer,
    });

    if (!uploadResponse.ok) {
      const error = await uploadResponse.text();
      console.error('AssemblyAI upload error:', error);
      return res.status(uploadResponse.status).json({ error: 'Failed to upload audio' });
    }

    const uploadData = await uploadResponse.json();
    const audioUrl = uploadData.upload_url;

    // Step 2: Submit transcription request
    console.log('[API] Submitting transcription request...');
    const transcriptResponse = await fetch('https://api.assemblyai.com/v2/transcript', {
      method: 'POST',
      headers: {
        Authorization: apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        audio_url: audioUrl,
        language_code: 'en',
      }),
    });

    if (!transcriptResponse.ok) {
      const error = await transcriptResponse.text();
      console.error('AssemblyAI transcript error:', error);
      return res.status(transcriptResponse.status).json({ error: 'Failed to start transcription' });
    }

    const transcriptData = await transcriptResponse.json();
    const transcriptId = transcriptData.id;

    // Step 3: Poll for completion
    console.log(`[API] Polling for transcription completion (ID: ${transcriptId})...`);
    let isComplete = false;
    let result = transcriptData;
    let pollCount = 0;
    const maxPolls = 120; // 10 minutes with 5-second intervals

    while (!isComplete && pollCount < maxPolls) {
      await new Promise((resolve) => setTimeout(resolve, 5000)); // Wait 5 seconds

      const statusResponse = await fetch(
        `https://api.assemblyai.com/v2/transcript/${transcriptId}`,
        {
          headers: {
            Authorization: apiKey,
          },
        }
      );

      if (!statusResponse.ok) {
        const error = await statusResponse.text();
        console.error('AssemblyAI status check error:', error);
        return res.status(statusResponse.status).json({ error: 'Failed to check transcription status' });
      }

      result = await statusResponse.json();
      pollCount++;

      if (result.status === 'completed') {
        isComplete = true;
        console.log(`[API] Transcription completed after ${pollCount * 5} seconds`);
      } else if (result.status === 'error') {
        console.error('AssemblyAI transcription failed:', result.error);
        return res.status(500).json({ error: `Transcription failed: ${result.error}` });
      } else {
        console.log(`[API] Transcription status: ${result.status} (poll ${pollCount})`);
      }
    }

    if (!isComplete) {
      return res.status(500).json({ error: 'Transcription timeout' });
    }

    const transcribedText = result.text || '';

    // Record Assembly AI token/metrics data
    tokenTracker.recordAssemblyAi(result);

    console.log('[TOKEN] Assembly AI transcription metrics recorded');
    tokenTracker.logSummary();

    return res.status(200).json({
      success: true,
      text: transcribedText,
      transcriptId: transcriptId,
      tokenUsage: tokenTracker.toResponse(),
    });
  } catch (error) {
    console.error('[API] Transcription error:', error);
    return res.status(500).json({ error: error.message || 'Internal server error' });
  }
}
