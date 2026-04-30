/**
 * AssemblyAI Service - Handles audio transcription via S3 presigned URLs
 * Frontend uploads to S3 directly, Lambda transcribes from S3
 */

import { FFmpeg } from '@ffmpeg/ffmpeg';

let ffmpegInstance = null;
let ffmpegLoaded = false;

const API_BASE_URL = 'https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod';

const buildApiUrl = (path) => `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

/**
 * Reset FFmpeg instance (for recovery from errors)
 */
const resetFFmpeg = () => {
  ffmpegInstance = null;
  ffmpegLoaded = false;
};

/**
 * Initialize FFmpeg instance (call once per session)
 */
const initFFmpeg = async () => {
  if (ffmpegInstance && ffmpegLoaded) {
    return ffmpegInstance;
  }

  const ffmpeg = new FFmpeg();
  const baseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd';
  
  await ffmpeg.load({
    coreURL: `${baseURL}/ffmpeg-core.js`,
    wasmURL: `${baseURL}/ffmpeg-core.wasm`,
    workerURL: `${baseURL}/ffmpeg-worker.js`,
  });
  
  ffmpegInstance = ffmpeg;
  ffmpegLoaded = true;
  return ffmpeg;
};

/**
 * Extract audio from video file (MP4, WebM, etc.)
 * @param {File} videoFile - Video file to extract audio from
 * @returns {Promise<Blob>} - MP3 audio blob
 */
export const extractAudioFromVideo = async (videoFile) => {
  try {
    console.log('Initializing FFmpeg for audio extraction...');
    const ffmpeg = await initFFmpeg();
    
    const videoData = await videoFile.arrayBuffer();
    const inputFileName = 'input.mp4';
    const outputFileName = 'output.mp3';
    
    // Write video file to FFmpeg filesystem
    ffmpeg.writeFile(inputFileName, new Uint8Array(videoData));
    console.log('Video file loaded into FFmpeg');
    
    // Extract audio: use pan filter to convert to mono from first channel (avoids phase cancellation)
    console.log('Extracting audio from video...');
    console.log('FFmpeg command: -i input.mp4 -af "pan=mono|c0=c0" -acodec libmp3lame -ab 192k output.mp3');
    const result = await ffmpeg.exec([
      '-i', inputFileName,
      '-af', 'pan=mono|c0=c0',  // Pan filter: convert to mono using only first channel
      '-acodec', 'libmp3lame',   // MP3 codec
      '-ab', '192k',             // 192kbps bitrate
      outputFileName
    ]);
    
    console.log('FFmpeg exec result:', result);
    
    // Check if output file exists
    const files = await ffmpeg.listDir('/');
    console.log('Files in FFmpeg filesystem:', files.map(f => f.name));
    const outputExists = files.some(f => f.name === outputFileName);
    console.log(`Output file "${outputFileName}" exists:`, outputExists);
    
    // Read the output WAV file with better error handling
    let audioData;
    if (outputExists) {
      try {
        audioData = await ffmpeg.readFile(outputFileName);
        console.log(`Read output file. Type: ${typeof audioData}, Length: ${audioData?.length}, Constructor: ${audioData?.constructor?.name}`);
        
        if (!audioData) {
          throw new Error('readFile returned null/undefined');
        }
        
        if (audioData.length === 0) {
          throw new Error('Output file is empty');
        }
        
        console.log(`✓ Output file size: ${audioData.length} bytes`);
      } catch (readError) {
        console.error('Error reading output file:', readError);
        throw new Error(`Failed to read extracted audio: ${readError.message}`);
      }
    } else {
      throw new Error(`Output file "${outputFileName}" was not created by FFmpeg`);
    }
    
    const audioBlob = new Blob([audioData.buffer], { type: 'audio/mpeg' });
    
    // Clean up files
    try {
      ffmpeg.deleteFile(inputFileName);
      ffmpeg.deleteFile(outputFileName);
    } catch (cleanupError) {
      console.warn('Cleanup warning (non-critical):', cleanupError);
    }
    
    console.log(`✓ Audio extracted successfully. Blob size: ${(audioBlob.size / 1024).toFixed(2)}KB`);
    return audioBlob;
    
  } catch (error) {
    console.log('⚠️ FFmpeg audio extraction error:', error.message);
    // Reset FFmpeg state on error for next attempt
    resetFFmpeg();
    return '';
  }
};

/**
 * Check if file is a video (MP4, WebM, MOV, etc.)
 */
const isVideoFile = (file) => {
  const videoMimes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska'];
  const videoExtensions = ['.mp4', '.webm', '.mov', '.avi', '.mkv'];
  
  const isMimeVideo = videoMimes.includes(file.type) || file.type.startsWith('video/');
  const isExtVideo = videoExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
  
  console.log(`File check - Name: ${file.name}, Type: ${file.type}, isMimeVideo: ${isMimeVideo}, isExtVideo: ${isExtVideo}`);
  
  return isMimeVideo || isExtVideo;
};

export const transcribeAudio = async (mediaFile, obId) => {
  try {
    console.log(`Starting transcription for file: ${mediaFile.name}, type: ${mediaFile.type}, size: ${mediaFile.size} bytes`);
    
    let audioFile = mediaFile;
    
    // If video file, extract audio first
    if (isVideoFile(mediaFile)) {
      console.log('✓ Video file detected. Extracting audio from video...');
      try {
        const audioBlob = await extractAudioFromVideo(mediaFile);
        audioFile = new File([audioBlob], 'extracted-audio.mp3', { type: 'audio/mpeg' });
        console.log(`✓ Audio extracted successfully. New file size: ${audioFile.size} bytes`);
      } catch (extractError) {
        console.log('⚠️ Audio extraction failed:', extractError.message);
        return '';
      }
    } else {
      // Audio file uploaded - only convert if not already MP3
      if (audioFile.type !== 'audio/mpeg' && !audioFile.name.toLowerCase().endsWith('.mp3')) {
        console.log('✓ Audio file detected. Converting to MP3 for smaller file size...');
        try {
          await loadFFmpeg();
          const inputName = 'input-audio';
          const outputName = 'output.mp3';
          
          ffmpegInstance.FS('writeFile', inputName, new Uint8Array(await audioFile.arrayBuffer()));
          
          await ffmpegInstance.run(
            '-i', inputName,
            '-acodec', 'libmp3lame',
            '-q:a', '4',
            '-ac', '1',
            outputName
          );
          
          const data = ffmpegInstance.FS('readFile', outputName);
          ffmpegInstance.FS('unlink', inputName);
          ffmpegInstance.FS('unlink', outputName);
          
          console.log(`✓ Audio converted to MP3: ${audioFile.size} bytes → ${data.length} bytes`);
          audioFile = new File([data], 'audio.mp3', { type: 'audio/mpeg' });
        } catch (conversionError) {
          console.error('⚠️ Audio MP3 conversion failed, using original:', conversionError.message);
        }
      } else {
        console.log('✓ MP3 audio file detected. Using as-is...');
      }
    }

    // S3 PRESIGNED URL WORKFLOW
    // Step 1: Request presigned S3 upload URL from Lambda
    console.log('Requesting presigned S3 upload URL from Lambda...');
    const presignUrl = buildApiUrl('/presign-upload');
    const presignResponse = await fetch(presignUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        obId: obId,
        fileName: audioFile.name,
        fileType: audioFile.type,
      }),
    });

    if (!presignResponse.ok) {
      const errorData = await presignResponse.json().catch(() => ({}));
      throw new Error(`Failed to get presigned URL: ${errorData.error || presignResponse.statusText}`);
    }

    const presignData = await presignResponse.json();
    if (!presignData.success || !presignData.presignedUrl) {
      throw new Error('Invalid presigned URL response from server');
    }

    const { presignedUrl, s3Key } = presignData;
    console.log(`✓ Got presigned URL, S3 key: ${s3Key}`);

    // Step 2: Upload audio file directly to S3 using presigned URL
    console.log('Uploading audio directly to S3...');
    const arrayBuffer = await audioFile.arrayBuffer();
    
    const s3UploadResponse = await fetch(presignedUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': audioFile.type,
      },
      body: new Uint8Array(arrayBuffer),
    });

    if (!s3UploadResponse.ok) {
      throw new Error(`S3 upload failed: ${s3UploadResponse.statusText}`);
    }

    console.log('✓ Audio uploaded to S3 successfully');

    // Step 3: Queue transcription job (async with SQS)
    console.log('Queuing transcription job with speaker diarization...');
    const queueUrl = buildApiUrl('/queue-transcription');
    
    const queueResponse = await fetch(queueUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        s3Key: s3Key,
        caseId: obId,
        fileName: audioFile.name,
        fileType: audioFile.type,
        speaker_labels: true,  // Enable speaker diarization
        speakers_expected: 2,  // Typical surgical dialogue: surgeon + assistant/nurse
      }),
    });

    if (!queueResponse.ok) {
      const errorData = await queueResponse.json().catch(() => ({}));
      throw new Error(`Failed to queue transcription: ${errorData.error || queueResponse.statusText}`);
    }

    const queueData = await queueResponse.json();
    const jobId = queueData.jobId;
    
    console.log(`✓ Transcription queued with jobId: ${jobId}`);
    console.log(`✓ Audio file saved to S3: ${s3Key}`);
    console.log(`🎤 Diarization enabled: speaker_labels=true, speakers_expected=2`);
    
    // Step 4: Poll for transcription completion
    console.log('Polling for transcription completion...');
    const transcriptData = await pollTranscriptionStatus(jobId);
    
    if (!transcriptData || !transcriptData.text || transcriptData.text.trim().length < 10) {
      throw new Error('Transcription produced insufficient text');
    }

    console.log('✓ Transcription completed successfully');
    console.log(`🎤 Transcript includes ${transcriptData.utterances?.length || 0} speaker segments`);
    
    // 🎯 LOG ASSEMBLY AI TOKEN USAGE
    if (transcriptData.tokenUsage?.tokens?.assemblyAi) {
      const aaTokens = transcriptData.tokenUsage.tokens.assemblyAi;
      
      // Get rate from environment variable (default to 0.025 if not set)
      const ratePerMinute = parseFloat(process.env.NEXT_PUBLIC_ASSEMBLYAI_RATE_PER_MINUTE || '0.025');
      const durationSeconds = aaTokens.durationSeconds ?? aaTokens.duration ?? 0;
      const durationMinutes = aaTokens.durationMinutes ?? (durationSeconds / 60);
      const estimatedCost = (durationMinutes * ratePerMinute).toFixed(4);
      
      console.log('🎯 [ASSEMBLY AI TOKENS]', {
        durationSeconds: durationSeconds,
        durationMinutes: typeof durationMinutes === 'string' ? parseFloat(durationMinutes) : durationMinutes,
        durationEstimated: aaTokens.durationEstimated ? '(estimated from word count)' : '(actual)',
        estimatedCost: `$${estimatedCost} (at $${ratePerMinute}/min)`,
        wordCount: aaTokens.wordCount || 0,
        charCount: aaTokens.charCount || 0,
        language: aaTokens.language || 'en',
        confidence: aaTokens.confidence || 'N/A',
      });
    }
    
    return transcriptData; // Return full object with speaker diarization

  } catch (error) {
    console.log('⚠️ Transcription error:', error.message);
    return '';
  }
};

// Poll for transcription job completion
async function pollTranscriptionStatus(jobId) {
  const maxAttempts = 600; // 20 minutes at 2-second intervals
  let attempts = 0;
  
  while (attempts < maxAttempts) {
    try {
      const statusUrl = buildApiUrl(`/transcription-status/${jobId}`);
      const response = await fetch(statusUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Status check failed: ${response.statusText}`);
      }

      const data = await response.json();

      if (data.status === 'completed') {
        console.log('✓ Transcription completed');
        return data; // Return full object with utterances/speaker data
      }

      if (data.status === 'failed') {
        throw new Error(`Transcription failed: ${data.error}`);
      }

      if (data.status === 'queued' || data.status === 'processing') {
        console.log(`Transcription status: ${data.status}... (${attempts}s)`);
      }

      attempts++;
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
    } catch (err) {
      console.error('Poll error:', err.message);
      attempts++;
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  throw new Error('Transcription polling timeout after 20 minutes');
};
