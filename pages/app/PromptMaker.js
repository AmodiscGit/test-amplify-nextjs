import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useDispatch } from 'react-redux';
import { useAuth } from 'src/s48/Hooks/useAuth';
import { useObject } from 'src/s48/Hooks/useObject';
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions';
import { Icon } from '@iconify/react';
import Swal from 'sweetalert2';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, Typography } from '@mui/material';
import { generateQuickSummary, generateDetailedAnalysis, pollAnalysisJob } from 'src/services/caseStructureService';
import { pollJobStatusWithBackoff } from 'src/utils/pollJobStatus';
import { transcribeAudio, extractAudioFromVideo } from 'src/services/assemblyAIService';
import { extractTextFromPDF, isSupportedFile, getFileSource } from 'src/services/pdfExtractorService';
import { extractTextFromDocx, isSupportedFileWithDocx, getFileSourceWithDocx } from 'src/services/docxExtractorService';
import { generateUUID } from 'src/lib/uuidUtil';
import { setAnalysisData, clearAnalysisData } from 'src/s48/Store/slices/analysisResults';
import VideoUploadConsentModal from 'src/dashboardComponents/VideoUploadConsentModal';
import ContentLevelSelector from 'src/dashboardComponents/ContentLevelSelector';
import { CONTENT_LEVELS } from 'src/config/contentLevelConfig';
import SamGuide from 'src/components/SamGuide';

