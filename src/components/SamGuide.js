import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@iconify/react';
import samScripts from 'src/config/samScripts.json';

/**
 * Props:
 * - context: optional object used to drive Sam's workflow step.
 *   Expected shape (all optional):
 *   {
 *     teachPerson: string,
 *     teachTopic: string,
 *     transcript: string | null,
 *     quickSummary: any,
 *     detailedAnalysis: any,
 *     audioFile: File | null,
 *     isTranscribing: boolean
 *   }
 * - fixedStepKey: optional string key from samScripts (e.g. "afterPhase2").
 *   When provided, Sam will always use this step/script instead of deriving from context.
 */
export default function SamGuide({ context = {}, fixedStepKey }) {
  const {
    teachPerson = '',
    teachTopic = '',
    transcript = null,
    quickSummary = null,
    detailedAnalysis = null,
    audioFile = null,
    isTranscribing = false,
  } = context;

  const [samOpen, setSamOpen] = useState(false);
  const [samSpeaking, setSamSpeaking] = useState(false);
  const [samEnded, setSamEnded] = useState(false);
  const [samVideoSrc] = useState('/sam/sam_01.mp4');
  const [samScript, setSamScript] = useState(samScripts.intro);
  const [samStepKey, setSamStepKey] = useState('intro');
  const samLastSpokenStepRef = useRef('intro');
  const samAudioUrlRef = useRef(null);
  const audioRef = useRef(null);
  const videoRef = useRef(null);
  const hasAutoOpenedRef = useRef(false);

  const [isClient, setIsClient] = useState(false);
  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleSamSpeak = async (overrideScript) => {
    try {
      if (!audioRef.current) return;

      const shouldFetchNewAudio = !samAudioUrlRef.current || !!overrideScript;
      if (shouldFetchNewAudio) {
        const textToSpeak = overrideScript || samScript;
        console.log('[Sam] Requesting Polly audio', {
          textPreview: textToSpeak.slice(0, 80),
          textLength: textToSpeak.length,
        });
        const apiUrl = process.env.REACT_APP_API_URL || 'https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod';
        const response = await fetch(`${apiUrl}/api/polly-synthesize`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text: textToSpeak,
            voiceId: 'Amy',
            engine: 'neural',
            outputFormat: 'mp3',
          }),
        });

        console.log('[Sam] Polly response status', response.status, response.statusText);

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          console.error('Polly API error response (Sam):', errorData);
          throw new Error(errorData.details || errorData.error || `HTTP ${response.status}`);
        }

        const data = await response.json();

        console.log('[Sam] Polly JSON keys', Object.keys(data || {}));
        if (data && typeof data.audio === 'string') {
          console.log('[Sam] Polly audio length (base64 chars):', data.audio.length);
        } else {
          console.warn('[Sam] Polly response missing audio string for Sam', data);
        }

        if (!data.audio) {
          throw new Error('No audio data in Polly response for Sam');
        }

        const binaryString = atob(data.audio);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        const audioBlob = new Blob([bytes], { type: 'audio/mpeg' });
        const audioUrl = URL.createObjectURL(audioBlob);

        if (samAudioUrlRef.current) {
          URL.revokeObjectURL(samAudioUrlRef.current);
        }
        samAudioUrlRef.current = audioUrl;
        audioRef.current.src = audioUrl;

        audioRef.current.onplay = () => {
          setSamSpeaking(true);
          setSamEnded(false);
          if (videoRef.current) {
            videoRef.current.play().catch(() => {});
          }
        };
        const handleAudioStop = () => {
          setSamSpeaking(false);
          if (videoRef.current) {
            videoRef.current.pause();
          }
        };
        audioRef.current.onpause = handleAudioStop;
        audioRef.current.onended = () => {
          handleAudioStop();
          setSamEnded(true);
        };
      } else {
        console.log('[Sam] Reusing existing Polly audio URL for Sam');
      }

      await audioRef.current.play();
    } catch (err) {
      console.error('❌ Sam Polly speech error:', err);
      setSamSpeaking(false);
      if (videoRef.current) {
        videoRef.current.play().catch(() => {});
      }
    }
  };

  const handleSamOpen = async () => {
    setSamOpen(true);

    // Persist that the user has activated Sam at least once,
    // so we can auto-open on other pages.
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('samGuideActivated', 'true');
      }
    } catch (err) {
      // Ignore localStorage errors
    }

    // If a fixed step is provided (e.g. on home page),
    // let the workflow effect auto-speak that script instead of intro.
    if (!fixedStepKey) {
      await handleSamSpeak();
    }
  };

  const handleSamClose = () => {
    setSamOpen(false);
    setSamSpeaking(false);
    setSamEnded(false);

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.src = '';
    }

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }

    if (samAudioUrlRef.current) {
      URL.revokeObjectURL(samAudioUrlRef.current);
      samAudioUrlRef.current = null;
    }

    // If user explicitly closes Sam via the UI, clear the
    // persisted activation flag so she doesn't auto-open on
    // subsequent pages until the user clicks her again.
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem('samGuideActivated');
      }
    } catch (err) {
      // Ignore localStorage errors
    }
  };

  const handleSamVideoClick = () => {
    if (!audioRef.current) return;

    if (audioRef.current.ended || samEnded) {
      audioRef.current.currentTime = 0;
      setSamEnded(false);
      audioRef.current.play().catch(() => {});
      return;
    }

    if (audioRef.current.paused) {
      audioRef.current.play().catch(() => {});
    } else {
      audioRef.current.pause();
    }
  };

  // Auto-open Sam on pages when the user has previously activated her
  useEffect(() => {
    if (!isClient || samOpen || hasAutoOpenedRef.current) return;

    try {
      if (typeof window === 'undefined') return;
      const persisted = window.localStorage.getItem('samGuideActivated');
      if (persisted === 'true') {
        hasAutoOpenedRef.current = true;
        // This will respect fixedStepKey and let the workflow effect
        // pick the right script for the new page.
        handleSamOpen();
      }
    } catch (err) {
      // Ignore localStorage errors
    }
  }, [isClient, samOpen, fixedStepKey]);

  // Workflow-based (or fixed) step selection
  useEffect(() => {
    let stepKey = 'intro';

    // If a fixed step key is provided (e.g. home page wants afterPhase2),
    // always prefer that over context-driven workflow.
    if (fixedStepKey && samScripts[fixedStepKey]) {
      stepKey = fixedStepKey;
    } else {
      const hasCaseType = teachPerson.trim() && teachTopic.trim();

      if (detailedAnalysis) {
        stepKey = 'prePhase2';
      } else if (quickSummary && !detailedAnalysis) {
        stepKey = 'afterPhase1';
      } else if (transcript && !quickSummary && !detailedAnalysis) {
        stepKey = 'afterTranscript';
      } else if (audioFile && isTranscribing && !transcript && !quickSummary && !detailedAnalysis) {
        console.log('📤 File upload complete, transcription in progress - setting Sam step to afterFileUploadComplete');
        stepKey = 'afterFileUploadComplete';
      } else if (audioFile && !isTranscribing && !transcript && !quickSummary && !detailedAnalysis) {
        console.log('📁 File selected, waiting for transcription - setting Sam step to afterUploadFile');
        stepKey = 'afterUploadFile';
      } else if (hasCaseType && !transcript && !quickSummary && !detailedAnalysis) {
        console.log('👀 Detected case type input without transcript - setting Sam step to afterIInputCaseType');
        stepKey = 'afterIInputCaseType';
      }
    }

    if (stepKey !== samStepKey) {
      console.log(`🔄 Updating Sam script to step: ${stepKey}`);
      const nextScript = samScripts[stepKey] || samScripts.intro;
      setSamStepKey(stepKey);
      setSamScript(nextScript);
    }

    const autoSpeakSteps = [
      'afterIInputCaseType',
      'afterUploadFile',
      'afterFileUploadComplete',
      'afterTranscript',
      'afterPhase1',
      'prePhase2',
      'afterPhase2',
      'afterCaseCreation',
      'afterCaseSubmission',
      'afterCaseCompleted',
    ];
    if (
      samOpen &&
      autoSpeakSteps.includes(stepKey) &&
      samLastSpokenStepRef.current !== stepKey
    ) {
      samLastSpokenStepRef.current = stepKey;

      const scriptToSpeak = samScripts[stepKey] || samScripts.intro;
      console.log('[Sam] Auto-speaking workflow step', stepKey);

      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        audioRef.current.src = '';
      }
      if (samAudioUrlRef.current) {
        URL.revokeObjectURL(samAudioUrlRef.current);
        samAudioUrlRef.current = null;
      }

      handleSamSpeak(scriptToSpeak);
    }
  }, [
    teachPerson,
    teachTopic,
    transcript,
    quickSummary,
    detailedAnalysis,
    samOpen,
    samStepKey,
    audioFile,
    isTranscribing,
    fixedStepKey,
  ]);

  if (!isClient) return null;

  return createPortal(
    <>
      {!samOpen && (
        <button
          onClick={handleSamOpen}
          style={{
            position: 'fixed',
            top: '120px',
            right: '24px',
            width: '100px',
            height: '100px',
            borderRadius: '9999px',
            border: '2px solid #06b6d4',
            background: '#0f172a',
            color: '#e0f2fe',
            zIndex: 99999,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'inherit',
            cursor: 'pointer',
            boxShadow: '0 12px 30px rgba(15, 23, 42, 0.45)',
          }}
        >
          <span style={{ fontSize: '1.1rem', fontWeight: 700, lineHeight: 1 }}>Sam</span>
          <span style={{ fontSize: '0.75rem', opacity: 0.8, lineHeight: 1.2 }}>(your guide)</span>
        </button>
      )}

      {samOpen && (
        <div
          style={{
            position: 'fixed',
            top: '100px',
            right: '14px',
            zIndex: 99999,
          }}
        >
          <div
            onClick={handleSamVideoClick}
            style={{
              width: '200px',
              height: '200px',
              borderRadius: '9999px',
              overflow: 'hidden',
              boxShadow: '0 18px 40px rgba(15, 23, 42, 0.6)',
              backgroundColor: '#000',
              cursor: 'pointer',
              position: 'relative',
            }}
          >
            <video
              ref={videoRef}
              src={samVideoSrc}
              muted
              loop
              playsInline
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
            {samEnded && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'rgba(15, 23, 42, 0.35)',
                }}
              >
                <Icon
                  icon="mdi:replay"
                  style={{ fontSize: '3rem', color: 'rgba(255, 255, 255, 0.9)' }}
                />
              </div>
            )}
          </div>

          {/* Close button outside the circular video, top-right */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleSamClose();
            }}
            style={{
              position: 'absolute',
              top: '10px',
              right: '10px',
              width: '32px',
              height: '32px',
              borderRadius: '9999px',
              border: 'none',
              backgroundColor: 'rgba(0, 0, 0, 0.85)',
              color: 'white',
              fontSize: '20px',
              lineHeight: '32px',
              textAlign: 'center',
              cursor: 'pointer',
              padding: 0,
            }}
            aria-label="Close Sam"
          >
            ×
          </button>
        </div>
      )}

      <audio ref={audioRef} style={{ display: 'none' }} />
    </>,
    document.body,
  );
}
