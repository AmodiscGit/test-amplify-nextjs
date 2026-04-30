import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useDispatch } from 'react-redux';
import { useAuth } from 'src/s48/Hooks/useAuth';
import { useObject } from 'src/s48/Hooks/useObject';
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions';
import { setAnalysisData } from 'src/s48/Store/slices/analysisResults';
import { Icon } from '@iconify/react';
import Swal from 'sweetalert2';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, Typography, Card, CardContent, Grid, Paper, TextField } from '@mui/material';
import styles from 'src/styles/ASInput.module.css';
import { transcribeAudio } from 'src/services/assemblyAIService';
import { generateQuickSummary, generateDetailedAnalysis, pollAnalysisJob } from 'src/services/caseStructureService';
import { pollJobStatusWithBackoff } from 'src/utils/pollJobStatus';

// ============================================================================
// GLOBAL MESSAGE QUEUE - Catches messages that arrive before React mounts
// This runs BEFORE the React component, so we don't miss early messages
// ============================================================================
let messageQueue = [];

// Register global listener immediately (outside React lifecycle)
if (typeof window !== 'undefined') {
    console.log('🌍 ASInput: Registering GLOBAL postMessage listener (before React)...');
    console.log('🌍 ASInput: window.location.origin:', window.location.origin);
    
    window.addEventListener('message', (event) => {
        console.log('📨 ============ MESSAGE RECEIVED ============');
        console.log('📨 From origin:', event.origin);
        console.log('📨 Event data exists:', !!event.data);
        console.log('📨 Event data type:', event.data?.type || 'NO TYPE');
        console.log('📨 Full event.data:', event.data);
        console.log('📨 Current window.handleVideoCallback:', !!window.handleVideoCallback);
        console.log('📨 ==========================================');
        
        // Handle single video
        if (event.data && event.data.type === 'SEND_VIDEO_TO_ASINPUT') {
            console.log('✅ MATCHED! 🎥 Single video received from callapp.html');
            console.log('✅ Video name:', event.data.videoData?.name);
            console.log('✅ Video size:', event.data.videoData?.size);
            
            // Check if React component is ready and can process immediately
            if (window.handleVideoCallback && typeof window.handleVideoCallback === 'function') {
                console.log('✅ React component is READY - Processing message immediately!');
                try {
                    window.handleVideoCallback(event.data);
                    console.log('✅ Message processed successfully by React component');
                } catch (error) {
                    console.error('❌ Error calling handleVideoCallback:', error);
                }
            } else {
                console.log('⏳ React not ready yet - Queuing message for later processing');
                // Queue the message
                messageQueue.push(event.data);
                console.log(`✅ QUEUED - Queue size now: ${messageQueue.length}`);
            }
        }
        // Handle multiple videos
        else if (event.data && event.data.type === 'SEND_MULTIPLE_VIDEOS_TO_ASINPUT') {
            console.log('✅ MATCHED! 🎥 Multiple videos received from callapp.html');
            console.log(`✅ Video count: ${event.data.count}`);
            console.log('✅ Videos data:', event.data.videosData);
            
            // Check if React component is ready and can process immediately
            if (window.handleVideoCallback && typeof window.handleVideoCallback === 'function') {
                console.log('✅ React component is READY - Processing multiple videos immediately!');
                try {
                    // Process each video individually
                    if (event.data.videosData && Array.isArray(event.data.videosData)) {
                        event.data.videosData.forEach((videoData, index) => {
                            console.log(`✅ Processing video ${index + 1}/${event.data.count}: ${videoData.name}`);
                            window.handleVideoCallback({ videoData });
                        });
                        console.log(`✅ All ${event.data.count} videos processed successfully`);
                    } else {
                        console.error('❌ videosData is not an array or missing');
                    }
                } catch (error) {
                    console.error('❌ Error processing multiple videos:', error);
                }
            } else {
                console.log('⏳ React not ready yet - Queuing multiple videos for later processing');
                // Queue each video individually
                if (event.data.videosData && Array.isArray(event.data.videosData)) {
                    event.data.videosData.forEach((videoData) => {
                        messageQueue.push({ videoData });
                    });
                    console.log(`✅ QUEUED ${event.data.count} videos - Queue size now: ${messageQueue.length}`);
                }
            }
        }
        else {
            console.log('ℹ️ Message received but type does not match expected types (SEND_VIDEO_TO_ASINPUT or SEND_MULTIPLE_VIDEOS_TO_ASINPUT)');
        }
    });
    
    console.log('✅ GLOBAL postMessage listener successfully registered');
}