export default function PromptMaker() {
    console.log('🧪 TEST: PromptMaker component loaded - git deployment test');
    const router = useRouter();
    const dispatch = useDispatch();
    const { user, loading: authLoading, logout } = useAuth();
    const userObj = useObject(user?.id || '__default__');
    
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
      
      // Only make redirect decision if roles have actually loaded (roles.length > 0)
      // If roles array is empty, they're still loading, so wait
      if (roles.length > 0) {
        if (!hasSuperAbility) {
          console.log('🔄 Standard user detected - redirecting to home-vfp');
          redirectDoneRef.current = true;
          router.replace('/app/home-vfp');
        } else {
          console.log('✅ Super user confirmed - allowing access to PromptMaker');
          redirectDoneRef.current = true;
        }
      }
    }, [authLoading, userObj, router?.isReady]);
    
    // Clear old analysis data on mount to prevent video contamination on fresh workflow
    useEffect(() => {
      console.log('[PROMPTMAKER] Clearing stale analysis data from previous workflow');
      console.log('[PROMPTMAKER] Dispatching clearAnalysisData action...');
      dispatch(clearAnalysisData());
      console.log('[PROMPTMAKER] ✅ Redux dispatch complete - all old data should be cleared');
    }, []); // Run once on mount
    
    const [userModalOpen, setUserModalOpen] = useState(false);
    const [teachTopic, setTeachTopic] = useState('');
    const [teachPerson, setTeachPerson] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [teachingStructure, setTeachingStructure] = useState(null);

    // Audio upload states
    const [audioFile, setAudioFile] = useState(null);
    const [audioLoading, setAudioLoading] = useState(false);
    const [audioDragOver, setAudioDragOver] = useState(false);
    const [transcript, setTranscript] = useState(null);
    const [transcriptData, setTranscriptData] = useState(null); // Full data with diarization
    const [error, setError] = useState(null);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const [fileSource, setFileSource] = useState(null); // 'audio' | 'video' | 'pdf'
    const [consentModalOpen, setConsentModalOpen] = useState(false);
    const [contentLevelModalOpen, setContentLevelModalOpen] = useState(false);
    const [selectedContentLevel, setSelectedContentLevel] = useState(1);

    // Phase 1: Quick Summary - Editable Subheadings
    const [quickSummary, setQuickSummary] = useState(null);
    const [aiFirstPrompt, setAiFirstPrompt] = useState(null); // Store initial AI-generated prompt
    const [editedSubheadings, setEditedSubheadings] = useState([]);
    const [isLoadingQuickSummary, setIsLoadingQuickSummary] = useState(false);

    // Phase 2: Detailed Analysis
    const [detailedAnalysis, setDetailedAnalysis] = useState(null);
    const [isLoadingDetailedAnalysis, setIsLoadingDetailedAnalysis] = useState(false);

    // Token tracking for cost/usage analytics
    const [assemblyCost, setAssemblyCost] = useState(0);
    const [geminiFirstPassTokens, setGeminiFirstPassTokens] = useState(0);
    const [geminiDeepAnalysisTokens, setGeminiDeepAnalysisTokens] = useState(0);
    const [perplexityTokens, setPerplexityTokens] = useState(0);
    const [perplexityCost, setPerplexityCost] = useState(0);
    
    // Use ref to track tokens reliably (state updates are async and can be lost)
    const tokenRef = useRef({
        assemblyCost: 0,
        geminiFirstPassTokens: 0,
        geminiDeepAnalysisTokens: 0,
        perplexityTokens: 0,
        perplexityCost: 0,
    });

    // Helper: Check if file is video
    const isVideoFile = (file) => {
        return file?.type?.includes('video');
    };

    // Audio upload handlers

    // Audio upload handlers
    // NOTE: PromptMaker only transcribes audio - it does NOT add files to video list
    // Video list management happens in home.js and editor.js
    // MP3/audio files are transcribed directly without being added to video library
    const handleAudioDragOver = (e) => {
        e.preventDefault();
        setAudioDragOver(true);
    };

    const handleAudioDragLeave = (e) => {
        e.preventDefault();
        setAudioDragOver(false);
    };

    const handleAudioDrop = (e) => {
        e.preventDefault();
        setAudioDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (!file) return;

        if (!isSupportedFileWithDocx(file)) {
            setError('Please select a valid file: Audio (MP3, WAV, M4A), Video (MP4, WebM, MOV), PDF, or Word (.docx)');
            return;
        }

        const source = getFileSourceWithDocx(file);
        setFileSource(source);
        setAudioFile(file);

        // PDFs and DOCX don't require consent/content level - proceed directly
        if (source === 'pdf' || source === 'docx') {
            setError(null);
            // Can proceed directly to extraction
        } else {
            // Show consent modal for audio/video files
            setConsentModalOpen(true);
        }
    };

    const handleAudioFileSelect = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!isSupportedFileWithDocx(file)) {
            setError('Please select a valid file: Audio (MP3, WAV, M4A), Video (MP4, WebM, MOV), PDF, or Word (.docx)');
            return;
        }

        const source = getFileSourceWithDocx(file);
        setFileSource(source);
        setAudioFile(file);

        // PDFs and DOCX don't require consent/content level - proceed directly
        if (source === 'pdf' || source === 'docx') {
            setError(null);
            // Can proceed directly to extraction
        } else {
            // Show consent modal for audio/video files
            setConsentModalOpen(true);
        }
    };

    const handleConsentModalConfirm = () => {
        // User has confirmed all consent items - show content level selector
        setConsentModalOpen(false);
        setContentLevelModalOpen(true);
    };

    const handleConsentModalCancel = () => {
        // User declined consent - reset audio file and close modal
        setConsentModalOpen(false);
        setAudioFile(null);
        setFileSource(null);
    };

    const handleContentLevelConfirm = () => {
        // User has selected content level - close modal and ready for transcription
        setContentLevelModalOpen(false);
        // File and content level are set in state, transcription can proceed
    };

    const handleContentLevelCancel = () => {
        // User cancelled content level selection - reset audio file
        setContentLevelModalOpen(false);
        setAudioFile(null);
        setSelectedContentLevel(1);
    };

    const handleTranscribeSubmit = async () => {
        if (!audioFile || !teachPerson.trim()) return;

        setIsTranscribing(true);
        setError(null);

        try {
            let textContent;
            let successTitle = '';
            let successMessage = '';

            if (fileSource === 'pdf') {
                // Extract text from PDF
                console.log(`📄 Starting PDF text extraction for: ${audioFile.name}`);
                const pdfResponse = await extractTextFromPDF(audioFile);
                textContent = pdfResponse.text;
                successTitle = 'PDF Text Extracted!';
                successMessage = `Extracted text from ${pdfResponse.pageCount} page(s). You can now proceed to create your training case.`;
                console.log(`✅ PDF extraction complete. Pages: ${pdfResponse.pageCount}, Word count: ${textContent.split(/\s+/).length}`);
            } else if (fileSource === 'docx') {
                // Extract text from Word document
                console.log(`📝 Starting Word document text extraction for: ${audioFile.name}`);
                const docxResponse = await extractTextFromDocx(audioFile);
                textContent = docxResponse.text;
                successTitle = 'Word Document Extracted!';
                successMessage = 'Text extracted from your Word document successfully. You can now proceed to create your training case.';
                console.log(`✅ Word document extraction complete. Word count: ${textContent.split(/\s+/).length}`);
            } else {
                // Transcribe audio/video
                const tempTranscriptId = generateUUID();
                console.log(`🎙️ Starting transcription for: ${audioFile.name}`);
                const transcriptResponse = await transcribeAudio(audioFile, tempTranscriptId);
                textContent = transcriptResponse.text;
                successTitle = 'Transcript Ready!';
                successMessage = 'Your audio has been transcribed successfully. You can now proceed to create your training case.';
                
                // Store full transcript data (includes diarization) - only for audio/video
                setTranscriptData(transcriptResponse);
                
                // 🎯 CAPTURE ASSEMBLY AI TOKENS & COST
                if (transcriptResponse.tokenUsage?.tokens?.assemblyAi) {
                  const aaiData = transcriptResponse.tokenUsage.tokens.assemblyAi;
                  const durationMinutes = aaiData.durationMinutes || 0;
                  const durationSeconds = (aaiData.durationSeconds || aaiData.duration) || (durationMinutes * 60);
                  const wordCount = aaiData.wordCount || 0;
                  const charCount = aaiData.charCount || 0;
                  const ratePerMinute = parseFloat(process.env.NEXT_PUBLIC_ASSEMBLYAI_RATE_PER_MINUTE || '0.025');
                  const cost = (durationMinutes * ratePerMinute);
                  
                  setAssemblyCost(cost);
                  tokenRef.current.assemblyCost = cost; // Store in ref for reliable access
                  console.log('💾 [TOKEN-TRACKING] Assembly AI cost captured:', { durationMinutes, durationSeconds, wordCount, charCount, cost, ratePerMinute });
                  
                  // 🎯 SAVE ASSEMBLY AI TOKENS IMMEDIATELY WITH DETAILED METRICS
                  await saveAssemblyAITokens(cost, teachTopic || 'no TOPIC', teachPerson || 'no AUDIENCE', wordCount, charCount, durationSeconds, ratePerMinute);
                }
                
                // Log metadata
                const words = transcriptResponse.text.split(/\s+/);
                const first100Words = words.slice(0, 100).join(' ');
                console.log(`✅ Transcription complete. First 100 words:\n${first100Words}${words.length > 100 ? '...' : ''}`);
                console.log(`📊 Total transcript length: ${words.length} words`);
                console.log(`🎤 Speaker utterances: ${transcriptResponse.utterances?.length || 0}`);
            }

            // Check if content is sufficient
            if (!textContent || textContent.trim().length < 10) {
                setIsTranscribing(false);
                let qualityIssue = 'The file you provided is not sufficient quality to analyse.';
                if (fileSource === 'pdf') {
                    qualityIssue = 'The PDF appears to be empty or contains no extractable text.';
                } else if (fileSource === 'docx') {
                    qualityIssue = 'The Word document appears to be empty or contains no extractable text.';
                }
                
                Swal.fire({
                    icon: 'warning',
                    title: 'Content Quality Issue',
                    text: qualityIssue + ' Please provide a different file?',
                    confirmButtonText: 'OK',
                    confirmButtonColor: '#3085d6',
                });
                return;
            }

            // Set the transcript/extracted text
            setTranscript(textContent);
            setIsTranscribing(false);

            // Show success message
            Swal.fire({
                icon: 'success',
                title: successTitle,
                text: successMessage,
                confirmButtonText: 'OK',
                confirmButtonColor: '#06b6d4',
            });
        } catch (err) {
            setIsTranscribing(false);
            let errorMessage = `Failed to transcribe audio: ${err.message}`;
            if (fileSource === 'pdf') {
                errorMessage = `Failed to extract text from PDF: ${err.message}`;
            } else if (fileSource === 'docx') {
                errorMessage = `Failed to extract text from Word document: ${err.message}`;
            }
            
            setError(errorMessage);
            console.error('❌ Processing error:', err);
            Swal.fire({
                icon: 'error',
                title: 'Processing Failed',
                text: err.message,
                confirmButtonText: 'OK',
                confirmButtonColor: '#06b6d4',
            });
        }
    };

    const handleReupload = () => {
        setAudioFile(null);
        setTranscript(null);
        setTranscriptData(null);
        setError(null);
        setFileSource(null);
    };

    // Format transcript with speaker labels/diarization
    const formatTranscriptWithSpeakers = (transcriptData) => {
        if (!transcriptData) return '';
        
        // If utterances exist (speaker diarization), format with speaker labels
        if (transcriptData.utterances && Array.isArray(transcriptData.utterances) && transcriptData.utterances.length > 0) {
            return transcriptData.utterances
                .map((utterance, idx) => {
                    const speakerId = utterance.speaker || `Speaker ${idx + 1}`;
                    const confidence = utterance.confidence ? ` (${Math.round(utterance.confidence * 100)}%)` : '';
                    return `[${speakerId}]${confidence}: ${utterance.text}`;
                })
                .join('\n');
        }
        
        // Fallback: return plain text
        return transcriptData.text || '';
    };

    // 🎯 SAVE ASSEMBLY AI TOKENS IMMEDIATELY AFTER TRANSCRIPTION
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

    // 🎯 SAVE PHASE 1 (GEMINI QUICK SUMMARY) TOKENS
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

    // 🎯 SAVE PHASE 2 (GEMINI DEEP ANALYSIS) TOKENS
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

    // 🎯 PREPARE COMPLETED WORKFLOW TOKEN TRACKING OBJECT FOR BACKEND STORAGE
    // This function creates an aggregated object for full workflow completion
    const prepareTokenTrackingObject = async (topic, audience, phase1TokensParam = 0, phase2TokensParam = 0) => {
        try {
            const userId = user?.id;
            if (!userId) {
                console.error('[Token-Tracking] Cannot prepare - no authenticated user');
                return null;
            }

            // Create token tracking object with all captured token data
            const now = new Date();
            const timestamp = now.toISOString();
            const month = String(now.getMonth() + 1).padStart(2, '0'); // 01-12
            const year = String(now.getFullYear()); // 2026, etc

            const tokenTrackingObj = await objectFunctions.createEmptyObjectV2({
                parentId: userId,
                nameSpace: 'AMO.USER.VFP.TOKEN.TRACKING||COMPLETEDWF',
                name: `TOKEN-USAGE||${timestamp}`,
                siloA: `userId||${userId}`,
                siloB: `MONTH||${month}`,
                siloC: `YEAR||${year}`,
                siloD: `TOPIC||${topic || 'no TOPIC'}`,
                siloE: `AUDIENCE||${audience || 'no AUDIENCE'}`,
                siloF: null,
                siloG: null,
            });

            if (!tokenTrackingObj?.obId) {
                console.error('[Token-Tracking] Failed to create object');
                return null;
            }

            // Populate with token tracking data
            // Use passed-in tokens if available, otherwise use state
            const phase1TokensToUse = phase1TokensParam > 0 ? phase1TokensParam : geminiFirstPassTokens;
            const phase2TokensToUse = phase2TokensParam > 0 ? phase2TokensParam : geminiDeepAnalysisTokens;
            
            // Get individual phase costs from refs (stored during phase completion)
            const inputRate = parseFloat(process.env.NEXT_PUBLIC_GEMINI_INPUT_RATE) || 0.075;
            const outputRate = parseFloat(process.env.NEXT_PUBLIC_GEMINI_OUTPUT_RATE) || 0.30;
            
            tokenTrackingObj.assemblyCost = parseFloat(tokenRef.current.assemblyCost || assemblyCost || 0);
            tokenTrackingObj.geminiFirstPassTokens = phase1TokensToUse || 0;
            tokenTrackingObj.geminiDeepAnalysisTokens = phase2TokensToUse || 0;
            tokenTrackingObj.totalGeminiTokens = phase1TokensToUse + phase2TokensToUse;
            
            // Calculate total costs across all phases
            // Individual phase objects store detailed input/output costs
            // This aggregates them for the completed workflow
            const phase1TotalCost = parseFloat(tokenRef.current.geminiPhase1TotalCost || 0);
            const phase2TotalCost = parseFloat(tokenRef.current.geminiPhase2TotalCost || 0);
            const assemblyCostNum = parseFloat(tokenTrackingObj.assemblyCost || 0);
            tokenTrackingObj.totalCost = assemblyCostNum + phase1TotalCost + phase2TotalCost;
            
            tokenTrackingObj.createdAt = new Date().toISOString();

            console.log('💾 [TOKEN-TRACKING] Object prepared and ready for saving:', {
                obId: tokenTrackingObj.obId,
                assemblyCost,
                geminiFirstPassTokens,
                geminiDeepAnalysisTokens,
                perplexityTokens,
                perplexityCost,
            });

            return tokenTrackingObj;
        } catch (err) {
            console.error('[Token-Tracking] Error preparing object:', err);
            return null;
        }
    };

    // Save training prompts to backend (client-side with authenticated user)
    // Uses 'user' from useAuth hook for security - never trust client-sent userId
    const saveTrainingPrompts = async (aiFirstPrompt, userPrompt, topic, audience, phase1TokensParam = 0, phase2TokensParam = 0) => {
        try {
            const userId = user?.id; // Get from authenticated context, not from parameters
            console.log('[Client] Saving training prompts for topic:', topic, 'userId:', userId);
            
            if (!userId) {
                console.error('[Client] Cannot save - no authenticated user');
                return null;
            }
            
            const trainingObj = await objectFunctions.createEmptyObjectV2({
                parentId: userId,
                nameSpace: 'AMO.USER.VFP.PROMPT.TRAINING',
                name: `FIRSTPROMPT||${new Date().toISOString()}`,
                siloA: `userId||${userId}`,
                siloB: `TOPIC||${topic || 'no TOPIC'}`,
                siloC: `AUDIENCE||${audience || 'no AUDIENCE'}`,
                siloD: null,
                siloE: null,
                siloF: null,
                siloG: null,
            });
            
            if (!trainingObj?.obId) {
                console.error('[Client] Failed to create training object - no obId returned');
                return null;
            }
            
            console.log('✅ Training object created:', trainingObj.obId);
            
            // Set case data properties
            trainingObj.aiGenPrompt = JSON.stringify(aiFirstPrompt || '');
            trainingObj.userGenPrompt = JSON.stringify(userPrompt || '');
            trainingObj.topic = String(topic || '');
            trainingObj.audience = String(audience || '');
            trainingObj.user = String(userId || '');
            trainingObj.createdAt = new Date().toISOString();
            
            console.log('💾 [CLIENT] Saving training prompts...');
            dispatch(objectFunctions.saveObject({ object: trainingObj }));
            
            console.log('✅ [CLIENT] Training prompts saved successfully:', {
                obId: trainingObj.obId,
                objName: trainingObj.objName,
            });
            
            // 🎯 SAVE TOKEN TRACKING DATA
            const tokenTrackingObj = await prepareTokenTrackingObject(topic, audience, phase1TokensParam, phase2TokensParam);
            if (tokenTrackingObj) {
              dispatch(objectFunctions.saveObject({ object: tokenTrackingObj }));
              console.log('✅ Token tracking data saved:', tokenTrackingObj.obId);
            }
            
            return trainingObj.obId;
        } catch (err) {
            console.error('[Client] Error saving training prompts:', err);
            return null;
        }
    };

    // Phase 1: Generate quick summary with 6 editable subheadings
    const handleGenerateQuickSummary = async () => {
        setIsLoadingQuickSummary(true);
        setError(null);

        try {
            console.log('🚀 Starting Phase 1: Quick Summary Generation');
            // Use teachTopic if set, otherwise use empty string (generic summary)
            // Pass teachPerson as audience for better context
            const response = await generateQuickSummary(transcript, teachTopic || '', teachPerson || '', user?.id || null);
            
            // Response now has { data, tokenUsage }
            const summary = response.data || response;
            const tokenUsagePhase1 = response.tokenUsage;
            
            setQuickSummary(summary);
            setAiFirstPrompt(summary); // Store Phase 1 response for Phase 2 training data
            setEditedSubheadings([...summary.subheadings]); // Make editable copy
            
            // 🎯 CAPTURE GEMINI PHASE 1 TOKENS
            if (tokenUsagePhase1?.tokens?.geminiQuickSummary) {
              const geminiPhase1 = tokenUsagePhase1.tokens.geminiQuickSummary;
              const phase1Tokens = geminiPhase1.totalTokens || 0;
              const inputTokens = geminiPhase1.inputTokens || 0;
              const outputTokens = geminiPhase1.outputTokens || 0;
              const cacheCreationTokens = geminiPhase1.cacheCreationInputTokens || 0;
              const cacheReadTokens = geminiPhase1.cacheReadInputTokens || 0;
              const cacheUsed = geminiPhase1.cacheUsed || false;
              
              // Calculate Phase 1 costs
              const inputRate = parseFloat(process.env.NEXT_PUBLIC_GEMINI_INPUT_RATE) || 0.075;
              const outputRate = parseFloat(process.env.NEXT_PUBLIC_GEMINI_OUTPUT_RATE) || 0.30;
              const phase1InputCost = (inputTokens / 1000000) * inputRate;
              const phase1OutputCost = (outputTokens / 1000000) * outputRate;
              const phase1TotalCost = phase1InputCost + phase1OutputCost;
              
              setGeminiFirstPassTokens(phase1Tokens);
              tokenRef.current.geminiFirstPassTokens = phase1Tokens; // Store in ref for reliable access
              tokenRef.current.geminiPhase1TotalCost = phase1TotalCost; // Store cost for aggregation in COMPLETEDWF
              console.log('💾 [TOKEN-TRACKING] Gemini Phase 1 tokens captured:', { phase1Tokens, inputTokens, outputTokens, phase1InputCost, phase1OutputCost, phase1TotalCost, cacheUsed });
              
              // 🎯 SAVE PHASE 1 TOKENS IMMEDIATELY WITH DETAILED METRICS
              await savePhase1Tokens(phase1Tokens, summary.topic || teachTopic || 'no TOPIC', teachPerson || 'no AUDIENCE', inputTokens, outputTokens, cacheCreationTokens, cacheReadTokens, cacheUsed);
            } else {
              console.warn('⚠️ [TOKEN-TRACKING] Phase 1 tokens NOT FOUND in response');
            }
            
            // Auto-populate the topic field with the AI-generated topic
            if (summary.topic && !teachTopic) {
                console.log('📝 Auto-populated topic from Phase 1:', summary.topic);
                setTeachTopic(summary.topic);
            }
            
            console.log('✅ Quick summary generated with', summary.subheadings.length, 'subheadings');
            console.log('[DEBUG] aiFirstPrompt state set to:', summary);
        } catch (err) {
            console.error('❌ Phase 1 error:', err);
            
            // Check if it's a rate limit error
            const isRateLimitError = err.message && err.message.includes('Too Many Requests');
            
            if (isRateLimitError) {
                const friendlyMessage = 'You have reached your AI quota. Please contact info@amodisc.com if you wish to upgrade your subscription.';
                setError(friendlyMessage);
                Swal.fire({
                    icon: 'error',
                    title: 'AI Quota Reached',
                    text: friendlyMessage,
                    confirmButtonText: 'OK',
                    confirmButtonColor: '#06b6d4',
                });
            } else {
                setError(`Failed to generate quick summary: ${err.message}`);
                Swal.fire({
                    icon: 'error',
                    title: 'Summary Generation Failed',
                    text: err.message,
                    confirmButtonText: 'OK',
                    confirmButtonColor: '#06b6d4',
                });
            }
        } finally {
            setIsLoadingQuickSummary(false);
        }
    };

    // Update a specific subheading in the editable list
    const handleUpdateSubheading = (index, field, value) => {
        const updated = [...editedSubheadings];
        updated[index] = { ...updated[index], [field]: value };
        setEditedSubheadings(updated);
    };

    // Phase 2: Generate detailed analysis with edited subheadings
    const handleGenerateDetailedAnalysis = async () => {
        setIsLoadingDetailedAnalysis(true);
        setError(null);

        try {
            console.log('🚀 Starting Phase 2: Detailed Analysis Generation');
            console.log('📝 Topic:', teachTopic);
            console.log('👥 Audience:', teachPerson);
            console.log('📝 Using edited subheadings:', editedSubheadings);
            console.log('[DEBUG] Passing aiFirstPrompt to service:', aiFirstPrompt);
            
            const result = await generateDetailedAnalysis(
                transcript,
                teachTopic,
                editedSubheadings,
                teachPerson,
                aiFirstPrompt
            );
            
            // Handle async response (large transcript)
            if (result.isAsync) {
                console.log('⏳ Analysis queued for async processing - Job ID:', result.jobId);
                
                Swal.fire({
                    icon: 'info',
                    title: 'Large Transcript Detected',
                    html: `
                        <p>Your transcript is large and will be processed in the background.</p>
                        <p><strong>Job ID:</strong> ${result.jobId}</p>
                        <p>Processing time: 5-15 minutes depending on length</p>
                    `,
                    confirmButtonText: 'Start Polling',
                    cancelButtonText: 'Later',
                    showCancelButton: true,
                    confirmButtonColor: '#06b6d4',
                }).then((dialogResult) => {
                    if (dialogResult.isConfirmed) {
                        startPollingForResults(result.jobId);
                    }
                });
                
                return;
            }
            
            // Handle sync response (small transcript)
            const analysis = result.data;
            setDetailedAnalysis(analysis);
            setTeachingStructure(analysis); // For backward compatibility with existing UI
            
            // 🎯 CAPTURE GEMINI PHASE 2 TOKENS
            console.log('[DEBUG] Full result keys:', Object.keys(result));
            console.log('[DEBUG] result.tokenUsage:', result.tokenUsage);
            console.log('[DEBUG] result.tokenUsage?.tokens?.geminiDeepAnalysis:', result.tokenUsage?.tokens?.geminiDeepAnalysis);
            
            let phase2Tokens = 0;
            if (result.tokenUsage?.tokens?.geminiDeepAnalysis) {
              const geminiPhase2 = result.tokenUsage.tokens.geminiDeepAnalysis;
              phase2Tokens = geminiPhase2.totalTokens || 0;
              const inputTokens = geminiPhase2.inputTokens || 0;
              const outputTokens = geminiPhase2.outputTokens || 0;
              const cacheCreationTokens = geminiPhase2.cacheCreationInputTokens || 0;
              const cacheReadTokens = geminiPhase2.cacheReadInputTokens || 0;
              const cacheUsed = geminiPhase2.cacheUsed || false;
              
              // Calculate Phase 2 costs
              const inputRate = parseFloat(process.env.NEXT_PUBLIC_GEMINI_INPUT_RATE) || 0.075;
              const outputRate = parseFloat(process.env.NEXT_PUBLIC_GEMINI_OUTPUT_RATE) || 0.30;
              const phase2InputCost = (inputTokens / 1000000) * inputRate;
              const phase2OutputCost = (outputTokens / 1000000) * outputRate;
              const phase2TotalCost = phase2InputCost + phase2OutputCost;
              
              setGeminiDeepAnalysisTokens(phase2Tokens);
              tokenRef.current.geminiDeepAnalysisTokens = phase2Tokens; // Store in ref for reliable access
              tokenRef.current.geminiPhase2TotalCost = phase2TotalCost; // Store cost for aggregation in COMPLETEDWF
              console.log('💾 [TOKEN-TRACKING] Gemini Phase 2 tokens captured:', { phase2Tokens, inputTokens, outputTokens, phase2InputCost, phase2OutputCost, phase2TotalCost, cacheUsed });
              
              // 🎯 SAVE PHASE 2 TOKENS IMMEDIATELY WITH DETAILED METRICS
              await savePhase2Tokens(phase2Tokens, teachTopic || 'no TOPIC', teachPerson || 'no AUDIENCE', inputTokens, outputTokens, cacheCreationTokens, cacheReadTokens, cacheUsed);
            } else {
              console.warn('⚠️ [TOKEN-TRACKING] Phase 2 tokens NOT FOUND in response');
            }
            
            console.log('✅ Detailed analysis generated with', analysis.sections?.length, 'sections');
            console.log('[DEBUG] Full result object:', result);
            console.log('[DEBUG] trainingData:', result.trainingData);
            
            // Save training prompts (client-side with auth context)
            if (result.trainingData) {
                console.log('[Phase 2] Saving training prompts...');
                const trainingObjId = await saveTrainingPrompts(
                    result.trainingData.aiFirstPrompt,
                    result.trainingData.userPrompt,
                    result.trainingData.topic,
                    result.trainingData.audience,
                    tokenRef.current.geminiFirstPassTokens,
                    phase2Tokens
                );
                if (trainingObjId) {
                    console.log('✅ Training prompts saved with ID:', trainingObjId);
                }
            } else {
                console.warn('[Phase 2] No trainingData in response');
            }

            // 🎯 NOTE: Phase 2 analysis final output (procedureSummary, deepDive, mcqStructure, quickfireStructure)
            // will be saved to AMO.USER.VFP.CASE.AIOUTPUTS when the case is created in home-vfp
            // This ensures it has the correct parentId (caseObjectId) as expected by home-vfp
            
            Swal.fire({
                icon: 'success',
                title: 'Analysis Complete!',
                text: 'Your comprehensive teaching case analysis is ready.',
                confirmButtonText: 'OK',
                confirmButtonColor: '#06b6d4',
            });
        } catch (err) {
            setError(`Failed to generate analysis: ${err.message}`);
            console.error('❌ Phase 2 error:', err);
            Swal.fire({
                icon: 'error',
                title: 'Analysis Generation Failed',
                text: err.message,
                confirmButtonText: 'OK',
                confirmButtonColor: '#06b6d4',
            });
        } finally {
            setIsLoadingDetailedAnalysis(false);
        }
    };

    // Poll for async analysis results
    const startPollingForResults = async (jobId) => {
        setIsLoadingDetailedAnalysis(true);
        setError(null);

        // Show progress modal
        const progressModal = Swal.fire({
            title: 'Processing Your Analysis...',
            html: '<p>Analyzing transcript with AI models...</p><div id="progress-info" style="margin-top: 1rem; color: #64748b; font-size: 0.9rem;">Polling: 0 attempts</div>',
            allowOutsideClick: false,
            allowEscapeKey: false,
            didOpen: () => {
                Swal.showLoading();
            },
        });

        try {
            console.log('🔄 Starting polling for job:', jobId);
            
            const result = await pollJobStatusWithBackoff(jobId, {
                onProgress: (status, progress) => {
                    const { attempt, data } = progress;
                    const progressText = document.getElementById('progress-info');
                    if (progressText) {
                        progressText.innerHTML = `<strong>Status:</strong> ${status}<br><strong>Attempts:</strong> ${attempt}<br><em>This typically takes 5-15 minutes...</em>`;
                    }
                    console.log(`⏳ Poll attempt ${attempt}: ${status}`, data);
                },
            });

            // Extract the actual data from the result
            const analysis = result.result || result.data || result;
            
            if (!analysis) {
                throw new Error('No analysis data in result');
            }
            
            setDetailedAnalysis(analysis);
            setTeachingStructure(analysis);

            // 🎯 NOTE: Phase 2 analysis final output will be saved to AMO.USER.VFP.CASE.AIOUTPUTS
            // when the case is created in home-vfp with the correct caseObjectId parentId
            
            console.log('✅ Async analysis completed successfully');
            
            // Close the progress modal and show success
            await Swal.fire({
                icon: 'success',
                title: 'Analysis Complete! ✨',
                html: `<p>Your comprehensive surgical case analysis is ready.</p><p style="font-size: 0.85rem; color: #64748b;">Completed in ${Math.round(Date.now() / 1000) % 1000} seconds</p>`,
                confirmButtonText: 'View Results',
                confirmButtonColor: '#06b6d4',
            });
            
        } catch (err) {
            console.error('❌ Polling failed:', err);
            setError(`Failed to retrieve analysis: ${err.message}`);
            
            await Swal.fire({
                icon: 'error',
                title: 'Analysis Processing Failed',
                html: `<p>${err.message}</p><p style="font-size: 0.85rem; color: #64748b; margin-top: 1rem;">Job ID: ${jobId}</p>`,
                confirmButtonText: 'OK',
                confirmButtonColor: '#ef4444',
            });
        } finally {
            setIsLoadingDetailedAnalysis(false);
        }
    };

    // Redirect non-authenticated users
    useEffect(() => {
        if (!authLoading && !user && router?.isReady) {
            router.replace({
                pathname: '/login',
                query: { returnUrl: router.asPath || '/app/PromptMaker' },
            });
        }
    }, [authLoading, user, router?.isReady]);

    if (authLoading) {
        return (
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    minHeight: '100vh',
                    width: '100vw',
                    margin: 0,
                    padding: 0,
                    backgroundColor: '#f1f5f9',
                    justifyContent: 'center',
                    alignItems: 'center',
                }}
            >
                <div
                    style={{
                        width: '60px',
                        height: '60px',
                        border: '4px solid rgba(0, 0, 0, 0.1)',
                        borderTop: '4px solid #2563eb',
                        borderRadius: '50%',
                        animation: 'spin 1s linear infinite',
                    }}
                />
                <p style={{ marginTop: '1rem', color: '#64748b' }}>Loading...</p>
                <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
            </div>
        );
    }

    const handleLogout = async () => {
        const result = await Swal.fire({
            title: 'Are you sure?',
            text: 'You will be signed out from your account.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#2563eb',
            cancelButtonColor: '#dc2626',
            confirmButtonText: 'Yes, sign me out',
            cancelButtonText: 'Cancel'
        });

        if (result.isConfirmed) {
            logout();
        }
    };

    const handleNavigate = (path) => {
        router.push(path);
    };

    return (
        <>
            <SamGuide
                context={{
                    teachPerson,
                    teachTopic,
                    transcript,
                    quickSummary,
                    detailedAnalysis,
                    audioFile,
                    isTranscribing,
                }}
            />

            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    minHeight: '100vh',
                    width: '100vw',
                    margin: 0,
                    padding: 0,
                    background: 'linear-gradient(135deg, #f0f9ff 0%, #cffafe 50%, #a5f3fc 100%)',
                    position: 'relative',
                    backdropFilter: 'blur(40px)',
                }}
            >

            {/* Background blur effect */}
            <div
                style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'radial-gradient(circle at 20% 50%, rgba(165, 243, 252, 0.2) 0%, transparent 50%), '
                        + 'radial-gradient(circle at 80% 80%, rgba(34, 211, 238, 0.1) 0%, transparent 50%)',
                    pointerEvents: 'none',
                    zIndex: 0,
                }}
            />

            {/* Header */}
            <div
                style={{
                    position: 'relative',
                    zIndex: 10,
                    backgroundColor: '#f5f8fb',
                    backgroundImage: 'linear-gradient(135deg, #f5f8fb 0%, #e8f4f8 100%)',
                    borderBottom: '1px solid rgba(6, 182, 212, 0.1)',
                    boxShadow: '0 2px 8px rgba(6, 182, 212, 0.05)',
                    padding: '1rem 2rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1 }}>
                    <Icon icon="mdi:school" style={{ fontSize: '2.5rem', color: '#06b6d4' }} />
                    <h1 style={{ color: '#0f172a', margin: 0, fontSize: '1.5rem' }}>AMODISC Virtual Fellowship Programme</h1>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
                    <img 
                        src="/amodisc_logo_white.png" 
                        alt="Amodisc Logo" 
                        style={{ height: '2.5em', width: 'auto' }}
                        onError={(e) => {
                            e.target.style.display = 'none';
                        }}
                    />
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flex: 1, justifyContent: 'flex-end' }}>
                    {user && (
                        <>
                            <button
                                onClick={() => setUserModalOpen(true)}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    width: '44px',
                                    height: '44px',
                                    borderRadius: '0.5rem',
                                    border: '1px solid #e2e8f0',
                                    background: '#ffffff',
                                    color: '#64748b',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                }}
                                title="Profile"
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.background = '#f0f9ff';
                                    e.currentTarget.style.color = '#06b6d4';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = '#ffffff';
                                    e.currentTarget.style.color = '#64748b';
                                }}
                            >
                                <Icon icon="mdi:account-circle" style={{ fontSize: '1.25rem' }} />
                            </button>
                            <button
                                onClick={handleLogout}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    width: '44px',
                                    height: '44px',
                                    borderRadius: '0.5rem',
                                    border: '1px solid #fee2e2',
                                    background: '#f97316',
                                    color: 'white',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                }}
                                title="Logout"
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.background = '#ea580c';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = '#f97316';
                                }}
                            >
                                <Icon icon="mdi:logout" style={{ fontSize: '1.25rem' }} />
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Main content */}
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '2rem',
                    flex: 1,
                    padding: '2rem',
                    position: 'relative',
                    zIndex: 5,
                }}
            >
                <div
                    style={{
                        backgroundColor: 'white',
                        borderRadius: '2rem',
                        padding: '3rem',
                        maxWidth: '1000px',
                        width: '100%',
                        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.1)',
                        border: '1px solid rgba(255, 255, 255, 0.5)',
                        backdropFilter: 'blur(10px)',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '2rem' }}>
                        <Icon icon="mdi:magic-wand" style={{ fontSize: '2.5rem', color: '#06b6d4', marginRight: '1rem' }} />
                        <h1 style={{ color: '#0f172a', margin: 0, fontSize: '2.2rem' }}>Let's Build a Training Case</h1>
                    </div>

                    <p style={{ color: '#64748b', fontSize: '1.1rem', lineHeight: '1.6', marginBottom: '2rem' }}>
                        Welcome to the Virtual Fellowship. This is where the magic happens! Tell us who and what you are teaching and let's build your custom AI-powered teaching cases together.
                    </p>

                    {/* Audio upload or transcript ready */}
                    {!transcript && (
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                            gap: '2rem',
                            marginBottom: '2rem',
                        }}
                    >
                        {/* Box 1: Who are you teaching + What topic - FIRST */}
                        <div
                            style={{
                                backgroundColor: '#f5f3ff',
                                border: '2px dashed #a78bfa',
                                borderRadius: '1rem',
                                padding: '3rem',
                                textAlign: 'center',
                                minHeight: '300px',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                position: 'relative',
                            }}
                        >
                            <Icon icon="mdi:school" style={{ fontSize: '5rem', color: '#a78bfa', marginBottom: '1.5rem', opacity: 0.7 }} />
                            <p style={{ color: '#0f172a', fontSize: '1.1rem', fontWeight: '600', margin: '0 0 1.5rem 0' }}>
                                Who do you want to teach? Describe their stage of training.
                            </p>
                            <textarea
                                value={teachPerson}
                                onChange={(e) => setTeachPerson(e.target.value)}
                                placeholder="Describe their profession and stage of training..."
                                rows="3"
                                disabled={isTranscribing}
                                style={{
                                    width: '100%',
                                    padding: '0.75rem 1rem',
                                    marginBottom: '1.5rem',
                                    border: '1px solid #a78bfa',
                                    borderRadius: '0.5rem',
                                    fontSize: '0.95rem',
                                    boxSizing: 'border-box',
                                    backgroundColor: '#ffffff',
                                    color: '#0f172a',
                                    fontFamily: 'inherit',
                                    resize: 'none',
                                    height: '80px',
                                    opacity: isTranscribing ? 0.6 : 1,
                                }}
                            />
                            <p style={{ color: '#0f172a', fontSize: '1rem', fontWeight: '600', margin: '0 0 0.5rem 0' }}>
                                What topic/procedure will be taught?
                            </p>
                            <input
                                type="text"
                                value={teachTopic}
                                onChange={(e) => setTeachTopic(e.target.value)}
                                placeholder="e.g., Knee Cartilage Repair, Laparoscopic Surgery, etc."
                                disabled={isTranscribing}
                                style={{
                                    width: '100%',
                                    padding: '0.75rem 1rem',
                                    marginBottom: '1.5rem',
                                    border: '1px solid #a78bfa',
                                    borderRadius: '0.5rem',
                                    fontSize: '0.95rem',
                                    boxSizing: 'border-box',
                                    backgroundColor: '#ffffff',
                                    color: '#0f172a',
                                    fontFamily: 'inherit',
                                    height: '80px',
                                    opacity: isTranscribing ? 0.6 : 1,
                                }}
                            />
                        </div>

                        {/* Box 2: Upload Audio - GREYED OUT UNTIL BOTH teachPerson AND teachTopic FILLED */}
                        <div
                            style={{
                                backgroundColor: (teachPerson.trim() && teachTopic.trim()) ? '#f0f9ff' : '#f3f4f6',
                                border: (teachPerson.trim() && teachTopic.trim()) ? (audioDragOver ? '2px solid #06b6d4' : '2px dashed #06b6d4') : '2px dashed #d1d5db',
                                borderRadius: '1rem',
                                padding: '1.5rem 1rem',
                                textAlign: 'center',
                                minHeight: '300px',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: (teachPerson.trim() && teachTopic.trim()) && !isTranscribing ? 'pointer' : 'not-allowed',
                                transition: 'all 0.3s ease',
                                opacity: (teachPerson.trim() && teachTopic.trim()) ? 1 : 0.6,
                                pointerEvents: (teachPerson.trim() && teachTopic.trim()) ? 'auto' : 'none',
                            }}
                            onDragOver={(teachPerson.trim() && teachTopic.trim()) && !isTranscribing ? handleAudioDragOver : undefined}
                            onDragLeave={(teachPerson.trim() && teachTopic.trim()) && !isTranscribing ? handleAudioDragLeave : undefined}
                            onDrop={(teachPerson.trim() && teachTopic.trim()) && !isTranscribing ? handleAudioDrop : undefined}
                        >
                            {isTranscribing ? (
                                <>
                                    <div style={{
                                        width: '60px',
                                        height: '60px',
                                        border: '4px solid rgba(6, 182, 212, 0.2)',
                                        borderTop: '4px solid #06b6d4',
                                        borderRadius: '50%',
                                        animation: 'spin 1s linear infinite',
                                        marginBottom: '1rem',
                                    }} />
                                    <p style={{ color: '#06b6d4', fontWeight: 'bold', marginBottom: '0.25rem', fontSize: '0.95rem' }}>
                                        <Icon icon="mdi:microphone" style={{ fontSize: '1rem', verticalAlign: 'middle', marginRight: '0.5rem' }} />
                                        Transcribing audio...
                                    </p>
                                    <p style={{ color: '#64748b', fontSize: '0.8rem', margin: 0 }}>This may take a few moments...</p>
                                </>
                            ) : audioFile ? (
                                <>
                                    <Icon icon="mdi:check-circle" style={{ fontSize: '3rem', color: '#10b981', marginBottom: '1rem' }} />
                                    <p style={{ color: '#1e7e34', margin: '0.5rem 0', fontWeight: '600', fontSize: '0.95rem' }}>
                                        {audioFile.name}
                                    </p>
                                    <p style={{ color: '#6ee7b7', fontSize: '0.8rem', margin: '0.5rem 0' }}>
                                        {fileSource === 'pdf' ? 'PDF selected - ready to extract' : fileSource === 'docx' ? 'Word document selected - ready to extract' : 'File selected - ready to transcribe'}
                                    </p>
                                    <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem', width: '100%', flexDirection: 'column' }}>
                                        <button
                                            onClick={handleTranscribeSubmit}
                                            disabled={isTranscribing}
                                            style={{
                                                padding: '0.75rem 1rem',
                                                backgroundColor: '#06b6d4',
                                                color: 'white',
                                                border: 'none',
                                                borderRadius: '0.5rem',
                                                fontSize: '0.9rem',
                                                cursor: 'pointer',
                                                fontWeight: '600',
                                                transition: 'all 0.3s ease',
                                            }}
                                            onMouseEnter={(e) => { e.target.style.backgroundColor = '#0891b2'; }}
                                            onMouseLeave={(e) => { e.target.style.backgroundColor = '#06b6d4'; }}
                                        >
                                            {fileSource === 'pdf' ? (
                                                <>
                                                    <Icon icon="mdi:file-pdf-outline" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                                                    Extract Text
                                                </>
                                            ) : fileSource === 'docx' ? (
                                                <>
                                                    <Icon icon="mdi:file-word-outline" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                                                    Extract Text
                                                </>
                                            ) : (
                                                <>
                                                    <Icon icon="mdi:microphone-outline" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                                                    Transcribe
                                                </>
                                            )}
                                        </button>
                                        <button
                                            onClick={handleReupload}
                                            disabled={isTranscribing}
                                            style={{
                                                padding: '0.75rem 1rem',
                                                backgroundColor: '#f3f4f6',
                                                color: '#374151',
                                                border: '1px solid #d1d5db',
                                                borderRadius: '0.5rem',
                                                fontSize: '0.9rem',
                                                cursor: 'pointer',
                                                fontWeight: '600',
                                                transition: 'all 0.3s ease',
                                            }}
                                            onMouseEnter={(e) => { e.target.style.backgroundColor = '#e5e7eb'; }}
                                            onMouseLeave={(e) => { e.target.style.backgroundColor = '#f3f4f6'; }}
                                        >
                                            <Icon icon="mdi:upload" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                                            Re-upload
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <input
                                        type="file"
                                        accept="audio/*,video/mp4,video/webm,video/quicktime,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                        onChange={handleAudioFileSelect}
                                        disabled={!teachPerson.trim() || !teachTopic.trim() || isTranscribing}
                                        style={{ display: 'none' }}
                                        id="audio-upload"
                                    />
                                    <label
                                        htmlFor="audio-upload"
                                        style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            cursor: (teachPerson.trim() && teachTopic.trim()) && !isTranscribing ? 'pointer' : 'not-allowed',
                                            width: '100%',
                                        }}
                                    >
                                        <Icon icon="mdi:cloud-upload" style={{ fontSize: '3rem', color: (teachPerson.trim() && teachTopic.trim()) ? '#06b6d4' : '#94a3b8', marginBottom: '1rem' }} />
                                        <p style={{ color: (teachPerson.trim() && teachTopic.trim()) ? '#0f172a' : '#64748b', margin: '0.5rem 0', fontWeight: '600', fontSize: '1rem' }}>
                                            Upload surgical media or documentation
                                        </p>
                                        <p style={{ color: '#94a3b8', margin: '0.25rem 0', fontSize: '0.9rem' }}>
                                            Click to upload or drag and drop
                                        </p>
                                        <p style={{ color: '#94a3b8', margin: '0.5rem 0', fontSize: '0.8rem' }}>
                                            Audio: MP3, WAV, M4A | Video: MP4, WebM, MOV | Documents: PDF, Word (.docx)
                                        </p>
                                        {(!teachPerson.trim() || !teachTopic.trim()) && (
                                            <p style={{ color: '#ef4444', margin: '1rem 0 0 0', fontSize: '0.85rem', fontWeight: '600' }}>
                                                ⚠️ Please complete both audience and topic first
                                            </p>
                                        )}
                                    </label>
                                </>
                            )}
                        </div>
                    </div>
                    )}

                    {/* Transcript ready - success state */}
                    {transcript && !teachingStructure && (
                    <div>
                        <div
                            style={{
                                backgroundColor: '#ecfdf5',
                                border: '2px solid #86efac',
                                borderRadius: '1rem',
                                padding: '2rem',
                                marginBottom: '2rem',
                                textAlign: 'center',
                            }}
                        >
                            <Icon icon="mdi:check-circle" style={{ fontSize: '3rem', color: '#10b981', marginBottom: '1rem' }} />
                            <p style={{ color: '#1e7e34', fontSize: '1.1rem', fontWeight: '600', margin: '0.5rem 0' }}>
                                {fileSource === 'pdf' ? 'PDF Extracted!' : fileSource === 'docx' ? 'Word Document Extracted!' : 'Transcript Ready!'}
                            </p>
                            <p style={{ color: '#6ee7b7', fontSize: '0.9rem', margin: '0' }}>
                                {fileSource === 'pdf' 
                                    ? 'Text has been successfully extracted from your PDF. The teaching structure will be generated next.'
                                    : fileSource === 'docx'
                                    ? 'Text has been successfully extracted from your Word document. The teaching structure will be generated next.'
                                    : 'Your audio has been transcribed successfully with speaker diarization. The teaching structure will be generated next.'}
                            </p>
                        </div>

                    </div>
                    )}

                    {/* Phase 1: Editable Subheadings */}
                    {quickSummary && !detailedAnalysis && (
                    <div>
                        <div style={{ marginBottom: '2rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1rem' }}>
                                <Icon icon="mdi:pencil-circle" style={{ fontSize: '2rem', color: '#f59e0b', marginRight: '0.75rem' }} />
                                <h2 style={{ color: '#0f172a', margin: 0, fontSize: '1.3rem' }}>Phase 1: Review & Edit Teaching Subheadings</h2>
                            </div>
                            <p style={{ color: '#64748b', fontSize: '0.95rem', marginBottom: '1.5rem' }}>
                                Review the 6 suggested subheadings below. You can <strong>edit</strong> them to better match your teaching objectives.
                            </p>

                                                <div
                                                    style={{
                                                        display: 'grid',
                                                        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                                                        gap: '1.5rem',
                                                        marginBottom: '2rem',
                                                    }}
                                                >
                                                    {editedSubheadings.map((subheading, index) => (
                                                        <div
                                                            key={index}
                                                            style={{
                                                                backgroundColor: '#f5f3ff',
                                                                border: '2px solid #d8b4fe',
                                                                borderRadius: '1rem',
                                                                padding: '1.5rem',
                                                            }}
                                                        >
                                                            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1rem' }}>
                                                                <span style={{
                                                                    display: 'inline-flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    width: '32px',
                                                                    height: '32px',
                                                                    borderRadius: '50%',
                                                                    backgroundColor: '#a78bfa',
                                                                    color: 'white',
                                                                    fontWeight: 'bold',
                                                                    marginRight: '0.75rem',
                                                                }}>
                                                                    {index + 1}
                                                                </span>
                                                                <p style={{ color: '#6b7280', fontSize: '0.8rem', margin: 0 }}>Sub-heading {index + 1}</p>
                                                            </div>

                                                            <input
                                                                type="text"
                                                                value={subheading.title}
                                                                onChange={(e) => handleUpdateSubheading(index, 'title', e.target.value)}
                                                                placeholder="Topic title..."
                                                                style={{
                                                                    width: '100%',
                                                                    padding: '0.75rem',
                                                                    marginBottom: '0.75rem',
                                                                    border: '1px solid #d8b4fe',
                                                                    borderRadius: '0.5rem',
                                                                    fontSize: '1rem',
                                                                    fontWeight: '600',
                                                                    color: '#0f172a',
                                                                    boxSizing: 'border-box',
                                                                }}
                                                            />

                                                            <textarea
                                                                value={subheading.description}
                                                                onChange={(e) => handleUpdateSubheading(index, 'description', e.target.value)}
                                                                placeholder="Description of what this topic will cover..."
                                                                rows="3"
                                                                style={{
                                                                    width: '100%',
                                                                    padding: '0.75rem',
                                                                    border: '1px solid #d8b4fe',
                                                                    borderRadius: '0.5rem',
                                                                    fontSize: '0.9rem',
                                                                    color: '#64748b',
                                                                    fontFamily: 'inherit',
                                                                    boxSizing: 'border-box',
                                                                    resize: 'vertical',
                                                                }}
                                                            />
                                                        </div>
                                                    ))}
                                                </div>

                                                {/* Proceed to Detailed Analysis Button */}
                            <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
                                <button
                                    onClick={handleGenerateDetailedAnalysis}
                                    disabled={isLoadingDetailedAnalysis}
                                    style={{
                                        padding: '0.75rem 2rem',
                                        backgroundColor: '#06b6d4',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '0.5rem',
                                        fontSize: '1rem',
                                        fontWeight: '600',
                                        cursor: isLoadingDetailedAnalysis ? 'not-allowed' : 'pointer',
                                        transition: 'all 0.3s ease',
                                        opacity: isLoadingDetailedAnalysis ? 0.6 : 1,
                                    }}
                                    onMouseEnter={(e) => {
                                        if (!isLoadingDetailedAnalysis) {
                                            e.target.style.backgroundColor = '#0891b2';
                                        }
                                    }}
                                    onMouseLeave={(e) => {
                                        e.target.style.backgroundColor = '#06b6d4';
                                    }}
                                >
                                    {isLoadingDetailedAnalysis ? (
                                        <>
                                            <Icon icon="mdi:loading" style={{ marginRight: '0.5rem', verticalAlign: 'middle', animation: 'spin 1s linear infinite' }} />
                                            Generating Detailed Analysis...
                                        </>
                                    ) : (
                                        <>
                                            <Icon icon="mdi:chevron-right" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                                            Proceed to Detailed Analysis
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                    )}

                    {/* Phase 2: Detailed Analysis Results */}
                    {detailedAnalysis && (
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1rem' }}>
                            <Icon icon="mdi:check-circle" style={{ fontSize: '2rem', color: '#10b981', marginRight: '0.75rem' }} />
                            <h2 style={{ color: '#0f172a', margin: 0, fontSize: '1.3rem' }}>Phase 2: Comprehensive Analysis</h2>
                        </div>

                        {detailedAnalysis.sections && detailedAnalysis.sections.map((section, sectionIndex) => (
                            <div
                                key={sectionIndex}
                                style={{
                                    backgroundColor: '#f8fafc',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: '1rem',
                                    padding: '1.5rem',
                                    marginBottom: '1.5rem',
                                }}
                            >
                                <h3 style={{ color: '#06b6d4', fontSize: '1.1rem', fontWeight: '600', marginTop: 0, marginBottom: '1rem' }}>
                                    {section.title}
                                </h3>

                                {section.details && (
                                    <p style={{ color: '#475569', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '1rem' }}>
                                        {section.details}
                                    </p>
                                )}

                                {section.steps && (
                                    <div>
                                        {section.steps.map((step, stepIndex) => (
                                            <div key={stepIndex} style={{ marginBottom: '1rem', paddingLeft: '1rem', borderLeft: '3px solid #06b6d4' }}>
                                                <h4 style={{ color: '#0f172a', margin: '0 0 0.5rem 0', fontSize: '1rem' }}>{step.heading}</h4>
                                                <p style={{ color: '#64748b', fontSize: '0.9rem', margin: '0.25rem 0' }}><em>{step.subheading}</em></p>
                                                <p style={{ color: '#475569', fontSize: '0.9rem', margin: '0.5rem 0 0 0' }}>{step.description}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {section.items && (
                                    <div>
                                        {section.items.map((item, itemIndex) => (
                                            <div key={itemIndex} style={{ marginBottom: '1rem', paddingLeft: '1rem', borderLeft: '2px solid #cbd5e1' }}>
                                                <h4 style={{ color: '#0f172a', margin: '0 0 0.5rem 0', fontSize: '0.95rem' }}>
                                                    {item.name || item.point || item.risk || item.tip || item.question || item.parameter}
                                                </h4>
                                                <p style={{ color: '#475569', fontSize: '0.9rem', margin: '0' }}>
                                                    {item.description || item.explanation || item.precaution || item.answer || item.value}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {section.mcq && (
                                    <div>
                                        {section.mcq.map((question, qIndex) => (
                                            <div key={qIndex} style={{ marginBottom: '1rem', paddingLeft: '1rem', borderLeft: '2px solid #cbd5e1' }}>
                                                <p style={{ color: '#0f172a', fontWeight: '600', fontSize: '0.95rem', margin: '0 0 0.5rem 0' }}>
                                                    {question.id}. {question.question}
                                                </p>
                                                <div style={{ marginLeft: '1rem' }}>
                                                    {Object.entries(question.options).map(([key, value]) => (
                                                        <p key={key} style={{
                                                            color: key === question.correct_answer ? '#10b981' : '#64748b',
                                                            fontWeight: key === question.correct_answer ? '600' : 'normal',
                                                            fontSize: '0.9rem',
                                                            margin: '0.25rem 0'
                                                        }}>
                                                            {key}. {value} {key === question.correct_answer && '✓'}
                                                        </p>
                                                    ))}
                                                </div>
                                                <p style={{ color: '#6b7280', fontSize: '0.85rem', fontStyle: 'italic', margin: '0.5rem 0 0 0' }}>
                                                    {question.rationale}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {section.flashcards && (
                                    <div>
                                        {section.flashcards.map((card, cardIndex) => (
                                            <div key={cardIndex} style={{ marginBottom: '0.75rem', paddingLeft: '1rem', borderLeft: '2px solid #cbd5e1' }}>
                                                <p style={{ color: '#0f172a', fontWeight: '600', fontSize: '0.9rem', margin: '0 0 0.25rem 0' }}>
                                                    Q: {card.question}
                                                </p>
                                                <p style={{ color: '#475569', fontSize: '0.9rem', margin: '0' }}>
                                                    A: {card.answer}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}

                        {detailedAnalysis.tokenLimitReached && (
                            <div style={{
                                backgroundColor: '#fef3c7',
                                border: '2px solid #fcd34d',
                                borderRadius: '1rem',
                                padding: '1rem',
                                marginBottom: '1.5rem',
                                color: '#92400e',
                            }}>
                                <Icon icon="mdi:alert" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                                <strong>Note:</strong> Token limit reached during analysis. Some sections may be incomplete.
                            </div>
                        )}

                        {/* Button to proceed with case creation */}
                        <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem' }}>
                            <button
                                onClick={() => {
                                    // Store analysis and source file in Redux
                                    const analysisWithFile = {
                                        ...detailedAnalysis,
                                        sourceAudioFile: audioFile, // Include the original audio/video file
                                        sourceFileName: audioFile?.name || 'surgical_dialogue.mp4',
                                    };
                                    console.log(`[PROMPTMAKER] User selected contentLevel: ${selectedContentLevel} (type: ${typeof selectedContentLevel})`);
                                    console.log('[PROMPTMAKER] ⚡ Dispatching analysis to Redux with:', {
                                      sourceAudioFile: audioFile?.name || 'No file',
                                      sourceFileName: audioFile?.name,
                                      hasAnalysis: !!detailedAnalysis,
                                    });
                                    dispatch(setAnalysisData(analysisWithFile));
                                    console.log('[PROMPTMAKER] ✅ Analysis dispatched to Redux');
                                    // Navigate to home.js for case details and video uploads - pass content level as URL param
                                    router.push(`/app/home?from=analysis&contentLevel=${selectedContentLevel}`);
                                }}
                                style={{
                                    flex: 1,
                                    padding: '1rem',
                                    backgroundColor: '#10b981',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '0.5rem',
                                    fontSize: '1rem',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    transition: 'all 0.3s ease',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '0.5rem',
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor = '#059669';
                                    e.currentTarget.style.boxShadow = '0 8px 16px rgba(16, 185, 129, 0.3)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = '#10b981';
                                    e.currentTarget.style.boxShadow = 'none';
                                }}
                            >
                                <Icon icon="mdi:arrow-right" style={{ fontSize: '1.1rem' }} />
                                Proceed to Case Creation
                            </button>
                            <button
                                onClick={() => {
                                    setDetailedAnalysis(null);
                                    setQuickSummary(null);
                                    setEditedSubheadings([]);
                                    setTranscript(null);
                                    setAudioFile(null);
                                }}
                                style={{
                                    padding: '1rem 1.5rem',
                                    backgroundColor: '#f3f4f6',
                                    color: '#374151',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '0.5rem',
                                    fontSize: '1rem',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    transition: 'all 0.3s ease',
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor = '#e5e7eb';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = '#f3f4f6';
                                }}
                            >
                                Start Over
                            </button>
                        </div>
                    </div>
                    )}

                    {/* Generated structure - 6 subheadings (OLD - kept for backward compatibility) */}
                    {teachingStructure && !quickSummary && (
                        <div>
                            <div style={{ marginBottom: '1.5rem' }}>
                                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
                                    <strong>{teachingStructure.teachTopic}</strong> for <strong>{teachingStructure.teachPerson}</strong>
                                </p>
                            </div>
                            <div
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                                    gap: '1.5rem',
                                    marginBottom: '2rem',
                                }}
                            >
                                {teachingStructure.teachStructure && teachingStructure.teachStructure.map((item, index) => (
                                    <div
                                        key={index}
                                        style={{
                                            backgroundColor: ['#ecfdf5', '#fef3c7', '#e0e7ff', '#fee2e2', '#f0f9ff', '#f5f3ff'][index % 6],
                                            border: ['1px solid #86efac', '1px solid #fcd34d', '1px solid #a5b4fc', '1px solid #fca5a5', '1px solid #bfdbfe', '1px solid #d8b4fe'][index % 6],
                                            borderRadius: '0.75rem',
                                            padding: '1.5rem',
                                            textAlign: 'center',
                                            transition: 'all 0.3s ease',
                                            cursor: 'pointer',
                                            transform: 'translateY(0)',
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.transform = 'translateY(-4px)';
                                            e.currentTarget.style.boxShadow = '0 12px 20px rgba(0, 0, 0, 0.1)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.transform = 'translateY(0)';
                                            e.currentTarget.style.boxShadow = 'none';
                                        }}
                                    >
                                        <div style={{
                                            fontSize: '2.5rem',
                                            fontWeight: 'bold',
                                            marginBottom: '0.75rem',
                                            color: ['#10b981', '#f59e0b', '#6366f1', '#ef4444', '#06b6d4', '#a78bfa'][index % 6],
                                        }}>
                                            {index + 1}
                                        </div>
                                        <p style={{ color: '#0f172a', fontWeight: '600', margin: '0.5rem 0', fontSize: '1rem' }}>
                                            {item.subHeading}
                                        </p>
                                        <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '0.5rem 0 0 0' }}>
                                            {item.description}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {!quickSummary && !teachingStructure && transcript && (
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'center',
                                marginTop: '2rem',
                                animation: 'fadeIn 0.3s ease-in-out',
                            }}
                        >
                            <button
                                onClick={handleGenerateQuickSummary}
                                disabled={!transcript || isLoadingQuickSummary}
                                style={{
                                    width: '56px',
                                    height: '56px',
                                    borderRadius: '50%',
                                    border: 'none',
                                    backgroundColor: (transcript && !isLoadingQuickSummary) ? '#06b6d4' : '#cbd5e1',
                                    color: 'white',
                                    fontSize: '1.5rem',
                                    cursor: (transcript && !isLoadingQuickSummary) ? 'pointer' : 'not-allowed',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'all 0.3s ease',
                                    boxShadow: (transcript && !isLoadingQuickSummary) ? '0 8px 24px rgba(6, 182, 212, 0.3)' : 'none',
                                    transform: 'scale(1)',
                                }}
                                onMouseEnter={(e) => {
                                    if (transcript && !isLoadingQuickSummary) {
                                        e.currentTarget.style.transform = 'scale(1.1)';
                                        e.currentTarget.style.boxShadow = '0 12px 32px rgba(6, 182, 212, 0.4)';
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.transform = 'scale(1)';
                                    e.currentTarget.style.boxShadow = (transcript && !isLoadingQuickSummary) ? '0 8px 24px rgba(6, 182, 212, 0.3)' : 'none';
                                }}
                                title="Generate quick summary with editable subheadings"
                            >
                                {isLoadingQuickSummary ? (
                                    <Icon icon="mdi:loading" style={{ fontSize: '1.5rem', animation: 'spin 1s linear infinite' }} />
                                ) : (
                                    <Icon icon="mdi:arrow-up" style={{ fontSize: '1.5rem' }} />
                                )}
                            </button>
                        </div>
                    )}
                </div>

                {/* Separate container for additional resources */}
                <div
                    style={{
                        backgroundColor: 'white',
                        borderRadius: '2rem',
                        padding: '2rem',
                        maxWidth: '1000px',
                        width: '100%',
                        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.1)',
                        border: '1px solid rgba(255, 255, 255, 0.5)',
                        backdropFilter: 'blur(10px)',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <Icon icon="carbon:model-builder" style={{ fontSize: '1.8rem', color: '#06b6d4', marginRight: '0.75rem' }} />
                        <h2 style={{ color: '#0f172a', margin: 0, fontSize: '1.3rem' }}>Virtual Fellowship Studio</h2>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
                        <div
                            onClick={() => handleNavigate('/app/editor')}
                            style={{
                                backgroundColor: '#fae8e8ff',
                                border: '1px solid #ef4444',
                                borderRadius: '0.75rem',
                                padding: '1.5rem',
                                textAlign: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease',
                                transform: 'translateY(0)',
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-4px)';
                                e.currentTarget.style.boxShadow = '0 12px 20px rgba(16, 185, 129, 0.15)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = 'none';
                            }}
                        >
                            <Icon icon="mdi:file-document-multiple" style={{ fontSize: '2rem', color: '#ef4444', marginBottom: '0.5rem' }} />
                            <p style={{ color: '#ef4444', fontWeight: '600', margin: '0.5rem 0' }}>Edit Cases</p>
                            <p style={{ color: '#f06767ff', fontSize: '0.85rem', margin: 0 }}>Edit your case info and videos</p>
                        </div>
                        <div
                            onClick={() => handleNavigate('/app/feedback')}
                            style={{
                                backgroundColor: '#ecfdf5',
                                border: '1px solid #86efac',
                                borderRadius: '0.75rem',
                                padding: '1.5rem',
                                textAlign: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease',
                                transform: 'translateY(0)',
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 12px 24px rgba(16, 185, 129, 0.2)'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}
                        >
                            <Icon icon="mdi:comment-text-outline" style={{ fontSize: '2rem', color: '#10b981', marginBottom: '0.5rem' }} />
                            <p style={{ color: '#059669', fontWeight: '600', margin: '0.5rem 0' }}>Provide Feedback</p>
                            <p style={{ color: '#6ee7b7', fontSize: '0.85rem', margin: 0 }}>Apply corrections/suggestions to cases</p>

                        </div>
                        <div
                            onClick={() => handleNavigate('/app/home-vfp')}
                            style={{
                                backgroundColor: '#e0e7ff',
                                border: '1px solid #a5b4fc',
                                borderRadius: '0.75rem',
                                padding: '1.5rem',
                                textAlign: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease',
                                transform: 'translateY(0)',
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-4px)';
                                e.currentTarget.style.boxShadow = '0 12px 20px rgba(99, 102, 241, 0.15)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = 'none';
                            }}
                        >
                            <Icon icon="mdi:folder-outline" style={{ fontSize: '2rem', color: '#6366f1', marginBottom: '0.5rem' }} />
                            <p style={{ color: '#3730a3', fontWeight: '600', margin: '0.5rem 0' }}>Preview Cases</p>
                            <p style={{ color: '#a5b4fc', fontSize: '0.85rem', margin: 0 }}>Browse all cases</p>

                        </div>
                    </div>
                </div>
            </div>

            <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes fadeIn {
          0% { opacity: 0; transform: scale(0.8); }
          100% { opacity: 1; transform: scale(1); }
        }
      `}</style>

            {/* Video Upload Consent Modal */}
            <VideoUploadConsentModal
                open={consentModalOpen}
                onConfirm={handleConsentModalConfirm}
                onCancel={handleConsentModalCancel}
            />

            {/* Content Level Selection Modal */}
            <Dialog
                open={contentLevelModalOpen}
                onClose={handleContentLevelCancel}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: '0.75rem',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                    },
                }}
            >
                <DialogTitle sx={{ fontWeight: 600, pb: 1, borderBottom: '1px solid #e0e0e0' }}>
                    Classify Surgical Content
                </DialogTitle>
                <DialogContent sx={{ pt: 3 }}>
                    <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                        Please classify the surgical content in your media according to the graphic content level.
                    </Typography>
                    <ContentLevelSelector
                        value={selectedContentLevel}
                        onChange={setSelectedContentLevel}
                        required={true}
                    />
                </DialogContent>
                <DialogActions sx={{ borderTop: '1px solid #e0e0e0', pt: 2, pb: 2, px: 3 }}>
                    <Button onClick={handleContentLevelCancel} variant="outlined" sx={{ textTransform: 'none' }}>
                        Cancel
                    </Button>
                    <Button onClick={handleContentLevelConfirm} variant="contained" sx={{ textTransform: 'none' }}>
                        Continue
                    </Button>
                </DialogActions>
            </Dialog>

            {/* User Modal */}
            <Dialog
                open={userModalOpen}
                onClose={() => setUserModalOpen(false)}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle sx={{
                    backgroundColor: '#06b6d4',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center'
                }}>
                    <Icon icon="mdi:account-circle" style={{ fontSize: '1.5rem', marginRight: '0.5rem' }} />
                    User Information
                </DialogTitle>
                <DialogContent sx={{ pt: 3 }}>
                    {user && (
                        <>
                            <Box sx={{ mb: 2 }}>
                                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#374151' }}>
                                    Email:
                                </Typography>
                                <Typography variant="body2" sx={{ color: '#6b7280' }}>
                                    {user.email}
                                </Typography>
                            </Box>
                            <Box sx={{ mb: 2 }}>
                                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#374151' }}>
                                    Name:
                                </Typography>
                                <Typography variant="body2" sx={{ color: '#6b7280' }}>
                                    {user.name || 'Not provided'}
                                </Typography>
                            </Box>
                        </>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setUserModalOpen(false)} variant="contained">
                        Close
                    </Button>
                </DialogActions>
            </Dialog>
        </div>
        </>
    );
}