export default function ASInput() {
    const router = useRouter();
    const dispatch = useDispatch();
    const { user, loading: authLoading, logout } = useAuth();
    const userObj = useObject(user?.id || '__default__');
    const [roleCheckComplete, setRoleCheckComplete] = useState(false);
    const [hasSuperAccess, setHasSuperAccess] = useState(false);
    
    // Role-based redirect: Standard users should go to home-vfp
    const redirectDoneRef = useRef(false);
    useEffect(() => {
      if (redirectDoneRef.current) return;
      if (authLoading || !user || !userObj || !router.isReady) return; // Wait for auth completion, userObj, and router to fully load
      
      // Extract roles from user object
      const getRolesArray = (obj) => {
        const raw = obj?.props?.find(p => p.key === 'roles')?.value ?? obj?.roles ?? null;
        if (!raw) return [];
        if (Array.isArray(raw)) {
          return raw
            .map(r => {
              if (typeof r === 'string') return r;
              if (r && typeof r === 'object') return r.name ?? r.role ?? r.value ?? r.id ?? '';
              return '';
            })
            .filter(Boolean);
        }
        if (typeof raw === 'string') {
          return raw
            .split(/[\s,;]+/)
            .map(s => s.trim())
            .filter(Boolean);
        }
        return [];
      };
      
      const roles = getRolesArray(userObj);
      const envRoles = (process.env.NEXT_PUBLIC_SUPER_ROLES || process.env.NEXT_PUBLIC_SUPER_ROLE || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      const allowedSet = new Set(envRoles);
      const hasSuperAbility = roles.some(r => allowedSet.has(String(r)));

            // IMPORTANT: resolve role gate even when roles are empty (new users),
            // otherwise page can stay on Loading... forever.
            if (!hasSuperAbility) {
                console.log('🔄 Standard/no-role user detected - redirecting to home-vfp');
                setHasSuperAccess(false);
                setRoleCheckComplete(true);
                redirectDoneRef.current = true;
                router.replace('/app/home-vfp');
            } else {
                console.log('✅ Super user confirmed - allowing access to ASInput');
                setHasSuperAccess(true);
                setRoleCheckComplete(true);
                redirectDoneRef.current = true;
      }
    }, [authLoading, userObj, router?.isReady]);

    // State for videos received from callapp.html
    const [receivedVideos, setReceivedVideos] = useState([]);
    const [userModalOpen, setUserModalOpen] = useState(false);
    const [selectedVideoForAnalysis, setSelectedVideoForAnalysis] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState(null);
    const [previewModalOpen, setPreviewModalOpen] = useState(false);
    const [selectedVideoForPreview, setSelectedVideoForPreview] = useState(null);
    // Multi-video selection states
    const [selectedVideosForAnalysis, setSelectedVideosForAnalysis] = useState([]);
    const [bulkAnalysisMode, setBulkAnalysisMode] = useState(false);
    const [bulkAnalysisModalOpen, setBulkAnalysisModalOpen] = useState(false);
    const [bulkVideosBeingAnalyzed, setBulkVideosBeingAnalyzed] = useState([]); // Store videos for bulk analysis

    // Analysis workflow states
    const [isTranscribing, setIsTranscribing] = useState(false);
    const [isGeneratingQuickSummary, setIsGeneratingQuickSummary] = useState(false);
    const [quickSummary, setQuickSummary] = useState(null);
    const [aiFirstPrompt, setAiFirstPrompt] = useState(null); // Store initial AI-generated prompt
    const [editedSubheadings, setEditedSubheadings] = useState([]);
    const [analysisModalOpen, setAnalysisModalOpen] = useState(false);
    const [analysisError, setAnalysisError] = useState(null);
    const [videoTopic, setVideoTopic] = useState(''); // Topic for analysis
    const [videoAudience, setVideoAudience] = useState(''); // Audience for analysis
    const [isLoadingDetailedAnalysis, setIsLoadingDetailedAnalysis] = useState(false);
    const [detailedAnalysis, setDetailedAnalysis] = useState(null);
    const [phase2ModalOpen, setPhase2ModalOpen] = useState(false);
    const [currentTranscript, setCurrentTranscript] = useState(null); // Store transcript for Phase 2
    
    // Progress tracking for Phase 1
    const [progressModalOpen, setProgressModalOpen] = useState(false);
    const [currentPhase1Step, setCurrentPhase1Step] = useState('');
    const [phase1Progress, setPhase1Progress] = useState(0); // 0-100
    
    // Progress tracking for Phase 2
    const [phase2ProgressModalOpen, setPhase2ProgressModalOpen] = useState(false);
    const [currentPhase2Step, setCurrentPhase2Step] = useState('');
    const [phase2Progress, setPhase2Progress] = useState(0); // 0-100

    // Token tracking reference
    const tokenRef = useRef({
        assemblyCost: 0,
        geminiFirstPassTokens: 0,
        geminiDeepAnalysisTokens: 0,
        geminiPhase2TotalCost: 0,
    });

    // File input ref for test video upload
    const fileInputRef = useRef(null);

    // localStorage URL for communication (use localhost initially)
    const CALLAPP_URL = process.env.NEXT_PUBLIC_CALLAPP_URL || 'http://localhost:3001/callapp.html';

    // Listen for videos sent from callapp.html
    useEffect(() => {
        if (!hasSuperAccess) {
            if (typeof window !== 'undefined') {
                window.handleVideoCallback = null;
            }
            return;
        }

        console.log('✅ ASInput: React component mounted, setting up video handler...');
        
        const processVideoData = (messageData) => {
            console.log('✅ processVideoData called with:', messageData);
            
            const videoData = messageData.videoData;
            if (videoData) {
                console.log('📦 Video data extracted:', videoData);
                
                // Convert base64 blob back to Blob object if needed
                let blob = null;
                if (videoData.blobData) {
                    try {
                        // Convert base64 data URL back to Blob
                        const base64Data = videoData.blobData;
                        const blobType = videoData.blobType || 'video/webm';
                        
                        // Extract base64 string from data URL (format: "data:video/webm;base64,ABC123...")
                        const base64String = base64Data.includes(',') 
                            ? base64Data.split(',')[1] 
                            : base64Data;
                        
                        // Convert base64 to binary and create Blob
                        const binary = atob(base64String);
                        const bytes = new Uint8Array(binary.length);
                        for (let i = 0; i < binary.length; i++) {
                            bytes[i] = binary.charCodeAt(i);
                        }
                        blob = new Blob([bytes], { type: blobType });
                        console.log('✅ Blob reconstructed from base64, size:', blob.size, 'bytes');
                    } catch (err) {
                        console.error('❌ Error handling blob data:', err);
                    }
                }
                
                // Add video to received videos list with unique ID and timestamp
                const newVideo = {
                    id: `video_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                    name: videoData.name || `Video_${new Date().toLocaleTimeString()}`,
                    duration: videoData.duration || 0,
                    size: videoData.size || 0,
                    recordingId: videoData.recordingId || null,
                    timestamp: new Date().toISOString(),
                    blob: blob,
                    blobData: videoData.blobData,  // Keep base64 for backup
                    blobType: videoData.blobType || 'video/webm',
                    metadata: videoData.metadata || {},
                };
                
                console.log('✅ New video object created:', newVideo);
                setReceivedVideos(prev => [newVideo, ...prev]);
                
                Swal.fire({
                    title: 'Video Received',
                    text: `${newVideo.name} has been added to your video list`,
                    icon: 'success',
                    timer: 2000,
                });
            } else {
                console.warn('⚠️ videoData is missing or null');
            }
        };
        
        // Set global callback so the global listener can call this when messages arrive
        window.handleVideoCallback = processVideoData;
        console.log('✅ ASInput: Global callback registered');
        
        // Process any messages that were queued before React mounted
        if (messageQueue && messageQueue.length > 0) {
            console.log(`✅ ASInput: Processing ${messageQueue.length} queued message(s)...`);
            messageQueue.forEach((msg) => {
                console.log('📦 Processing queued message:', msg);
                processVideoData(msg);
            });
            // Clear the queue after processing
            messageQueue = [];
            console.log('✅ ASInput: Message queue cleared after processing');
        } else {
            console.log('ℹ️ ASInput: No queued messages to process');
        }
        
        // If a message arrived after callbacks were set but before this effect
        // runs, check one more time
        if (!messageQueue || messageQueue.length === 0) {
            console.log('✅ ASInput: Ready to receive new messages from callapp');
        }
        
        return () => {
            console.log('🧹 ASInput: Component unmounting, clearing callback');
            window.handleVideoCallback = null;
        };
    }, [hasSuperAccess]);

    // Format file size for display
    const formatFileSize = (bytes) => {
        if (!bytes) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
    };

    // Format duration in seconds to MM:SS
    const formatDuration = (seconds) => {
        if (!seconds) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    // Remove .webm suffix from labels shown in the UI.
    const formatDisplayVideoName = (name) => {
        if (!name || typeof name !== 'string') return name || '';
        return name.replace(/\.webm$/i, '');
    };

    // Stitch multiple transcripts together with proper formatting
    const stitchTranscripts = (transcripts) => {
        if (!transcripts || transcripts.length === 0) return '';
        
        return transcripts
            .map((transcriptData, index) => {
                const videoName = transcriptData.videoName || `Video ${index + 1}`;
                const transcript = transcriptData.text || transcriptData;
                return `[${videoName}]\n${transcript}`;
            })
            .join('\n\n--- END OF VIDEO SEGMENT ---\n\n');
    };

    // Toggle video selection for bulk analysis
    const toggleVideoSelection = (videoId) => {
        setSelectedVideosForAnalysis(prev => {
            if (prev.includes(videoId)) {
                return prev.filter(id => id !== videoId);
            } else {
                return [...prev, videoId];
            }
        });
    };

    // ========== TOKEN TRACKING FUNCTIONS (from PromptMaker.js) =========
    // Save Assembly AI tokens for transcription
    const saveAssemblyAITokens = async (assemblyCostValue, topic, audience, wordCount = 0, charCount = 0, durationSeconds = 0, ratePerMinute = 0.025) => {
        try {
            const userId = user?.id;
            if (!userId) {
                console.error('[Token-Tracking] Cannot save Assembly AI tokens - no authenticated user');
                return null;
            }

            const now = new Date();
            const timestamp = now.toISOString();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = String(now.getFullYear());

            const tokenObj = await objectFunctions.createEmptyObjectV2({
                parentId: userId,
                nameSpace: 'AMO.USER.VFP.TOKEN.TRACKING||TRANSCRIPTIONPHASE',
                name: `ASSEMBLY-AI||${timestamp}`,
                siloA: `userId||${userId}`,
                siloB: `MONTH||${month}`,
                siloC: `YEAR||${year}`,
                siloD: `TOPIC||${topic || 'no TOPIC'}`,
                siloE: `AUDIENCE||${audience || 'no AUDIENCE'}`,
                siloF: null,
                siloG: null,
            });

            if (!tokenObj?.obId) {
                console.error('[Token-Tracking] Failed to create Assembly AI token object');
                return null;
            }

            tokenObj.assemblyCost = assemblyCostValue || 0;
            tokenObj.wordCount = wordCount || 0;
            tokenObj.charCount = charCount || 0;
            tokenObj.durationSeconds = durationSeconds || 0;
            tokenObj.ratePerMinute = ratePerMinute;
            tokenObj.createdAt = timestamp;

            dispatch(objectFunctions.saveObject({ object: tokenObj }));
            console.log('✅ [TOKEN-TRACKING] Assembly AI tokens saved:', tokenObj.obId);
            return tokenObj.obId;
        } catch (err) {
            console.error('[Token-Tracking] Error saving Assembly AI tokens:', err);
            return null;
        }
    };

    // Save Gemini Phase 1 tokens (Quick Summary)
    const savePhase1Tokens = async (phase1TokensValue, topic, audience, inputTokens = 0, outputTokens = 0, cacheCreationTokens = 0, cacheReadTokens = 0, cacheUsed = false) => {
        try {
            const userId = user?.id;
            if (!userId) {
                console.error('[Token-Tracking] Cannot save Phase 1 tokens - no authenticated user');
                return null;
            }

            const now = new Date();
            const timestamp = now.toISOString();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = String(now.getFullYear());

            const tokenObj = await objectFunctions.createEmptyObjectV2({
                parentId: userId,
                nameSpace: 'AMO.USER.VFP.TOKEN.TRACKING||PHASEONE',
                name: `GEMINI-PHASE1||${timestamp}`,
                siloA: `userId||${userId}`,
                siloB: `MONTH||${month}`,
                siloC: `YEAR||${year}`,
                siloD: `TOPIC||${topic || 'no TOPIC'}`,
                siloE: `AUDIENCE||${audience || 'no AUDIENCE'}`,
                siloF: null,
                siloG: null,
            });

            if (!tokenObj?.obId) {
                console.error('[Token-Tracking] Failed to create Phase 1 token object');
                return null;
            }

            // Calculate costs based on token counts
            const inputRate = parseFloat(process.env.NEXT_PUBLIC_GEMINI_INPUT_RATE) || 0.075; // per 1M tokens
            const outputRate = parseFloat(process.env.NEXT_PUBLIC_GEMINI_OUTPUT_RATE) || 0.30;  // per 1M tokens
            const phase1InputCost = (inputTokens / 1000000) * inputRate;
            const phase1OutputCost = (outputTokens / 1000000) * outputRate;
            const phase1TotalCost = phase1InputCost + phase1OutputCost;
            
            tokenObj.geminiFirstPassTokens = phase1TokensValue || 0;
            tokenObj.inputTokens = inputTokens || 0;
            tokenObj.outputTokens = outputTokens || 0;
            tokenObj.geminiPhase1InputCost = phase1InputCost;
            tokenObj.geminiPhase1OutputCost = phase1OutputCost;
            tokenObj.geminiPhase1TotalCost = phase1TotalCost;
            tokenObj.cacheCreationInputTokens = String(cacheCreationTokens || 0);
            tokenObj.cacheReadInputTokens = String(cacheReadTokens || 0);
            tokenObj.cacheUsed = String(cacheUsed || false);
            tokenObj.createdAt = timestamp;

            dispatch(objectFunctions.saveObject({ object: tokenObj }));
            console.log('✅ [TOKEN-TRACKING] Phase 1 tokens saved:', tokenObj.obId);
            return tokenObj.obId;
        } catch (err) {
            console.error('[Token-Tracking] Error saving Phase 1 tokens:', err);
            return null;
        }
    };

    // Save Gemini Phase 2 tokens (Deep Analysis)
    const savePhase2Tokens = async (phase2TokensValue, topic, audience, inputTokens = 0, outputTokens = 0, cacheCreationTokens = 0, cacheReadTokens = 0, cacheUsed = false) => {
        try {
            const userId = user?.id;
            if (!userId) {
                console.error('[Token-Tracking] Cannot save Phase 2 tokens - no authenticated user');
                return null;
            }

            const now = new Date();
            const timestamp = now.toISOString();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = String(now.getFullYear());

            const tokenObj = await objectFunctions.createEmptyObjectV2({
                parentId: userId,
                nameSpace: 'AMO.USER.VFP.TOKEN.TRACKING||DEEPPHASE',
                name: `GEMINI-PHASE2||${timestamp}`,
                siloA: `userId||${userId}`,
                siloB: `MONTH||${month}`,
                siloC: `YEAR||${year}`,
                siloD: `TOPIC||${topic || 'no TOPIC'}`,
                siloE: `AUDIENCE||${audience || 'no AUDIENCE'}`,
                siloF: null,
                siloG: null,
            });

            if (!tokenObj?.obId) {
                console.error('[Token-Tracking] Failed to create Phase 2 token object');
                return null;
            }

            // Calculate costs based on token counts
            const inputRate = parseFloat(process.env.NEXT_PUBLIC_GEMINI_INPUT_RATE) || 0.075; // per 1M tokens
            const outputRate = parseFloat(process.env.NEXT_PUBLIC_GEMINI_OUTPUT_RATE) || 0.30;  // per 1M tokens
            const phase2InputCost = (inputTokens / 1000000) * inputRate;
            const phase2OutputCost = (outputTokens / 1000000) * outputRate;
            const phase2TotalCost = phase2InputCost + phase2OutputCost;
            
            tokenObj.geminiDeepAnalysisTokens = phase2TokensValue || 0;
            tokenObj.inputTokens = inputTokens || 0;
            tokenObj.outputTokens = outputTokens || 0;
            tokenObj.geminiPhase2InputCost = phase2InputCost;
            tokenObj.geminiPhase2OutputCost = phase2OutputCost;
            tokenObj.geminiPhase2TotalCost = phase2TotalCost;
            tokenObj.cacheCreationInputTokens = String(cacheCreationTokens || 0);
            tokenObj.cacheReadInputTokens = String(cacheReadTokens || 0);
            tokenObj.cacheUsed = String(cacheUsed || false);
            tokenObj.createdAt = timestamp;

            dispatch(objectFunctions.saveObject({ object: tokenObj }));
            console.log('✅ [TOKEN-TRACKING] Phase 2 tokens saved:', tokenObj.obId);
            return tokenObj.obId;
        } catch (err) {
            console.error('[Token-Tracking] Error saving Phase 2 tokens:', err);
            return null;
        }
    };

    // Redirect non-authenticated users
    useEffect(() => {
      if (!authLoading && !user && router?.isReady) {
                router.replace({
                    pathname: '/login',
                    query: { returnUrl: router.asPath || '/app/asinput' },
                });
      }
    }, [authLoading, user, router?.isReady]);

    if (authLoading) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
          <Typography>Loading...</Typography>
        </Box>
      );
    }

    if (!user) {
      return null;
    }

        if (!roleCheckComplete) {
            return (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
                    <Typography>Loading...</Typography>
                </Box>
            );
        }

        if (!hasSuperAccess) {
            return null;
        }

    const handleLogout = async () => {
        const result = await Swal.fire({
            title: 'Log out?',
            text: 'Are you sure you want to log out?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Yes, log out',
            cancelButtonText: 'Cancel',
            confirmButtonColor: '#d33',
        });
        if (!result.isConfirmed) return;
        try {
            await logout();
            router.replace('/');
        } catch (err) {
            console.error('Logout error:', err);
        }
    };

    const handleNavigate = (path) => {
        router.push(path);
    };

    const handleSelectVideo = (video) => {
        setSelectedVideoForAnalysis(video);
        setUserModalOpen(true);
    };

    const handlePlayVideo = (video) => {
        setSelectedVideoForPreview(video);
        setPreviewModalOpen(true);
    };

    const handleVideoAnalysis = async () => {
        if (!selectedVideoForAnalysis) return;
        
        setIsProcessing(true);
        setUserModalOpen(false);
        setAnalysisError(null);
        
        // Open progress modal
        setProgressModalOpen(true);
        setPhase1Progress(0);
        setCurrentPhase1Step('Preparing video...');
        
        try {
            console.log('[ANALYSIS] Starting Phase 1: Video Transcription and Quick Summary');
            console.log('[ANALYSIS] Video:', selectedVideoForAnalysis.name);
            
            // Step 1: Get the video blob
            let blob = selectedVideoForAnalysis.blob;
            
            if (!blob && selectedVideoForAnalysis.blobData) {
                console.log('[ANALYSIS] Reconstructing blob from base64...');
                setCurrentPhase1Step('Preparing video...');
                try {
                    const blobType = selectedVideoForAnalysis.blobType || 'video/webm';
                    const base64Data = selectedVideoForAnalysis.blobData;
                    const base64String = base64Data.includes(',') 
                        ? base64Data.split(',')[1] 
                        : base64Data;
                    
                    const binary = atob(base64String);
                    const bytes = new Uint8Array(binary.length);
                    for (let i = 0; i < binary.length; i++) {
                        bytes[i] = binary.charCodeAt(i);
                    }
                    blob = new Blob([bytes], { type: blobType });
                    console.log('[ANALYSIS] Blob reconstructed, size:', blob.size, 'bytes');
                } catch (err) {
                    console.error('[ANALYSIS] Blob reconstruction failed:', err);
                    throw new Error('Failed to process video file');
                }
            }
            
            if (!blob) {
                throw new Error('Video data not available');
            }

            // Step 2: Convert blob to File for transcription
            const videoFile = new File(
                [blob],
                selectedVideoForAnalysis.name,
                { type: selectedVideoForAnalysis.blobType || 'video/webm' }
            );
            
            console.log('[ANALYSIS] Video file ready for transcription:', videoFile.name, videoFile.size, 'bytes');
            
            // Step 3: Transcribe video (converts blob to text)
            setPhase1Progress(10);
            setCurrentPhase1Step('Transcribing audio...');
            setIsTranscribing(true);
            console.log('[ANALYSIS] Starting transcription via AssemblyAI...');
            
            const transcriptResponse = await transcribeAudio(videoFile, selectedVideoForAnalysis.recordingId);
            
            if (!transcriptResponse || !transcriptResponse.text) {
                throw new Error('Transcription failed or produced no text');
            }
            
            const transcript = transcriptResponse.text;
            console.log('[ANALYSIS] Transcription complete! Length:', transcript.length, 'characters');
            
            // Store transcript for Phase 2
            setCurrentTranscript(transcript);
            
            // Save Assembly AI tokens if available
            if (transcriptResponse.tokenUsage?.tokens?.assemblyAi) {
                const aaiData = transcriptResponse.tokenUsage.tokens.assemblyAi;
                const durationMinutes = aaiData.durationMinutes || 0;
                const durationSeconds = (aaiData.durationSeconds || aaiData.duration) || (durationMinutes * 60);
                const wordCount = aaiData.wordCount || 0;
                const charCount = aaiData.charCount || 0;
                const ratePerMinute = parseFloat(process.env.NEXT_PUBLIC_ASSEMBLYAI_RATE_PER_MINUTE || '0.025');
                const cost = (durationMinutes * ratePerMinute);
                
                tokenRef.current.assemblyCost = cost;
                console.log('[TOKEN-TRACKING] Assembly AI metrics:', { durationMinutes, wordCount, cost });
                
                await saveAssemblyAITokens(
                    cost,
                    videoTopic || selectedVideoForAnalysis.name,
                    videoAudience || 'no AUDIENCE',
                    wordCount,
                    charCount,
                    durationSeconds,
                    ratePerMinute
                );
            }
            
            setIsTranscribing(false);
            
            // Step 4: Generate Phase 1 Quick Summary
            setPhase1Progress(50);
            setCurrentPhase1Step('Generating educational summary...');
            setIsGeneratingQuickSummary(true);
            console.log('[ANALYSIS] Starting Phase 1: Quick Summary generation...');
            console.log('[ANALYSIS] Topic:', videoTopic || '(auto-detect)');
            console.log('[ANALYSIS] Audience:', videoAudience || '(not specified)');
            
            const response = await generateQuickSummary(
                transcript,
                videoTopic || selectedVideoForAnalysis.name,
                videoAudience || '',
                user?.id || null
            );
            
            const summary = response.data || response;
            const tokenUsagePhase1 = response.tokenUsage;
            
            console.log('[ANALYSIS] Phase 1 complete! Generated', summary.subheadings?.length, 'subheadings');
            console.log('[ANALYSIS] Topic identified:', summary.topic);
            
            // Store the quick summary and make editable copy
            setQuickSummary(summary);
            setAiFirstPrompt(summary); // Store for Phase 2 training data
            setEditedSubheadings([...summary.subheadings]);
            
            // Save Phase 1 tokens
            if (tokenUsagePhase1?.tokens?.geminiQuickSummary) {
                const geminiPhase1 = tokenUsagePhase1.tokens.geminiQuickSummary;
                const phase1Tokens = geminiPhase1.totalTokens || 0;
                const inputTokens = geminiPhase1.inputTokens || 0;
                const outputTokens = geminiPhase1.outputTokens || 0;
                const cacheCreationTokens = geminiPhase1.cacheCreationInputTokens || 0;
                const cacheReadTokens = geminiPhase1.cacheReadInputTokens || 0;
                const cacheUsed = geminiPhase1.cacheUsed || false;
                
                tokenRef.current.geminiFirstPassTokens = phase1Tokens;
                console.log('[TOKEN-TRACKING] Gemini Phase 1 metrics:', { phase1Tokens, inputTokens, outputTokens });
                
                await savePhase1Tokens(
                    phase1Tokens,
                    summary.topic || videoTopic || selectedVideoForAnalysis.name,
                    videoAudience || 'no AUDIENCE',
                    inputTokens,
                    outputTokens,
                    cacheCreationTokens,
                    cacheReadTokens,
                    cacheUsed
                );
            }
            
            setIsGeneratingQuickSummary(false);
            setIsProcessing(false);
            setPhase1Progress(100);
            setCurrentPhase1Step('Complete!');
            
            // Close progress modal and open analysis modal
            setTimeout(() => {
                setProgressModalOpen(false);
                setAnalysisModalOpen(true);
            }, 500);
            
        } catch (err) {
            console.error('[ANALYSIS] Error:', err);
            setAnalysisError(err.message);
            setIsProcessing(false);
            setIsTranscribing(false);
            setIsGeneratingQuickSummary(false);
            setUserModalOpen(false);
            setProgressModalOpen(false);
            
            Swal.fire({
                title: 'Analysis Failed',
                text: err.message || 'Failed to analyze video',
                icon: 'error',
                confirmButtonText: 'OK',
                confirmButtonColor: '#d32f2f',
            });
        }
    };

    // Handle Bulk Video Analysis (Multiple Videos)
    const handleBulkVideoAnalysis = async () => {
        if (!selectedVideosForAnalysis || selectedVideosForAnalysis.length === 0) {
            Swal.fire({
                title: 'No Videos Selected',
                text: 'Please select at least one video to analyze',
                icon: 'warning',
            });
            return;
        }

        // Get the actual video objects
        const videosToAnalyze = receivedVideos.filter(v => selectedVideosForAnalysis.includes(v.id));
        
        if (videosToAnalyze.length === 0) {
            Swal.fire({
                title: 'Videos Not Found',
                text: 'Could not find selected videos',
                icon: 'error',
            });
            return;
        }

        setIsProcessing(true);
        setBulkAnalysisModalOpen(false);
        setAnalysisError(null);

        // Open progress modal
        setProgressModalOpen(true);
        setPhase1Progress(0);
        setCurrentPhase1Step(`Preparing ${videosToAnalyze.length} videos...`);

        try {
            console.log('[BULK-ANALYSIS] Starting Phase 1: Multi-Video Transcription');
            console.log('[BULK-ANALYSIS] Number of videos:', videosToAnalyze.length);
            
            // Store videos for dispatch to home.js
            setBulkVideosBeingAnalyzed(videosToAnalyze);
            
            const transcripts = [];
            let totalAssemblyCost = 0;
            let totalWordCount = 0;
            let totalCharCount = 0;
            let totalDurationSeconds = 0;

            // Step 1: Transcribe each video
            for (let i = 0; i < videosToAnalyze.length; i++) {
                const video = videosToAnalyze[i];
                const progressPercent = Math.round((i / videosToAnalyze.length) * 40);
                setPhase1Progress(progressPercent);
                setCurrentPhase1Step(`Transcribing video ${i + 1}/${videosToAnalyze.length}: ${formatDisplayVideoName(video.name)}...`);
                
                console.log(`[BULK-ANALYSIS] Transcribing video ${i + 1}/${videosToAnalyze.length}: ${video.name}`);
                
                try {
                    // Get blob
                    let blob = video.blob;
                    
                    if (!blob && video.blobData) {
                        console.log(`[BULK-ANALYSIS] Reconstructing blob for ${video.name}...`);
                        const blobType = video.blobType || 'video/webm';
                        const base64Data = video.blobData;
                        const base64String = base64Data.includes(',') 
                            ? base64Data.split(',')[1] 
                            : base64Data;
                        
                        const binary = atob(base64String);
                        const bytes = new Uint8Array(binary.length);
                        for (let j = 0; j < binary.length; j++) {
                            bytes[j] = binary.charCodeAt(j);
                        }
                        blob = new Blob([bytes], { type: blobType });
                    }
                    
                    if (!blob) {
                        throw new Error(`No video data available for ${video.name}`);
                    }

                    // Convert to File for transcription
                    const videoFile = new File(
                        [blob],
                        video.name,
                        { type: video.blobType || 'video/webm' }
                    );

                    // Transcribe
                    const transcriptResponse = await transcribeAudio(videoFile, video.recordingId);
                    
                    if (!transcriptResponse || !transcriptResponse.text) {
                        throw new Error(`Transcription failed for ${video.name}`);
                    }

                    transcripts.push({
                        videoName: video.name,
                        text: transcriptResponse.text,
                    });

                    console.log(`[BULK-ANALYSIS] Video ${i + 1} transcribed! Length:`, transcriptResponse.text.length);

                    // Track metrics
                    if (transcriptResponse.tokenUsage?.tokens?.assemblyAi) {
                        const aaiData = transcriptResponse.tokenUsage.tokens.assemblyAi;
                        const durationMinutes = aaiData.durationMinutes || 0;
                        const durationSeconds = (aaiData.durationSeconds || aaiData.duration) || (durationMinutes * 60);
                        const wordCount = aaiData.wordCount || 0;
                        const charCount = aaiData.charCount || 0;
                        const ratePerMinute = parseFloat(process.env.NEXT_PUBLIC_ASSEMBLYAI_RATE_PER_MINUTE || '0.025');
                        const cost = (durationMinutes * ratePerMinute);
                        
                        totalAssemblyCost += cost;
                        totalWordCount += wordCount;
                        totalCharCount += charCount;
                        totalDurationSeconds += durationSeconds;
                    }

                } catch (transcriptError) {
                    console.error(`[BULK-ANALYSIS] Error transcribing video ${i + 1}:`, transcriptError);
                    throw new Error(`Failed to transcribe "${video.name}": ${transcriptError.message}`);
                }
            }

            // Save Assembly AI tokens for all videos
            if (totalAssemblyCost > 0 || totalWordCount > 0) {
                tokenRef.current.assemblyCost = totalAssemblyCost;
                console.log('[TOKEN-TRACKING] Bulk Assembly AI metrics:', { 
                    videoCount: videosToAnalyze.length,
                    totalWordCount,
                    totalAssemblyCost,
                    totalDurationSeconds
                });
                
                await saveAssemblyAITokens(
                    totalAssemblyCost,
                    videoTopic || `${videosToAnalyze.length} videos`,
                    videoAudience || 'no AUDIENCE',
                    totalWordCount,
                    totalCharCount,
                    totalDurationSeconds,
                    parseFloat(process.env.NEXT_PUBLIC_ASSEMBLYAI_RATE_PER_MINUTE || '0.025')
                );
            }

            // Step 2: Stitch transcripts together
            setPhase1Progress(45);
            setCurrentPhase1Step('Stitching transcripts together...');
            console.log('[BULK-ANALYSIS] Stitching transcripts...');
            
            const stitchedTranscript = stitchTranscripts(transcripts);
            console.log('[BULK-ANALYSIS] Stitched transcript length:', stitchedTranscript.length);

            // Store stitched transcript
            setCurrentTranscript(stitchedTranscript);

            // Step 3: Generate Phase 1 Quick Summary from stitched transcript
            setPhase1Progress(50);
            setCurrentPhase1Step('Generating educational summary...');
            setIsGeneratingQuickSummary(true);
            console.log('[BULK-ANALYSIS] Starting Phase 1: Quick Summary generation...');
            console.log('[BULK-ANALYSIS] Topic:', videoTopic || '(auto-detect)');
            console.log('[BULK-ANALYSIS] Audience:', videoAudience || '(not specified)');
            
            const response = await generateQuickSummary(
                stitchedTranscript,
                videoTopic || `Analysis of ${videosToAnalyze.length} videos`,
                videoAudience || '',
                user?.id || null
            );
            
            const summary = response.data || response;
            const tokenUsagePhase1 = response.tokenUsage;
            
            console.log('[BULK-ANALYSIS] Phase 1 complete! Generated', summary.subheadings?.length, 'subheadings');
            console.log('[BULK-ANALYSIS] Topic identified:', summary.topic);
            
            // Store the quick summary and make editable copy
            setQuickSummary(summary);
            setAiFirstPrompt(summary);
            setEditedSubheadings([...summary.subheadings]);

            // Save Phase 1 tokens
            if (tokenUsagePhase1?.tokens?.geminiQuickSummary) {
                const geminiPhase1 = tokenUsagePhase1.tokens.geminiQuickSummary;
                const phase1Tokens = geminiPhase1.totalTokens || 0;
                const inputTokens = geminiPhase1.inputTokens || 0;
                const outputTokens = geminiPhase1.outputTokens || 0;
                const cacheCreationTokens = geminiPhase1.cacheCreationInputTokens || 0;
                const cacheReadTokens = geminiPhase1.cacheReadInputTokens || 0;
                const cacheUsed = geminiPhase1.cacheUsed || false;
                
                tokenRef.current.geminiFirstPassTokens = phase1Tokens;
                console.log('[TOKEN-TRACKING] Bulk Gemini Phase 1 metrics:', { phase1Tokens, inputTokens, outputTokens });
                
                await savePhase1Tokens(
                    phase1Tokens,
                    summary.topic || videoTopic || `${videosToAnalyze.length} videos`,
                    videoAudience || 'no AUDIENCE',
                    inputTokens,
                    outputTokens,
                    cacheCreationTokens,
                    cacheReadTokens,
                    cacheUsed
                );
            }
            
            setIsGeneratingQuickSummary(false);
            setIsProcessing(false);
            setPhase1Progress(100);
            setCurrentPhase1Step('Complete!');
            
            // Close progress modal and open analysis modal
            setTimeout(() => {
                setProgressModalOpen(false);
                setAnalysisModalOpen(true);
            }, 500);
            
        } catch (err) {
            console.error('[BULK-ANALYSIS] Error:', err);
            setAnalysisError(err.message);
            setIsProcessing(false);
            setIsGeneratingQuickSummary(false);
            setBulkAnalysisModalOpen(false);
            setProgressModalOpen(false);
            
            Swal.fire({
                title: 'Bulk Analysis Failed',
                text: err.message || 'Failed to analyze videos',
                icon: 'error',
                confirmButtonText: 'OK',
                confirmButtonColor: '#d32f2f',
            });
        }
    };

    const handleDeleteVideo = (videoId) => {
        Swal.fire({
            title: 'Delete Video?',
            text: 'This action cannot be undone',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Delete',
        }).then((result) => {
            if (result.isConfirmed) {
                setReceivedVideos(prev => prev.filter(v => v.id !== videoId));
                Swal.fire('Deleted!', 'Video has been removed', 'success');
            }
        });
    };

    // Update an edited subheading
    const handleUpdateSubheading = (index, field, value) => {
        const updated = [...editedSubheadings];
        updated[index] = { ...updated[index], [field]: value };
        setEditedSubheadings(updated);
    };

    const handleCloseAnalysisModal = () => {
        setAnalysisModalOpen(false);
        setQuickSummary(null);
        setEditedSubheadings([]);
    };

    // Test Upload: Handle local video file selection
    const handleTestVideoUpload = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // Validate file is a video
        if (!file.type.startsWith('video/')) {
            Swal.fire({
                title: 'Invalid File',
                text: 'Please select a video file (MP4, WebM, MOV, etc.)',
                icon: 'error',
                confirmButtonText: 'OK',
            });
            return;
        }

        console.log('[TEST-UPLOAD] Video file selected:', file.name, 'Size:', file.size, 'Type:', file.type);

        // Convert file to File object for S3 compatibility (not Blob)
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                // Create a File object (not Blob) for S3 compatibility with name and lastModified
                const fileObj = new File([e.target.result], file.name, { 
                    type: file.type,
                    lastModified: Date.now()
                });
                const videoId = `video_test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                
                const testVideo = {
                    id: videoId,
                    name: file.name,
                    duration: 0, // Will be determined from video metadata if needed
                    size: file.size,
                    recordingId: `test_${videoId}`,
                    timestamp: new Date().toISOString(),
                    blob: fileObj,  // Now a File object with all required properties (name, size, type, lastModified)
                    blobData: null, // Will be set during analysis if needed
                    blobType: file.type,
                    metadata: {
                        uploadedAt: new Date().toISOString(),
                        isTestUpload: true,
                    },
                };

                console.log('[TEST-UPLOAD] Video object created:', testVideo);
                
                // Add to received videos
                setReceivedVideos(prev => [testVideo, ...prev]);
                
                // Auto-trigger analysis modal
                setSelectedVideoForAnalysis(testVideo);
                setUserModalOpen(true);
                
                Swal.fire({
                    title: 'Video Uploaded',
                    text: `${file.name} ready for analysis. Click "Start Analysis" to proceed.`,
                    icon: 'success',
                    timer: 2000,
                });
                
                console.log('[TEST-UPLOAD] Analysis modal opened for test video');
                
            } catch (err) {
                console.error('[TEST-UPLOAD] Error processing video:', err);
                Swal.fire({
                    title: 'Error',
                    text: 'Failed to process video file: ' + err.message,
                    icon: 'error',
                });
            }
        };

        reader.onerror = () => {
            console.error('[TEST-UPLOAD] FileReader error');
            Swal.fire({
                title: 'Error',
                text: 'Failed to read video file',
                icon: 'error',
            });
        };

        reader.readAsArrayBuffer(file);
        
        // Reset file input
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // Polling function for async Phase 2 jobs
    const startPollingForResults = async (jobId) => {
        console.log('[PHASE2-POLLING] Starting to poll for job:', jobId);
        setIsLoadingDetailedAnalysis(true);
        
        // Open progress modal
        setPhase2ProgressModalOpen(true);
        setPhase2Progress(20);
        setCurrentPhase2Step('Analyzing transcript with AI models...');
        
        try {
            // Use new polling function with exponential backoff
            const result = await pollJobStatusWithBackoff(jobId, {
                onProgress: (status, progress) => {
                    const { attempt } = progress;
                    // Map polling attempts to progress bar (20% to 90%)
                    const pollProgress = Math.min(20 + (attempt / 120) * 70, 90);
                    setPhase2Progress(Math.round(pollProgress));
                    setCurrentPhase2Step(`Processing (Status: ${status}, Attempt: ${attempt})...`);
                    console.log(`[PHASE2-POLLING] Attempt ${attempt}: ${status}`);
                },
            });
            
            console.log('[PHASE2-POLLING] Job completed! Processing results...');
            
            // Extract analysis data
            const analysisData = result.result || result.data || result;
            if (!analysisData) {
                throw new Error('No analysis data in result');
            }
            
            setPhase2Progress(95);
            setCurrentPhase2Step('Processing results...');
            
            // Store and display results
            setDetailedAnalysis(analysisData);
            
            // Save Phase 2 tokens if available
            if (result.tokenUsage?.tokens?.geminiDeepAnalysis) {
                const geminiPhase2 = result.tokenUsage.tokens.geminiDeepAnalysis;
                const phase2Tokens = geminiPhase2.totalTokens || 0;
                const inputTokens = geminiPhase2.inputTokens || 0;
                const outputTokens = geminiPhase2.outputTokens || 0;
                const cacheCreationTokens = geminiPhase2.cacheCreationInputTokens || 0;
                const cacheReadTokens = geminiPhase2.cacheReadInputTokens || 0;
                const cacheUsed = geminiPhase2.cacheUsed || false;
                
                tokenRef.current.geminiDeepAnalysisTokens = phase2Tokens;
                console.log('[TOKEN-TRACKING] Gemini Phase 2 metrics:', { phase2Tokens, inputTokens, outputTokens });
                
                await savePhase2Tokens(
                    phase2Tokens,
                    videoTopic || selectedVideoForAnalysis?.name,
                    videoAudience || 'no AUDIENCE',
                    inputTokens,
                    outputTokens,
                    cacheCreationTokens,
                    cacheReadTokens,
                    cacheUsed
                );
            }

            // 🎯 NOTE: Phase 2 analysis final output will be saved to AMO.USER.VFP.CASE.AIOUTPUTS
            // when the case is created with the correct caseObjectId parentId
            
            setIsLoadingDetailedAnalysis(false);
            setPhase2Progress(100);
            setCurrentPhase2Step('Complete!');
            
            // Close progress modal and open Phase 2 results modal
            setTimeout(() => {
                setPhase2ProgressModalOpen(false);
                setPhase2ModalOpen(true);
            }, 500);
            
            Swal.fire({
                title: 'Phase 2 Complete! ✨',
                text: 'Your comprehensive teaching case analysis is ready.',
                icon: 'success',
                confirmButtonText: 'View Results',
                confirmButtonColor: '#667eea',
            }).then(() => {
                // Dispatch analysis data to Redux before navigation
                // Check if this is bulk analysis with multiple videos
                if (bulkVideosBeingAnalyzed.length > 0) {
                    const bulkSourceFiles = bulkVideosBeingAnalyzed.map(v => {
                        let sourceFile = v.blob;
                        if (sourceFile && !(sourceFile instanceof File)) {
                            sourceFile = new File(
                                [sourceFile],
                                v.name || 'video.mp4',
                                { 
                                    type: v.blobType || 'video/mp4',
                                    lastModified: Date.now()
                                }
                            );
                        }
                        return sourceFile || v;
                    });
                    dispatch(setAnalysisData({
                        ...analysisData,
                        sourceAudioFiles: bulkSourceFiles,
                        sourceFileNames: bulkVideosBeingAnalyzed.map(v => v.name),
                        isBulkAnalysis: true,
                    }));
                } else {
                    // Single video analysis
                    let sourceFile = selectedVideoForAnalysis?.blob;
                    if (sourceFile && !(sourceFile instanceof File)) {
                        sourceFile = new File(
                            [sourceFile],
                            selectedVideoForAnalysis?.name || 'video.mp4',
                            { 
                                type: selectedVideoForAnalysis?.blobType || 'video/mp4',
                                lastModified: Date.now()
                            }
                        );
                    }
                    dispatch(setAnalysisData({
                        ...analysisData,
                        sourceAudioFile: sourceFile || selectedVideoForAnalysis,
                        sourceFileName: selectedVideoForAnalysis?.name || 'video',
                    }));
                }
                // Navigate to home with analysis context
                router.push('/app/home?from=analysis&contentLevel=3');
            });
            
        } catch (err) {
            console.error('[PHASE2-POLLING] Error:', err);
            setIsLoadingDetailedAnalysis(false);
            setPhase2ProgressModalOpen(false);
            
            Swal.fire({
                title: 'Analysis Failed',
                text: err.message || 'Failed to retrieve analysis results',
                icon: 'error',
                confirmButtonText: 'OK',
                confirmButtonColor: '#d32f2f',
            });
        }
    };

    // Handle Phase 2: Generate Detailed Analysis
    const handleGenerateDetailedAnalysis = async () => {
        if (!currentTranscript) {
            Swal.fire({
                title: 'Error',
                text: 'No transcript available. Please run Phase 1 first.',
                icon: 'error',
            });
            return;
        }

        setIsLoadingDetailedAnalysis(true);
        setAnalysisModalOpen(false);
        
        // Open progress modal
        setPhase2ProgressModalOpen(true);
        setPhase2Progress(0);
        setCurrentPhase2Step('Generating detailed analysis...');
        
        try {
            console.log('[PHASE2] Starting Phase 2: Detailed Analysis');
            console.log('[PHASE2] Params: transcript length =', currentTranscript.length);
            console.log('[PHASE2] Topic:', videoTopic || selectedVideoForAnalysis?.name);
            console.log('[PHASE2] Audience:', videoAudience);
            console.log('[PHASE2] Subheadings:', editedSubheadings.length);
            
            // Call generateDetailedAnalysis with EXACT same params as PromptMaker
            const result = await generateDetailedAnalysis(
                currentTranscript,
                videoTopic || selectedVideoForAnalysis?.name,
                editedSubheadings,
                videoAudience || '',
                aiFirstPrompt
            );
            
            // Handle async response (large transcripts)
            if (result.isAsync) {
                console.log('⏳ Analysis queued for async processing - Job ID:', result.jobId);
                
                setPhase2Progress(20);
                setCurrentPhase2Step('Processing in background (this may take 5-15 minutes)...');
                
                setIsLoadingDetailedAnalysis(false);
                
                Swal.fire({
                    icon: 'info',
                    title: 'Large Transcript Detected',
                    html: `<p>Your transcript is large and will be processed in the background.</p>
                           <p><strong>Job ID:</strong> ${result.jobId}</p>
                           <p>Processing time: 5-15 minutes depending on length</p>`,
                    confirmButtonText: 'Start Polling',
                    cancelButtonText: 'Later',
                    showCancelButton: true,
                    confirmButtonColor: '#06b6d4',
                }).then((dialogResult) => {
                    if (dialogResult.isConfirmed) {
                        startPollingForResults(result.jobId);
                    } else {
                        setPhase2ProgressModalOpen(false);
                    }
                });
                return;
            }
            
            // Handle sync response (small transcripts)
            setPhase2Progress(50);
            setCurrentPhase2Step('Processing analysis results...');
            
            const analysis = result.data;
            console.log('[PHASE2] Analysis generated:', analysis);
            
            setDetailedAnalysis(analysis);
            
            // Save Phase 2 tokens
            if (result.tokenUsage?.tokens?.geminiDeepAnalysis) {
                const geminiPhase2 = result.tokenUsage.tokens.geminiDeepAnalysis;
                const phase2Tokens = geminiPhase2.totalTokens || 0;
                const inputTokens = geminiPhase2.inputTokens || 0;
                const outputTokens = geminiPhase2.outputTokens || 0;
                const cacheCreationTokens = geminiPhase2.cacheCreationInputTokens || 0;
                const cacheReadTokens = geminiPhase2.cacheReadInputTokens || 0;
                const cacheUsed = geminiPhase2.cacheUsed || false;
                
                tokenRef.current.geminiDeepAnalysisTokens = phase2Tokens;
                console.log('[TOKEN-TRACKING] Gemini Phase 2 metrics:', { phase2Tokens, inputTokens, outputTokens });
                
                await savePhase2Tokens(
                    phase2Tokens,
                    videoTopic || selectedVideoForAnalysis?.name,
                    videoAudience || 'no AUDIENCE',
                    inputTokens,
                    outputTokens,
                    cacheCreationTokens,
                    cacheReadTokens,
                    cacheUsed
                );
            }

            // 🎯 NOTE: Phase 2 analysis final output will be saved to AMO.USER.VFP.CASE.AIOUTPUTS
            // when the case is created with the correct caseObjectId parentId
            
            setIsLoadingDetailedAnalysis(false);
            setPhase2Progress(100);
            setCurrentPhase2Step('Complete!');
            
            // Dispatch analysis data to Redux BEFORE navigating
            // Check if this is bulk analysis with multiple videos
            if (bulkVideosBeingAnalyzed.length > 0) {
                const bulkSourceFiles = bulkVideosBeingAnalyzed.map(v => {
                    let sourceFile = v.blob;
                    if (sourceFile && !(sourceFile instanceof File)) {
                        sourceFile = new File(
                            [sourceFile],
                            v.name || 'video.mp4',
                            { 
                                type: v.blobType || 'video/mp4',
                                lastModified: Date.now()
                            }
                        );
                    }
                    return sourceFile || v;
                });
                dispatch(setAnalysisData({
                    ...analysis,
                    sourceAudioFiles: bulkSourceFiles,
                    sourceFileNames: bulkVideosBeingAnalyzed.map(v => v.name),
                    isBulkAnalysis: true,
                }));
                console.log('[PHASE2] Bulk analysis (', bulkVideosBeingAnalyzed.length, 'videos) dispatched to Redux');
            } else {
                // Single video analysis
                let sourceFile = selectedVideoForAnalysis?.blob;
                if (sourceFile && !(sourceFile instanceof File)) {
                    sourceFile = new File(
                        [sourceFile],
                        selectedVideoForAnalysis?.name || 'video.mp4',
                        { 
                            type: selectedVideoForAnalysis?.blobType || 'video/mp4',
                            lastModified: Date.now()
                        }
                    );
                }
                dispatch(setAnalysisData({
                    ...analysis,  // Use locally captured analysis, not state variable
                    sourceAudioFile: sourceFile || selectedVideoForAnalysis,
                    sourceFileName: selectedVideoForAnalysis?.name || 'video',
                }));
                console.log('[PHASE2] Single video analysis dispatched to Redux');
            }
            
            // Close progress modal and open Phase 2 results modal
            setTimeout(() => {
                setPhase2ProgressModalOpen(false);
                setPhase2ModalOpen(true);
            }, 500);
            
        } catch (err) {
            console.error('[PHASE2] Error:', err);
            setIsLoadingDetailedAnalysis(false);
            setPhase2ProgressModalOpen(false);
            
            Swal.fire({
                icon: 'error',
                title: 'Analysis Failed',
                text: err.message || 'Failed to generate detailed analysis',
                confirmButtonText: 'OK',
                confirmButtonColor: '#d32f2f',
            });
        }
    };

    // Handle Phase 2 completion - Sync path

    return (
        <Box sx={{ minHeight: '100vh', background: 'linear-gradient(135deg, #E0F4FF 0%, #FFE0F0 35%, #E0FFE0 70%, #F0F0FF 100%)', padding: '20px' }}>
            {/* Header */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Icon icon="mdi:movie-play" width={32} height={32} style={{ color: '#667eea' }} />
                    <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#333' }}>
                     AMODISC - Video Analysis Center
                    </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: '10px' }}>
                    {/* <Button
                        variant="outlined"
                        onClick={() => handleNavigate('/app/home-vfp')}
                        sx={{ textTransform: 'none', fontWeight: 500 }}
                    >
                        Home
                    </Button> */}
                    <Button
                        variant="contained"
                        color="error"
                        onClick={handleLogout}
                        sx={{ textTransform: 'none', fontWeight: 500 }}
                    >
                        Logout
                    </Button>
                </Box>
            </Box>

            

            {/* Info Box */}
            <Paper sx={{ padding: '20px', marginBottom: '30px', backgroundColor: 'rgba(255,255,255,0.8)' }}>
                <Typography variant="body1" sx={{ color: '#666', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Icon icon="mdi:information-variant" width={20} height={20} style={{ color: '#ff9800', flexShrink: 0 }} />
                    <span><strong>Select a video or multiple videos to make your AI tutorial.</strong></span>
                </Typography>
                {/* <Typography variant="body2" sx={{ color: '#999' }}>
                    Callapp URL for video recording: <code style={{ backgroundColor: '#f0f0f0', padding: '4px 8px', borderRadius: '4px' }}>{CALLAPP_URL}</code>
                </Typography> */}
            </Paper>

            {/* Bulk Analysis Controls */}
            {selectedVideosForAnalysis.length > 0 && (
                <Paper sx={{ 
                    padding: '16px', 
                    marginBottom: '30px', 
                    backgroundColor: 'rgba(102, 126, 234, 0.1)', 
                    border: '2px solid #667eea',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '16px'
                }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <Icon icon="mdi:checkbox-marked-multiple" width={24} height={24} style={{ color: '#667eea' }} />
                        <Typography variant="body2" sx={{ color: '#667eea', fontWeight: '500' }}>
                            {selectedVideosForAnalysis.length} video{selectedVideosForAnalysis.length !== 1 ? 's' : ''} selected
                        </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: '8px' }}>
                        <Button
                            variant="outlined"
                            size="small"
                            onClick={() => {
                                setSelectedVideosForAnalysis([]);
                                setBulkVideosBeingAnalyzed([]);
                            }}
                            sx={{ textTransform: 'none' }}
                        >
                            Clear
                        </Button>
                        <Button
                            variant="contained"
                            size="small"
                            onClick={() => setBulkAnalysisModalOpen(true)}
                            sx={{
                                background: '#764ba2',
                                textTransform: 'none',
                                fontWeight: 500,
                            }}
                            startIcon={<Icon icon="mdi:play-multiple" />}
                        >
                            Analyze Selected Videos
                        </Button>
                    </Box>
                </Paper>
            )}

            {/* Received Videos Grid */}
            {receivedVideos.length === 0 ? (
                <Paper sx={{ padding: '60px', textAlign: 'center', backgroundColor: 'rgba(255,255,255,0.9)' }}>
                    <Icon icon="mdi:video-off" width={60} height={60} style={{ color: '#ccc', marginBottom: '20px' }} />
                    <Typography variant="h6" sx={{ color: '#999' }}>
                        No videos received yet
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#bbb', marginTop: '10px' }}>
                        Open callapp.html to record and send videos here
                    </Typography>
                </Paper>
            ) : (
                <Grid container spacing={3}>
                    {receivedVideos.map((video) => (
                        <Grid item xs={12} sm={6} md={4} key={video.id}>
                            <Card
                                sx={{
                                    borderRadius: '12px',
                                    padding: '16px',
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    transition: 'transform 0.2s, box-shadow 0.2s',
                                    '&:hover': {
                                        transform: 'translateY(-4px)',
                                        boxShadow: '0 12px 24px rgba(0,0,0,0.15)',
                                    },
                                    backgroundColor: 'rgba(255,255,255,0.95)',
                                    position: 'relative',
                                }}
                            >
                                {/* Selection Checkbox - Top Right Corner */}
                                <Box
                                    sx={{
                                        position: 'absolute',
                                        top: '8px',
                                        right: '8px',
                                        zIndex: 10,
                                        cursor: 'pointer',
                                    }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        toggleVideoSelection(video.id);
                                    }}
                                >
                                    <Box
                                        sx={{
                                            width: '14px',
                                            height: '14px',
                                            border: selectedVideosForAnalysis.includes(video.id) ? '1.5px solid #667eea' : '1.5px solid #ccc',
                                            borderRadius: '2px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            backgroundColor: selectedVideosForAnalysis.includes(video.id) ? '#667eea' : 'white',
                                            transition: 'all 0.2s ease',
                                            '&:hover': {
                                                borderColor: '#667eea',
                                                boxShadow: '0 0 8px rgba(102, 126, 234, 0.3)',
                                            },
                                        }}
                                    >
                                        {selectedVideosForAnalysis.includes(video.id) && (
                                            <Icon icon="mdi:check" width={10} height={10} style={{ color: 'white' }} />
                                        )}
                                    </Box>
                                </Box>

                                <CardContent sx={{ flexGrow: 1 }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', marginBottom: '12px' }}>
                                        <Icon icon="mdi:video" width={24} height={24} style={{ marginRight: '8px', color: '#FF6B6B' }} />
                                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#333' }} noWrap>
                                            {formatDisplayVideoName(video.name)}
                                        </Typography>
                                    </Box>

                                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: '#666' }}>
                                        <Box>
                                            <strong>Duration:</strong> {formatDuration(video.duration)}
                                        </Box>
                                        <Box>
                                            <strong>Size:</strong> {formatFileSize(video.size)}
                                        </Box>
                                        <Box>
                                            <strong>Received:</strong> {new Date(video.timestamp).toLocaleString()}
                                        </Box>
                                        {video.recordingId && (
                                            <Box>
                                                <strong>Recording ID:</strong> {video.recordingId.substring(0, 12)}...
                                            </Box>
                                        )}
                                    </Box>
                                </CardContent>

                                {/* Action Buttons */}
                                <Box sx={{ display: 'flex', gap: '8px', padding: '12px', borderTop: '1px solid #eee' }}>
                                    <Button
                                        variant="contained"
                                        size="small"
                                        onClick={() => handlePlayVideo(video)}
                                        sx={{
                                            background:  '#4facfe',
                                            textTransform: 'none',
                                            fontWeight: 500,
                                            flex: 1,
                                        }}
                                    >
                                        <Icon icon="mdi:play" style={{ marginRight: '6px' }} />
                                        Preview
                                    </Button>
                                    <Button
                                        variant="contained"
                                        size="small"
                                        onClick={() => handleSelectVideo(video)}
                                        sx={{
                                            background: '#764ba2 ',
                                            textTransform: 'none',
                                            fontWeight: 500,
                                            flex: 1,
                                        }}
                                    >
                                        <Icon icon="mdi:brain" style={{ marginRight: '6px' }} />
                                        Analyze
                                    </Button>
                                    <Button
                                        variant="outlined"
                                        size="small"
                                        color="error"
                                        onClick={() => handleDeleteVideo(video.id)}
                                        sx={{ flex: '0 0 auto', minWidth: '50px' }}
                                    >
                                        <Icon icon="mdi:delete" />
                                    </Button>
                                </Box>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            )}
{/* Test Upload Section */}
            <Paper sx={{ padding: '20px',marginTop:'40px', marginBottom: '30px', backgroundColor: 'rgba(255, 193, 7, 0.1)', border: '2px solid #ffa726' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <Icon icon="mdi:cloud-upload-outline" width={28} height={28} style={{ color: '#f57c00' }} />
                        <Box>
                            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#f57c00' }}>
                                Manual Upload
                            </Typography>
                            <Typography variant="caption" sx={{ color: '#666' }}>
                                Upload a video from your PC to make a tutorial (MP4, WebM, MOV, etc.)
                            </Typography>
                        </Box>
                    </Box>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="video/*"
                        onChange={handleTestVideoUpload}
                        style={{ display: 'none' }}
                    />
                    <Button
                        variant="contained"
                        startIcon={<Icon icon="mdi:cloud-upload" />}
                        onClick={() => fileInputRef.current?.click()}
                        sx={{
                            background: 'linear-gradient(135deg, #f57c00 0%, #e65100 100%)',
                            textTransform: 'none',
                            fontWeight: '500',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        Upload Video
                    </Button>
                </Box>
            </Paper>
            {/* Video Analysis Modal */}
            <Dialog
                open={userModalOpen}
                onClose={() => setUserModalOpen(false)}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle sx={{ fontWeight: 'bold', fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Icon icon="mdi:chart-box-outline" width={24} height={24} style={{ color: '#667eea' }} />
                    Start Video Analysis
                </DialogTitle>
                <DialogContent sx={{ marginTop: '20px' }}>
                    {selectedVideoForAnalysis && (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <Box>
                                <Typography variant="body2" sx={{ marginBottom: '4px', fontWeight: '500' }}>
                                    <strong>Video:</strong> {formatDisplayVideoName(selectedVideoForAnalysis.name)}
                                </Typography>
                                <Typography variant="body2" sx={{ marginBottom: '8px', color: '#666' }}>
                                    <strong>Duration:</strong> {formatDuration(selectedVideoForAnalysis.duration)} | <strong>Size:</strong> {formatFileSize(selectedVideoForAnalysis.size)}
                                </Typography>
                            </Box>

                            {/* Topic Input */}
                            <TextField
                                fullWidth
                                label="Topic (Optional)"
                                placeholder="e.g., Surgical Procedure, Clinical Case, etc."
                                value={videoTopic}
                                onChange={(e) => setVideoTopic(e.target.value)}
                                variant="outlined"
                                size="small"
                                helperText="Leave blank to auto-detect from transcript"
                            />

                            {/* Audience Input */}
                            <TextField
                                fullWidth
                                label="Target Audience (Optional)"
                                placeholder="e.g., Medical Students, Surgical Residents, etc."
                                value={videoAudience}
                                onChange={(e) => setVideoAudience(e.target.value)}
                                variant="outlined"
                                size="small"
                                helperText="Who is this analysis being created for?"
                            />

                            <Typography variant="body2" sx={{ color: '#666', fontStyle: 'italic' }}>
                                This will transcribe the video and generate 6 editable educational subheadings for Phase 2 analysis.
                            </Typography>

                            {isTranscribing && (
                                <Box sx={{ backgroundColor: '#e3f2fd', padding: '12px', borderRadius: '4px', textAlign: 'center' }}>
                                    <Typography variant="body2" sx={{ color: '#1976d2' }}>
                                        Transcribing video...
                                    </Typography>
                                </Box>
                            )}

                            {isGeneratingQuickSummary && (
                                <Box sx={{ backgroundColor: '#e3f2fd', padding: '12px', borderRadius: '4px', textAlign: 'center' }}>
                                    <Typography variant="body2" sx={{ color: '#1976d2' }}>
                                        Generating Phase 1 analysis...
                                    </Typography>
                                </Box>
                            )}
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => {
                        setUserModalOpen(false);
                        setVideoTopic('');
                        setVideoAudience('');
                    }}>Cancel</Button>
                    <Button
                        variant="contained"
                        onClick={handleVideoAnalysis}
                        disabled={isProcessing || isTranscribing || isGeneratingQuickSummary}
                        sx={{
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        }}
                    >
                        {isTranscribing ? 'Transcribing...' : isGeneratingQuickSummary ? 'Generating...' : 'Start Analysis'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Video Preview Modal */}
            <Dialog
                open={previewModalOpen}
                onClose={() => setPreviewModalOpen(false)}
                maxWidth="md"
                fullWidth
            >
                <DialogTitle sx={{ fontWeight: 'bold', fontSize: '18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Icon icon="mdi:television" width={24} height={24} style={{ color: '#667eea' }} />
                        <span>Video Preview</span>
                    </Box>
                    <Button
                        variant="outlined"
                        size="small"
                        onClick={() => setPreviewModalOpen(false)}
                        sx={{ textTransform: 'none' }}
                    >
                        <Icon icon="mdi:close" style={{ marginRight: '4px' }} />
                        Close
                    </Button>
                </DialogTitle>
                <DialogContent sx={{ marginTop: '20px', padding: '20px' }}>
                    {selectedVideoForPreview && (
                        <Box>
                            <Typography variant="body2" sx={{ marginBottom: '16px', fontWeight: 'bold' }}>
                                {formatDisplayVideoName(selectedVideoForPreview.name)}
                            </Typography>
                            <Box sx={{
                                backgroundColor: '#000',
                                padding: '20px',
                                borderRadius: '8px',
                                marginBottom: '16px',
                                display: 'flex',
                                justifyContent: 'center',
                                alignItems: 'center',
                            }}>
                                <video
                                    key={selectedVideoForPreview.id}
                                    width="100%"
                                    height="auto"
                                    controls
                                    style={{ borderRadius: '8px', maxHeight: '500px' }}
                                >
                                    {selectedVideoForPreview.blob && (
                                        <source
                                            src={URL.createObjectURL(selectedVideoForPreview.blob)}
                                            type={selectedVideoForPreview.blobType || 'video/webm'}
                                        />
                                    )}
                                    Your browser does not support the video tag.
                                </video>
                            </Box>
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: '#666' }}>
                                <Box>
                                    <strong>Duration:</strong> {formatDuration(selectedVideoForPreview.duration)}
                                </Box>
                                <Box>
                                    <strong>Size:</strong> {formatFileSize(selectedVideoForPreview.size)}
                                </Box>
                                <Box>
                                    <strong>Received:</strong> {new Date(selectedVideoForPreview.timestamp).toLocaleString()}
                                </Box>
                            </Box>
                        </Box>
                    )}
                </DialogContent>
            </Dialog>

            {/* Phase 1: Quick Summary - 6 Editable Subheadings Modal */}
            <Dialog
                open={analysisModalOpen}
                onClose={handleCloseAnalysisModal}
                maxWidth="md"
                fullWidth
            >
                <DialogTitle sx={{ fontWeight: 'bold', fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Icon icon="mdi:lightbulb-on" width={24} height={24} style={{ color: '#667eea' }} />
                    Phase 1: Educational Subheadings
                </DialogTitle>
                <DialogContent sx={{ marginTop: '20px' }}>
                    {quickSummary && (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            {/* Topic Section */}
                            <Box sx={{ backgroundColor: '#f5f5f5', padding: '16px', borderRadius: '8px' }}>
                                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', marginBottom: '8px', color: '#667eea' }}>
                                    Topic (AI-Identified)
                                </Typography>
                                <Typography variant="body2" sx={{ fontSize: '16px', fontWeight: '500' }}>
                                    {quickSummary.topic}
                                </Typography>
                            </Box>

                            {/* Editable Subheadings */}
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                {editedSubheadings && editedSubheadings.map((subheading, index) => (
                                    <Card key={index} sx={{ padding: '16px', backgroundColor: '#fafafa' }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', marginBottom: '12px' }}>
                                            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#333' }}>
                                                <Icon icon="mdi:numeric" style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                                                Subheading {index + 1}
                                            </Typography>
                                        </Box>
                                        <TextField
                                            fullWidth
                                            size="small"
                                            label="Title"
                                            value={subheading.title || ''}
                                            onChange={(e) => handleUpdateSubheading(index, 'title', e.target.value)}
                                            sx={{ marginBottom: '12px' }}
                                        />
                                        <TextField
                                            fullWidth
                                            size="small"
                                            label="Description"
                                            placeholder="What should this section generate in Phase 2?"
                                            value={subheading.description || ''}
                                            onChange={(e) => handleUpdateSubheading(index, 'description', e.target.value)}
                                            multiline
                                            rows={2}
                                        />
                                    </Card>
                                ))}
                            </Box>

                            {/* Status */}
                            {isGeneratingQuickSummary && (
                                <Box sx={{ backgroundColor: '#e3f2fd', padding: '12px', borderRadius: '4px', textAlign: 'center' }}>
                                    <Typography variant="body2" sx={{ color: '#1976d2' }}>
                                        Generating Phase 1 analysis...
                                    </Typography>
                                </Box>
                            )}
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseAnalysisModal}>Close</Button>
                    <Button
                        variant="contained"
                        onClick={handleGenerateDetailedAnalysis}
                        sx={{
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        }}
                        disabled={isLoadingDetailedAnalysis}
                        startIcon={isLoadingDetailedAnalysis ? null : <Icon icon="mdi:chart-box-outline" />}
                    >
                        {isLoadingDetailedAnalysis ? 'Generating Phase 2...' : 'Proceed to Deep Analysis'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Phase 2: Detailed Analysis Results Modal */}
            <Dialog
                open={phase2ModalOpen}
                onClose={() => setPhase2ModalOpen(false)}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: '12px',
                        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
                    }
                }}
            >
                <DialogContent sx={{ 
                    padding: '60px 40px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    gap: '24px'
                }}>
                    <Box sx={{ 
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        width: '64px',
                        height: '64px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    }}>
                        <Icon 
                            icon="mdi:chart-multiple" 
                            width={40} 
                            height={40} 
                            style={{ color: '#667eea' }} 
                        />
                    </Box>
                    
                    <Box>
                        <Typography sx={{ 
                            fontSize: '24px',
                            fontWeight: '700',
                            color: '#1e293b',
                            marginBottom: '8px'
                        }}>
                            Detailed Analysis Complete
                        </Typography>
                        <Typography sx={{ 
                            fontSize: '14px',
                            color: '#64748b',
                            lineHeight: '1.6'
                        }}>
                            Your comprehensive teaching case analysis is ready. Review your results and proceed to create your case.
                        </Typography>
                    </Box>
                </DialogContent>
                <DialogActions sx={{
                    padding: '24px 40px',
                    display: 'flex',
                    justifyContent: 'center',
                    gap: '12px',
                    borderTop: '1px solid #e2e8f0'
                }}>
                    <Button 
                        onClick={() => setPhase2ModalOpen(false)}
                        variant="outlined"
                        sx={{ 
                            textTransform: 'none',
                            fontSize: '14px',
                            fontWeight: '600',
                            px: '24px'
                        }}
                    >
                        Close
                    </Button>
                    <Button
                        variant="contained"
                        onClick={() => {
                            setPhase2ModalOpen(false);
                            router.push('/app/home?from=analysis&contentLevel=3');
                        }}
                        sx={{
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                            textTransform: 'none',
                            fontSize: '14px',
                            fontWeight: '600',
                            px: '32px',
                            color: 'white'
                        }}
                        startIcon={<Icon icon="mdi:arrow-right" />}
                    >
                        Proceed to Case Details
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Phase 1 Progress Modal */}
            <Dialog
                open={progressModalOpen}
                onClose={() => {}} // Prevent closing by clicking outside
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: '12px',
                        backgroundColor: '#fff',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
                    }
                }}
            >
                <DialogContent sx={{ padding: '40px 32px', textAlign: 'center' }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '24px', alignItems: 'center' }}>
                        {/* Animated Spinner */}
                        <Box sx={{
                            width: '60px',
                            height: '60px',
                            borderRadius: '50%',
                            border: '4px solid #e0e0e0',
                            borderTop: '4px solid #667eea',
                            animation: 'spin 1s linear infinite',
                            '@keyframes spin': {
                                '0%': { transform: 'rotate(0deg)' },
                                '100%': { transform: 'rotate(360deg)' }
                            }
                        }} />

                        {/* Status Text */}
                        <Box>
                            <Typography variant="h6" sx={{ fontWeight: '600', marginBottom: '8px', color: '#333' }}>
                                Processing Video...
                            </Typography>
                            <Typography variant="body2" sx={{ color: '#666', marginBottom: '16px' }}>
                                {currentPhase1Step}
                            </Typography>
                        </Box>

                        {/* Progress Bar */}
                        <Box sx={{ width: '100%' }}>
                            <Box sx={{
                                width: '100%',
                                height: '8px',
                                backgroundColor: '#e0e0e0',
                                borderRadius: '4px',
                                overflow: 'hidden',
                                marginBottom: '8px'
                            }}>
                                <Box sx={{
                                    height: '100%',
                                    width: `${phase1Progress}%`,
                                    background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
                                    transition: 'width 0.3s ease',
                                }} />
                            </Box>
                            <Typography variant="caption" sx={{ color: '#999', display: 'block', textAlign: 'right' }}>
                                {phase1Progress}%
                            </Typography>
                        </Box>

                        {/* Step Indicators */}
                        <Box sx={{ width: '100%', textAlign: 'left', fontSize: '13px', color: '#666', marginTop: '8px' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                <Icon 
                                    icon={phase1Progress >= 10 ? "mdi:check-circle" : "mdi:circle-outline"} 
                                    width={18} 
                                    height={18}
                                    style={{ color: phase1Progress >= 10 ? '#4caf50' : '#ccc' }}
                                />
                                <span>Transcribing audio</span>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Icon 
                                    icon={phase1Progress >= 50 ? "mdi:check-circle" : "mdi:circle-outline"} 
                                    width={18} 
                                    height={18}
                                    style={{ color: phase1Progress >= 50 ? '#4caf50' : '#ccc' }}
                                />
                                <span>Generating educational subheadings</span>
                            </Box>
                        </Box>
                    </Box>
                </DialogContent>
            </Dialog>

            {/* Phase 2 Progress Modal */}
            <Dialog
                open={phase2ProgressModalOpen}
                onClose={() => {}} // Prevent closing by clicking outside
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: '12px',
                        backgroundColor: '#fff',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
                    }
                }}
            >
                <DialogContent sx={{ padding: '40px 32px', textAlign: 'center' }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '24px', alignItems: 'center' }}>
                        {/* Animated Spinner */}
                        <Box sx={{
                            width: '60px',
                            height: '60px',
                            borderRadius: '50%',
                            border: '4px solid #e0e0e0',
                            borderTop: '4px solid #667eea',
                            animation: 'spin 1s linear infinite',
                            '@keyframes spin': {
                                '0%': { transform: 'rotate(0deg)' },
                                '100%': { transform: 'rotate(360deg)' }
                            }
                        }} />

                        {/* Status Text */}
                        <Box>
                            <Typography variant="h6" sx={{ fontWeight: '600', marginBottom: '8px', color: '#333' }}>
                                Processing Phase 2...
                            </Typography>
                            <Typography variant="body2" sx={{ color: '#666', marginBottom: '16px' }}>
                                {currentPhase2Step}
                            </Typography>
                        </Box>

                        {/* Progress Bar */}
                        <Box sx={{ width: '100%' }}>
                            <Box sx={{
                                width: '100%',
                                height: '8px',
                                backgroundColor: '#e0e0e0',
                                borderRadius: '4px',
                                overflow: 'hidden',
                                marginBottom: '8px'
                            }}>
                                <Box sx={{
                                    height: '100%',
                                    width: `${phase2Progress}%`,
                                    background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
                                    transition: 'width 0.3s ease',
                                }} />
                            </Box>
                            <Typography variant="caption" sx={{ color: '#999', display: 'block', textAlign: 'right' }}>
                                {phase2Progress}%
                            </Typography>
                        </Box>

                        {/* Step Indicators */}
                        <Box sx={{ width: '100%', textAlign: 'left', fontSize: '13px', color: '#666', marginTop: '8px' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                <Icon 
                                    icon={phase2Progress >= 20 ? "mdi:check-circle" : "mdi:circle-outline"} 
                                    width={18} 
                                    height={18}
                                    style={{ color: phase2Progress >= 20 ? '#4caf50' : '#ccc' }}
                                />
                                <span>Generating detailed analysis</span>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Icon 
                                    icon={phase2Progress >= 50 ? "mdi:check-circle" : "mdi:circle-outline"} 
                                    width={18} 
                                    height={18}
                                    style={{ color: phase2Progress >= 50 ? '#4caf50' : '#ccc' }}
                                />
                                <span>Processing results</span>
                            </Box>
                        </Box>
                    </Box>
                </DialogContent>
            </Dialog>

            {/* Bulk Analysis Modal */}
            <Dialog
                open={bulkAnalysisModalOpen}
                onClose={() => setBulkAnalysisModalOpen(false)}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle sx={{ fontWeight: 'bold', fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Icon icon="mdi:play-multiple" width={24} height={24} style={{ color: '#667eea' }} />
                    Bulk Video Analysis
                </DialogTitle>
                <DialogContent sx={{ marginTop: '20px' }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {/* Selected Videos List */}
                        <Box>
                            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', marginBottom: '8px', color: '#333' }}>
                                Selected Videos ({selectedVideosForAnalysis.length}):
                            </Typography>
                            <Box sx={{ 
                                backgroundColor: '#f5f5f5', 
                                padding: '12px', 
                                borderRadius: '4px',
                                maxHeight: '150px',
                                overflowY: 'auto'
                            }}>
                                {receivedVideos
                                    .filter(v => selectedVideosForAnalysis.includes(v.id))
                                    .map((video, index) => (
                                        <Box key={video.id} sx={{ 
                                            display: 'flex', 
                                            alignItems: 'center', 
                                            gap: '8px',
                                            padding: '6px 0',
                                            borderBottom: index < selectedVideosForAnalysis.length - 1 ? '1px solid #e0e0e0' : 'none'
                                        }}>
                                            <Icon icon="mdi:video" width={18} height={18} style={{ color: '#FF6B6B', flexShrink: 0 }} />
                                            <Typography variant="body2" sx={{ color: '#666', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }} noWrap>
                                                {formatDisplayVideoName(video.name)}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: '#999', flexShrink: 0 }}>
                                                {formatDuration(video.duration)}
                                            </Typography>
                                        </Box>
                                    ))}
                            </Box>
                        </Box>

                        <Typography variant="body2" sx={{ color: '#666' }}>
                            The transcripts from all videos will be combined and analyzed together as a single educational case.
                        </Typography>

                        {/* Topic Input */}
                        <TextField
                            fullWidth
                            label="Topic (Optional)"
                            placeholder="e.g., Surgical Procedure, Clinical Case, etc."
                            value={videoTopic}
                            onChange={(e) => setVideoTopic(e.target.value)}
                            variant="outlined"
                            size="small"
                            helperText="Leave blank to auto-detect from transcripts"
                        />

                        {/* Audience Input */}
                        <TextField
                            fullWidth
                            label="Target Audience (Optional)"
                            placeholder="e.g., Medical Students, Surgical Residents, etc."
                            value={videoAudience}
                            onChange={(e) => setVideoAudience(e.target.value)}
                            variant="outlined"
                            size="small"
                            helperText="Who is this analysis being created for?"
                        />

                        <Typography variant="body2" sx={{ color: '#666', fontStyle: 'italic' }}>
                            This will transcribe all videos, combine their transcripts, and generate 6 editable educational subheadings for Phase 2 analysis.
                        </Typography>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setBulkAnalysisModalOpen(false)}>Cancel</Button>
                    <Button
                        variant="contained"
                        onClick={handleBulkVideoAnalysis}
                        disabled={isProcessing || isTranscribing || isGeneratingQuickSummary}
                        sx={{
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        }}
                    >
                        {isTranscribing ? 'Transcribing...' : isGeneratingQuickSummary ? 'Generating...' : 'Analyze All Videos'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
