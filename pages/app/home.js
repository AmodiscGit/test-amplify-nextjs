import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useDispatch } from 'react-redux';
import Swal from 'sweetalert2';
import { analyzeTranscriptWithGemini } from 'src/services/geminiService';
import { transcribeAudio, extractAudioFromVideo } from 'src/services/assemblyAIService';
import { saveTranscriptToS48 } from 'src/services/s48TranscriptService';
import { saveMCQsToS48 } from 'src/services/s48MCQService';
import { saveQuickfireToS48 } from 'src/services/s48QuickfireService';
import { saveCaseToS48 } from 'src/services/s48CaseService';
import { saveAudioFileToS48, addAudioToPendingObjects } from 'src/services/s48AudioFileService';
import { setAnalysisData } from 'src/s48/Store/slices/analysisResults';
import { updateCaseField, setCaseObjectId, setTempCaseId, setSaveStatus } from 'src/s48/Store/slices/caseInfo';
import { setTempCaseId as setPendingTempCaseId, addPendingVideoStep, removePendingVideoStep, removePendingAudioObject } from 'src/s48/Store/slices/pendingObjects';
import { generateUUID } from 'src/lib/uuidUtil';
import MCQComponent from 'src/dashboardComponents/MCQComponent';
import QuickfireComponent from 'src/dashboardComponents/QuickfireComponent';
import VideoUploadConsentModal from 'src/dashboardComponents/VideoUploadConsentModal';
import ContentLevelSelector from 'src/dashboardComponents/ContentLevelSelector';
import { CONTENT_LEVELS } from 'src/config/contentLevelConfig';
import UploadProgressOverlay from 'src/s48ReactComponents/UploadProgressOverlay';
import { Box, Card, CardContent, Typography, Tabs, Tab, Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Tooltip } from '@mui/material';
import { Icon } from '@iconify/react';
import { useAuth } from 'src/s48/Hooks/useAuth';
import { useFiles } from 'src/s48/Hooks/useFiles';
import { useParentNamespaceList } from 'src/s48/Hooks/useLists';
import { useObject } from 'src/s48/Hooks/useObject';
import { useSelector } from 'react-redux';
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions';
import { store } from 'src/store';
import { S48Login, S48SignUp } from 'src/s48ReactComponents';
import VFPHeader from 'src/s48ReactComponents/VFPHeader';
import CasesSidebar from 'src/s48ReactComponents/CasesSidebar';
import { brandColours } from 'amostyles/brandColours';
import { gqlAPIDeleteFileFromObject } from 'src/s48/Core/s48GQL/gqlAPI';
import SamGuide from 'src/components/SamGuide';

// Video Step Item Component - displays a single step with its files
function VideoStepItem({ step, onPlay, onDelete, dispatch }) {
  const stepFiles = useFiles(step.obId, 'VIDEO');
  const stepObj = useObject(step.obId);

  // Extract title from props array if available, otherwise fall back
  const getTitleFromProps = (obj) => {
    if (!obj?.props) return null;
    const titleProp = obj.props.find(p => p.key === 'title');
    return titleProp?.value;
  };

  const displayTitle = getTitleFromProps(stepObj) || stepObj?.title || step.title || 'Untitled Step';
  const displayId = step.obId || stepObj?.obId;

  return (
    <div
      style={{
        padding: '0.75rem',
        backgroundColor: 'white',
        borderRadius: '0.5rem',
        border: '1px solid #e2e8f0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <div style={{ flex: 1 }}>
        <p style={{ color: '#1e293b', margin: '0.25rem 0', fontWeight: '600', fontSize: '0.9rem' }}>
          {displayTitle}
        </p>
        {/* <p style={{ color: '#7c3aed', margin: '0.25rem 0', fontSize: '0.75rem', fontFamily: 'monospace' }}>
          {displayId}
        </p> */}
        {stepFiles.isUploading ? (
          <p style={{ color: '#f59e0b', margin: '0.25rem 0', fontSize: '0.85rem' }}>
            <Icon icon="mdi:upload" style={{ verticalAlign: 'middle', marginRight: '0.25rem' }} />
            Uploading...
          </p>
        ) : stepFiles.files && stepFiles.files.length > 0 ? (
          <p style={{ color: '#94a3b8', margin: '0.25rem 0', fontSize: '0.85rem' }}>
            <Icon icon="mdi:check-circle" style={{ verticalAlign: 'middle', marginRight: '0.25rem', color: '#10b981' }} />
            uploaded
          </p>
        ) : (
          <p style={{ color: '#94a3b8', margin: '0.25rem 0', fontSize: '0.85rem' }}>
            No files
          </p>
        )}
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        {stepFiles.files && stepFiles.files.length > 0 && (
          <Tooltip title="Delete this video step">
            <Icon
              icon="mdi:trash-can"
              style={{ fontSize: '1.2rem', color: '#ef4444', cursor: 'pointer', transition: 'all 0.2s' }}
              onClick={() => onDelete(step)}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
            />
          </Tooltip>
        )}
      </div>
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { user, loading: authLoading, logout } = useAuth();
  // Child component performs role check only when user is available to avoid calling hooks with null
  function RoleRedirect({ user, authLoading }) {
    const router = useRouter();
    const userObj = useObject(user.id);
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
    const rolePropPresent = !!(
      userObj && (
        typeof userObj.roles === 'string' || Array.isArray(userObj.roles) ||
        (Array.isArray(userObj.props) && userObj.props.some(p => p && p.key === 'roles'))
      )
    );

    const redirectDoneRef = useRef(false);
    useEffect(() => {
      // Role redirect logic moved to PromptMaker.js
      if (redirectDoneRef.current) return;
      redirectDoneRef.current = true;
    }, []);

    return null;
  }

  // Log when component mounts/updates
  useEffect(() => {
    return () => { };
  }, []);

  // Mount role redirect checker only when user exists
  if (user) {
    // eslint-disable-next-line react/jsx-no-undef
    // Place early so redirect runs quickly post-auth
  }

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [savingToBackend, setSavingToBackend] = useState(false);
  const [error, setError] = useState(null);
  const [transcript, setTranscript] = useState(null);
  const [audioFile, setAudioFile] = useState(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [savedTranscriptId, setSavedTranscriptId] = useState(null);
  const [activeComponent, setActiveComponent] = useState(null);
  const [mcqData, setMcqData] = useState(null);
  const [quickfireData, setQuickfireData] = useState(null);
  const [expandedSections, setExpandedSections] = useState({ 0: true });
  const [authTab, setAuthTab] = useState(0); // 0 for login, 1 for signup
  const [casesSidebarOpen, setCasesSidebarOpen] = useState(false);
  const [samStepKey, setSamStepKey] = useState('afterPhase2');

  // Case information states
  const [caseData, setCaseData] = useState({
    case: '',
    surgeon: '',
    hospital: '',
    procedureDate: '',
    participant: ''
  });

  const caseInfoFromRedux = useSelector(state => {
    try {
      return state?.caseInfo || {}
    } catch (err) {
      return {}
    }
  });

  // Get pending objects from Redux
  const pendingObjectsFromRedux = useSelector(state => {
    try {
      return state?.pendingObjects || { audioObjects: [], videoSteps: [], tempCaseId: null }
    } catch (err) {
      return { audioObjects: [], videoSteps: [], tempCaseId: null }
    }
  });

  // Get analysis data from Redux (if coming from PromptMaker)
  const analysisFromRedux = useSelector(state => {
    try {
      return state?.analysisResults?.analysisData || null;
    } catch (err) {
      return null;
    }
  });

  // Get source audio file from Redux (uploaded in PromptMaker)
  const sourceAudioFileFromRedux = useSelector(state => {
    try {
      return state?.analysisResults?.sourceAudioFile || null;
    } catch (err) {
      return null;
    }
  });

  // Get source audio files (multiple) from Redux (for bulk analysis)
  const sourceAudioFilesFromRedux = useSelector(state => {
    try {
      return state?.analysisResults?.sourceAudioFiles || null;
    } catch (err) {
      return null;
    }
  });

  // Get bulk analysis flag from Redux
  const isBulkAnalysisFromRedux = useSelector(state => {
    try {
      return state?.analysisResults?.isBulkAnalysis || false;
    } catch (err) {
      return false;
    }
  });

  // Get source content level from URL param (passed from PromptMaker)
  const sourceContentLevelFromUrl = () => {
    if (typeof window !== 'undefined' && router.query.contentLevel) {
      const level = parseInt(router.query.contentLevel, 10);
      console.log(`[HOME-INIT] Reading contentLevel from URL param: ${level}`);
      return isNaN(level) ? 1 : level;
    }
    return 1;
  };
  const sourceContentLevelFromRedux = sourceContentLevelFromUrl();

  // User modal state
  const [userModalOpen, setUserModalOpen] = useState(false);

  // Case submission state
  const [savingCase, setSavingCase] = useState(false);
  const [showCaseOverlay, setShowCaseOverlay] = useState(false);

  // Pre-loaded analysis from PromptMaker (stored separately from result)
  const [preloadedAnalysis, setPreloadedAnalysis] = useState(null);

  // Video upload states
  const [selectedVideoFile, setSelectedVideoFile] = useState(null);
  const [titleDialogOpen, setTitleDialogOpen] = useState(false);
  const [stepTitle, setStepTitle] = useState('');
  const [uploadingAudioObjectId, setUploadingAudioObjectId] = useState(null);
  const [dialogueBoxVideoId, setDialogueBoxVideoId] = useState(null); // Track video from dialogue box for deletion on re-upload
  const [dialogueBoxTranscriptId, setDialogueBoxTranscriptId] = useState(null); // Track transcript from dialogue box for deletion on re-upload
  const [videoSteps, setVideoSteps] = useState([]);
  const [isCreatingStep, setIsCreatingStep] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [audioDragOver, setAudioDragOver] = useState(false);
  const [uploadingStepId, setUploadingStepId] = useState(null);
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [contentLevelModalOpen, setContentLevelModalOpen] = useState(false);
  const [selectedContentLevel, setSelectedContentLevel] = useState(1);

  // Read audio upload status directly from Redux to avoid hook dependency issues
  const audioIsUploading = useSelector(state => {
    if (!uploadingAudioObjectId) return false;
    const processorId = `${uploadingAudioObjectId}|AUDIO`;
    return state?.fileStore?.uploadProcessors?.[processorId]?.isUploading || false;
  });

  // Read video upload status directly from Redux to avoid hook dependency issues
  const videoIsUploading = useSelector(state => {
    if (!uploadingStepId) return false;
    const processorId = `${uploadingStepId}|VIDEO`;
    return state?.fileStore?.uploadProcessors?.[processorId]?.isUploading || false;
  });

  // Fetch video steps from S48 backend (only fetch if caseObjectId exists)
  const videoStepsList = useParentNamespaceList({
    parentId: caseInfoFromRedux?.caseObjectId,
    namespace: caseInfoFromRedux?.caseObjectId ? 'AMO.USER.VFP.CASE.STEP' : null,
    loadMode: !caseInfoFromRedux?.caseObjectId ? 'state' : 'backend' // Only read state if caseObjectId is not available
  });

  // Hook to handle audio file upload (useFiles handles null obId safely)
  const audioFilesHook = useFiles(uploadingAudioObjectId, 'AUDIO');

  // Sync fetched video steps with state
  useEffect(() => {
    if (videoStepsList?.objects && Array.isArray(videoStepsList.objects)) {
      setVideoSteps(videoStepsList.objects);
    }
  }, [videoStepsList?.objects, videoStepsList?.loaded]);

  // Track when analysis completes
  useEffect(() => {
    if (result) {
      // Analysis completed
    }
  }, [result]);

  // Track when case is created
  useEffect(() => {
    if (!caseInfoFromRedux?.caseObjectId) {
      // Reset state when case is cleared (e.g., navigating back from home-vfp)
      try {
        setResult(null);
        setVideoSteps([]);
        setUploadingAudioObjectId(null);
        setUploadingStepId(null);
        setSelectedVideoFile(null);
      } catch (err) {
        // Silently handle state reset errors
      }
    }
  }, [caseInfoFromRedux?.caseObjectId]);

  // Handle when analysis comes from PromptMaker (already analyzed)
  // Store it separately and keep result as null so the case form displays
  useEffect(() => {
    if (analysisFromRedux && !preloadedAnalysis) {
      console.log('📊 Analysis data received from PromptMaker - storing for later submission:', analysisFromRedux);
      setPreloadedAnalysis(analysisFromRedux);
      // DO NOT set result here - we want the case form to display
      // User will fill in case details and upload videos, then submit everything together
    }
  }, [analysisFromRedux, preloadedAnalysis]);

  // Auto-upload source video file as "Main Video" step when case is created (VIDEO FILES ONLY)
  const mainVideoUploadedRef = useRef(false);
  
  // Reset the ref when a new case is created (new tempCaseId)
  useEffect(() => {
    if (caseInfoFromRedux?.tempCaseId) {
      console.log('[AUTO-UPLOAD] New case detected, resetting upload ref for fresh workflow');
      mainVideoUploadedRef.current = false;
    }
  }, [caseInfoFromRedux?.tempCaseId]);
  
  useEffect(() => {
    // DEBUG: Log all conditions
    console.log('[AUTO-UPLOAD-DEBUG]', {
      sourceAudioFilesExists: !!sourceAudioFilesFromRedux,
      sourceAudioFilesLength: sourceAudioFilesFromRedux?.length,
      isBulkAnalysis: isBulkAnalysisFromRedux,
      hasTempCaseId: !!caseInfoFromRedux?.tempCaseId,
      mainVideoUploadedRef: mainVideoUploadedRef.current,
      sourceAudioFileExists: !!sourceAudioFileFromRedux,
    });

    // Handle bulk analysis (multiple videos)
    if (sourceAudioFilesFromRedux && isBulkAnalysisFromRedux && caseInfoFromRedux?.tempCaseId && !mainVideoUploadedRef.current) {
      try {
        console.log('🎬 Auto-uploading bulk source videos - Total videos:', sourceAudioFilesFromRedux.length);
        
        const contentLevel = sourceContentLevelFromRedux || 1;
        console.log(`[WORKFLOW-AUTO] Bulk upload with contentLevel: ${contentLevel}`);
        
        // Create a step for each bulk video
        sourceAudioFilesFromRedux.forEach((videoFile, index) => {
          const videoStepId = generateUUID();
          const videoName = videoFile?.name || `Video ${index + 1}`;
          
          dispatch(addPendingVideoStep({
            id: videoStepId,
            title: videoName,
            stepNumber: index,
            files: [videoFile],
            contentLevel: contentLevel,
            createdAt: new Date().toISOString(),
          }));
          
          console.log(`✅ Bulk video ${index + 1} queued for batch save (ID: ${videoStepId}, Name: ${videoName})`);
        });
        
        mainVideoUploadedRef.current = true;
      } catch (err) {
        console.error('❌ Failed to auto-upload bulk videos:', err);
      }
    }
    // Handle single video analysis
    else if (sourceAudioFileFromRedux && caseInfoFromRedux?.tempCaseId && !mainVideoUploadedRef.current) {
      // Only upload if it's actually a VIDEO file - audio files should NOT be added to video list
      const isActuallyVideo = isVideoFile(sourceAudioFileFromRedux);
      
      if (isActuallyVideo) {
        try {
          console.log('🎬 Auto-uploading source video file as Main Video step');
          
          const videoStepId = generateUUID();
          // Use content level from PromptMaker, defaults to 1 if not set
          const contentLevel = sourceContentLevelFromRedux || 1;
          console.log(`[WORKFLOW-AUTO] Auto-upload with contentLevel: ${contentLevel} (from PromptMaker)`);
          dispatch(addPendingVideoStep({
            id: videoStepId,
            title: 'Main Video',
            stepNumber: 0,
            files: [sourceAudioFileFromRedux],
            contentLevel: contentLevel,
            createdAt: new Date().toISOString(),
          }));
          
          setDialogueBoxVideoId(videoStepId);
          console.log('✅ Main video queued for batch save (ID: ' + videoStepId + ')');
          mainVideoUploadedRef.current = true;
        } catch (err) {
          console.error('❌ Failed to auto-upload main video:', err);
        }
      } else {
        // Audio-only file (MP3, WAV, etc.) - don't add to video list
        console.log('🎤 Audio-only file detected - skipping video list (no video files to add)');
        mainVideoUploadedRef.current = true;
      }
    }
  }, [sourceAudioFileFromRedux, sourceAudioFilesFromRedux, isBulkAnalysisFromRedux, caseInfoFromRedux?.tempCaseId, sourceContentLevelFromRedux, dispatch]);

  // When router is ready and we arrive at home page, clear the case state
  // This handles navigation from editor.js or other pages back to home
  useEffect(() => {
    if (!router.isReady) return;

    if (router.pathname === '/app/home') {
      // Clear case submission state to reset button
      setSavingCase(false);
      setShowCaseOverlay(false);
      // Clear case info from Redux just like home-vfp does
      dispatch(updateCaseField({ field: 'caseObjectId', value: null }));
      dispatch(updateCaseField({ field: 'tempCaseId', value: null }));
      dispatch(updateCaseField({ field: 'saveStatus', value: 'idle' }));
    }
  }, [router.isReady, router.pathname, dispatch]);

  const toggleSection = (index) => {
    setExpandedSections(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  // DEV: Load sample transcript for testing
  const loadSampleTranscript = async () => {
    try {
      const response = await fetch('/sample-transcript.txt');
      const text = await response.text();
      setTranscript(text);
      setAudioFile({ name: 'sample-transcript.txt' });
    } catch (err) {
      console.log('⚠️ Error loading sample transcript:', err);
      setError('Failed to load sample transcript');
    }
  };

  // Validation: Check if case object exists (required before any file uploads)
  const isCaseValid = () => {
    const hasCase = caseInfoFromRedux?.caseObjectId || caseInfoFromRedux?.tempCaseId;
    if (!hasCase) {
      setError('⚠️ Case not created. Please fill in the case details on the left and save them first.');
      return false;
    }
    return true;
  };

  // Helper: Check if file is a video (MP4, WebM, MOV, etc.)
  const isVideoFile = (file) => {
    // Handle both File objects (from PromptMaker) and custom video objects (from ASInput)
    if (!file) return false;
    
    const videoMimes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska'];
    const videoExtensions = ['.mp4', '.webm', '.mov', '.avi', '.mkv'];

    // Get the MIME type - either from .type (File objects) or .blobType (custom video objects)
    const mimeType = file.type || file.blobType || '';
    
    // Get the filename - prefer .name property
    const filename = file.name || '';

    const isMimeVideo = videoMimes.includes(mimeType) || (mimeType && mimeType.startsWith('video/'));
    const isExtVideo = filename && videoExtensions.some(ext => filename.toLowerCase().endsWith(ext));

    return isMimeVideo || isExtVideo;
  };

  // Helper: Create a "Full Video" step when video is uploaded
  const createFullVideoStep = (videoFile) => {
    console.log('🎬 >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>> Creating Full Video step for uploaded video file...');
    try {
      const caseId = caseInfoFromRedux?.caseObjectId || caseInfoFromRedux?.tempCaseId;
      if (!caseId) {
        setError('Case not found. Please ensure a case is selected.');
        return;
      }

      // Generate UUID for this video step
      const videoStepId = generateUUID();

      // DELAYED SAVE: Store full video in pending objects instead of uploading immediately
      console.log('📹 Adding full video to pending objects (no S3 upload yet)...');
      console.log(`[WORKFLOW-3] createFullVideoStep - selectedContentLevel: ${selectedContentLevel} (type: ${typeof selectedContentLevel})`);
      const levelValue = typeof selectedContentLevel === 'number' ? selectedContentLevel : parseInt(selectedContentLevel) || 1;
      console.log(`[WORKFLOW-3] createFullVideoStep - levelValue after conversion: ${levelValue} (type: ${typeof levelValue})`);
      console.log(`[WORKFLOW-3] About to dispatch addPendingVideoStep with contentLevel: ${levelValue}`);
      dispatch(addPendingVideoStep({
        id: videoStepId,
        title: 'Main Video',
        stepNumber: 0,
        files: [videoFile], // Store as array of files
        contentLevel: levelValue,
        createdAt: new Date().toISOString(),
      }));
      console.log(`[WORKFLOW-3] Dispatched addPendingVideoStep with contentLevel: ${levelValue}`);

      // Track this video as coming from the dialogue box (for deletion on re-upload)
      setDialogueBoxVideoId(videoStepId);
      console.log('✅ Full video queued for batch save (ID: ' + videoStepId + ')');
    } catch (err) {
      console.log('⚠️ Error in createFullVideoStep:', err);
      setError(`Error in createFullVideoStep: ${err.message}`);
    }
  };

  // Helper: Sort video steps with "Full Video" always first
  const getSortedVideoSteps = (steps) => {
    if (!steps || steps.length === 0) return steps;

    // Separate Full Video from other steps
    const fullVideoSteps = steps.filter(s => s.title === 'Main Video');
    const otherSteps = steps.filter(s => s.title !== 'Main Video');

    // Sort other steps by stepNumber
    otherSteps.sort((a, b) => (a.stepNumber || 999) - (b.stepNumber || 999));

    // Return Full Video first, then other steps
    return [...fullVideoSteps, ...otherSteps];
  };

  // Handle case submission - creates case object and saves to S48 backend
  const handleCaseSubmit = async () => {
    try {
      setSavingCase(true);
      setShowCaseOverlay(true);
      setError(null);

      // Validate form has data
      if (!caseData.case && !caseData.surgeon && !caseData.hospital && !caseData.procedureDate && !caseData.participant) {
        setError('Please fill in at least some case details');
        setSavingCase(false);
        setShowCaseOverlay(false);
        return;
      }

      // DELAYED SAVE: Generate temporary UUID instead of saving to backend
      const tempCaseId = generateUUID();

      console.log('🎯 Creating draft case with tempCaseId:', tempCaseId);

      // Store in Redux with temp ID
      dispatch(setTempCaseId(tempCaseId));
      dispatch(setPendingTempCaseId(tempCaseId));
      dispatch(setSaveStatus('draft'));

      // Keep local state updated
      dispatch(updateCaseField({ field: 'case', value: caseData.case }));
      dispatch(updateCaseField({ field: 'surgeon', value: caseData.surgeon }));
      dispatch(updateCaseField({ field: 'hospital', value: caseData.hospital }));
      dispatch(updateCaseField({ field: 'procedureDate', value: caseData.procedureDate }));
      dispatch(updateCaseField({ field: 'participant', value: caseData.participant }));

      console.log('✅ Draft case created in store (no backend save yet)');

      // Wait briefly to show overlay
      await new Promise(resolve => setTimeout(resolve, 1500));

      setSavingCase(false);
      setShowCaseOverlay(false);

      // Update Sam to use the post-creation guidance script
      setSamStepKey('afterCaseCreation');
    } catch (err) {
      console.error('Error in handleCaseSubmit:', err);
      setError(err.message || 'Failed to create case');
      setSavingCase(false);
      setShowCaseOverlay(false);
    }
  };

  // Delete previous audio, video, and transcript when re-uploading from dialogue box
  const deletePreviousAudioAndVideoFiles = async () => {
    try {
      // If we have an audio object ID from a previous upload, delete it
      if (uploadingAudioObjectId) {
        console.log('🗑️ Deleting previous audio file:', uploadingAudioObjectId);
        setUploadingAudioObjectId(null);
      }

      // If we have a transcript ID from a previous upload via dialogue box, delete it
      if (dialogueBoxTranscriptId) {
        console.log('🗑️ Deleting previous dialogue box transcript from list:', dialogueBoxTranscriptId);
        // Remove from pending objects Redux state so it doesn't get saved
        dispatch(removePendingAudioObject(dialogueBoxTranscriptId));
        setDialogueBoxTranscriptId(null);
      }

      // If we have a video ID from a previous upload via dialogue box, delete it
      if (dialogueBoxVideoId) {
        console.log('🗑️ Deleting previous dialogue box video from list:', dialogueBoxVideoId);
        // Remove from pending objects Redux state so it doesn't show in the list
        dispatch(removePendingVideoStep(dialogueBoxVideoId));
        setDialogueBoxVideoId(null);
      }
    } catch (err) {
      console.error('⚠️ Error deleting previous audio/video/transcript files:', err);
      // Don't stop the re-upload process if deletion fails
    }
  };

  const handleAudioFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate case object exists
    if (!isCaseValid()) {
      return;
    }

    setAudioFile(file);
    setAudioLoading(true);
    setError(null);

    try {
      // Get the case ID for S3 file path
      const caseId = caseInfoFromRedux?.caseObjectId || caseInfoFromRedux?.tempCaseId;

      // Check if this is a video file
      const isVideo = isVideoFile(file);

      // If video, create the Full Video step first (don't await - dispatch handles it)
      if (isVideo) {
        createFullVideoStep(file);
      }

      const transcribedText = await transcribeAudio(file, caseId);

      // Check if transcription produced empty or insufficient text (poor quality audio)
      if (!transcribedText || transcribedText.trim().length < 10) {
        setAudioLoading(false);
        Swal.fire({
          icon: 'warning',
          title: 'Audio Quality Issue',
          text: 'The file you provided is not sufficient quality to analyse. Please provide a different file?',
          confirmButtonText: 'OK',
          confirmButtonColor: '#3085d6',
        });
        return;
      }

      setTranscript(transcribedText);

      // DELAYED SAVE: Store transcript in pending objects instead of saving to backend
      if (transcribedText && caseInfoFromRedux?.tempCaseId) {
        try {
          console.log('📌 Adding transcript to pending objects...');
          const audioId = addAudioToPendingObjects({
            fileName: file.name,
            transcript: transcribedText,
            transcriptId: null, // Will be assigned during batch save
            s3Key: null // Optional S3 key if file uploaded
          }, caseInfoFromRedux?.case);

          // Track this transcript as coming from the dialogue box (for deletion on re-upload)
          setDialogueBoxTranscriptId(audioId);
          console.log('✅ Transcript added to pending objects (ID: ' + audioId + ')');
        } catch (pendingErr) {
          console.error('⚠️ Warning: Failed to add transcript to pending objects:', pendingErr.message);
          // Still continue - user can retry analysis
        }
      }

      // DEPRECATED: Old direct save (kept for reference, but not used now)
      // Previous logic saved directly to backend - now we wait for Gemini success
      /*
      if (transcribedText) {
        try {
          const savedObj = await saveTranscriptToS48(transcribedText, file.name, caseInfoFromRedux?.caseObjectId, user?.id, caseInfoFromRedux?.case);
          setSavedTranscriptId(savedObj?.obId);
        } catch (saveErr) {
          console.log('⚠️ Warning: Failed to save transcript to backend:', saveErr.message);
        }
      }

      if (!isVideo) {
        try {
          const audioFileResult = await saveAudioFileToS48(file, caseInfoFromRedux?.caseObjectId, user?.id, caseInfoFromRedux?.case);
          setUploadingAudioObjectId(audioFileResult?.obId);
        } catch (audioErr) {
          console.log('⚠️ Warning: Failed to save audio file to backend:', audioErr.message);
        }
      }
      */
    } catch (err) {
      setAudioLoading(false);
      console.log('⚠️ Transcription failed - showing quality alert');
      setError(null);
      // Use setTimeout to ensure React finishes error handling before showing alert
      setTimeout(() => {
        Swal.fire({
          icon: 'warning',
          title: 'Audio Quality Issue',
          text: 'The file you provided is not sufficient quality to analyse. Please provide a different file?',
          confirmButtonText: 'OK',
          confirmButtonColor: '#3085d6',
        });
      }, 0);
    } finally {
      setAudioLoading(false);
    }
  };

  // Handle submission when analysis already came from PromptMaker
  const handleSubmitPreAnalyzedCase = async () => {
    console.log('🚀 Submitting pre-analyzed case with PromptMaker analysis...');
    if (!caseInfoFromRedux?.caseObjectId && !caseInfoFromRedux?.tempCaseId) {
      setError('Please create a case first');
      return;
    }

    // Check if any video steps were uploaded
    const hasBackendVideos = videoSteps && videoSteps.length > 0;
    const hasPendingVideos = pendingObjectsFromRedux?.videoSteps && pendingObjectsFromRedux.videoSteps.length > 0;
    const hasNoVideoSteps = !hasBackendVideos && !hasPendingVideos;
    
    if (hasNoVideoSteps) {
      const confirmed = window.confirm(
        'No video steps have been uploaded or they have been deleted below. Are you sure you want to proceed without uploading any video footage to display?'
      );
      if (!confirmed) {
        return;
      }
    }

    setSavingToBackend(true);
    setLoading(true);
    setError(null);
    // Update Sam to use the submission-in-progress guidance script
    setSamStepKey('afterCaseSubmission');

    try {
      console.log('📊 Submitting pre-analyzed case with analysis from PromptMaker');
      
      // Use preloadedAnalysis that came from PromptMaker
      if (!preloadedAnalysis) {
        setError('No analysis data found');
        return;
      }
      
      const { batchSaveAllObjects, uploadVideoFilesToS3, uploadAudioFilesToS3, saveAnalysisOutputToS48 } = await import('src/services/s48BatchSaveService');
      const currentState = store.getState();
      const caseInfo = currentState.caseInfo;
      const pendingObjects = currentState.pendingObjects;
      
      if (caseInfo?.tempCaseId) {
        console.log('🔄 Starting batch save for pre-analyzed case');
        
        // Batch save case and pending objects
        const batchResult = await batchSaveAllObjects(
          caseInfo.tempCaseId,
          caseInfo, // caseData with case, surgeon, hospital, etc.
          user.id, // userId
          pendingObjects // pending video/audio steps
        );

        const realCaseObjectId = batchResult?.caseObjectId;

        // Upload video files to S3 if any pending video steps exist
        if (pendingObjects?.videoSteps && pendingObjects.videoSteps.length > 0) {
          console.log('🎬 Uploading video files to S3...');
          try {
            const videoUploadResults = await uploadVideoFilesToS3(
              pendingObjects.videoSteps,
              batchResult.videoStepIds
            );
            console.log('✅ Video uploads complete:', videoUploadResults);
          } catch (videoUploadErr) {
            console.error('⚠️ Video upload failed:', videoUploadErr);
            // Continue - don't fail the whole operation if video upload fails
          }
        }

        // Upload audio files to S3 if any pending audio objects exist
        if (pendingObjects?.audioObjects && pendingObjects.audioObjects.length > 0) {
          console.log('🎙️ Uploading audio files to S3...');
          try {
            const audioUploadResults = await uploadAudioFilesToS3(
              pendingObjects.audioObjects,
              batchResult.audioObjectIds
            );
            console.log('✅ Audio uploads complete:', audioUploadResults);
          } catch (audioUploadErr) {
            console.error('⚠️ Audio upload failed:', audioUploadErr);
            // Continue - don't fail the whole operation if audio upload fails
          }
        }

        // Now save the analysis data to the case
        if (realCaseObjectId && preloadedAnalysis) {
          console.log('💾 Saving preloaded analysis to S48...');
          await saveAnalysisOutputToS48(
            preloadedAnalysis,
            realCaseObjectId,
            user.id,
            caseInfo?.case
          );
          console.log('✅ Analysis saved to case');
        }

        await new Promise(resolve => setTimeout(resolve, 3500));
        setSavingToBackend(false);

        if (realCaseObjectId) {
          console.log('✅ Batch save and uploads succeeded! Navigating to home-vfp');
          router.push(`/app/home-vfp?caseId=${realCaseObjectId}`);
        } else {
          setError('Analysis saved but failed to create case object. Please try again.');
        }
      } else {
        setError('No case created. Please save case details first.');
      }
    } catch (err) {
      console.error('❌ Error submitting pre-analyzed case:', err);
      setError(`Failed to save case: ${err.message}`);
    } finally {
      setSavingToBackend(false);
      setLoading(false);
    }
  };

  const handleButtonClick = async () => {
    if (!transcript) return;

    // Check if any video steps were uploaded (either backend or pending)
    const hasBackendVideos = videoSteps && videoSteps.length > 0;
    const hasPendingVideos = pendingObjectsFromRedux?.videoSteps && pendingObjectsFromRedux.videoSteps.length > 0;
    const hasNoVideoSteps = !hasBackendVideos && !hasPendingVideos;
    if (hasNoVideoSteps) {
      const confirmed = window.confirm(
        'No video steps have been uploaded or they have been deleted below. Are you sure you want to proceed without uploading any video footage to display?'
      );
      if (!confirmed) {
        return;
      }
    }

    const analysisStartTime = performance.now();

    setLoading(true);
    setError(null);
    try {
      const analysisResult = await analyzeTranscriptWithGemini(transcript, caseInfoFromRedux?.caseObjectId, user.id, caseInfoFromRedux?.case);

      // Handle both new format (with caseObjectId) and legacy format (just analysis)
      let analysis = analysisResult?.analysis || analysisResult;
      let realCaseObjectId = analysisResult?.caseObjectId || caseInfoFromRedux?.caseObjectId;

      setResult(analysis);

      // DEPRECATED: MCQ and Quickfire are now saved in geminiService after batch save
      // This ensures they're parented to the real caseObjectId
      // Old code that saved them here with tempCaseId has been removed

      setSavingToBackend(true);

      // Dispatch analysis data to Redux store
      dispatch(setAnalysisData(analysis));

      // Keep saving overlay visible while backend operations complete
      await new Promise(resolve => setTimeout(resolve, 3500));
      setSavingToBackend(false);

      // Navigate to home-vfp.js with real caseId query parameter
      console.log('🔍 Checking for caseObjectId:', { realCaseObjectId, tempCaseId: caseInfoFromRedux?.tempCaseId });

      if (realCaseObjectId) {
        console.log('✅ Navigating to home-vfp with caseId:', realCaseObjectId);
        router.push(`/app/home-vfp?caseId=${realCaseObjectId}`);
      } else {
        console.error('❌ No caseObjectId available after analysis. Expected from batch save.');
        console.error('Analysis result:', analysisResult);
        setError('Analysis completed but failed to create case. Please try again.');
      }
    } catch (err) {
      setError(err.message);
      setSavingToBackend(false);
    } finally {
      setLoading(false);
    }
  };

  // Video upload handlers
  const handleVideoFileSelect = (file) => {
    // Validate case object exists
    if (!isCaseValid()) {
      return;
    }

    if (file && (file.type.includes('video') || file.type.includes('audio'))) {
      setSelectedVideoFile(file);
      // Open consent modal before allowing title dialog
      setConsentModalOpen(true);
    } else {
      setError('Please select a valid video or audio file (MP4, WebM, MP3, WAV, etc.)');
    }
  };

  const handleConsentModalConfirm = () => {
    // User has confirmed all consent items - show content level selector
    setConsentModalOpen(false);
    setContentLevelModalOpen(true);
  };

  const handleConsentModalCancel = () => {
    // User declined consent - reset video file and close modal
    setConsentModalOpen(false);
    setSelectedVideoFile(null);
  };

  const handleContentLevelConfirm = () => {
    // User has selected content level - proceed to title dialog
    console.log(`[WORKFLOW-2] handleContentLevelConfirm called`);
    console.log(`[WORKFLOW-2] selectedContentLevel at confirm: ${selectedContentLevel} (type: ${typeof selectedContentLevel})`);
    setContentLevelModalOpen(false);
    setTitleDialogOpen(true);
  };

  const handleContentLevelCancel = () => {
    // User cancelled content level selection - reset
    setContentLevelModalOpen(false);
    setSelectedVideoFile(null);
    setSelectedContentLevel(1);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleVideoFileSelect(file);
    }
  };

  const handleVideoInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleVideoFileSelect(file);
    }
  };

  // Audio upload handlers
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
    if (file && (file.type.includes('audio') || file.type.includes('video'))) {
      // Trigger the same flow as file input change
      const syntheticEvent = {
        target: {
          files: [file]
        }
      };
      handleAudioFileChange(syntheticEvent);
    } else {
      setError('Please select a valid audio or video file (MP3, WAV, M4A, MP4, WebM, etc.)');
    }
  };

  const handleTitleDialogConfirm = async () => {
    if (!stepTitle.trim() || !selectedVideoFile) return;

    try {
      setIsCreatingStep(true);
      const caseId = caseInfoFromRedux?.caseObjectId || caseInfoFromRedux?.tempCaseId;
      if (!caseId) {
        setError('Case not found. Please ensure a case is selected.');
        setTitleDialogOpen(false);
        setIsCreatingStep(false);
        return;
      }

      // DELAYED SAVE: Store video in pending objects instead of uploading immediately
      const pendingVideoSteps = pendingObjectsFromRedux?.videoSteps || [];
      const nextStepNum = pendingVideoSteps.length + 1;

      console.log(`[WORKFLOW-4] handleTitleDialogConfirm - selectedContentLevel: ${selectedContentLevel} (type: ${typeof selectedContentLevel})`);
      const levelValue = typeof selectedContentLevel === 'number' ? selectedContentLevel : parseInt(selectedContentLevel) || 1;
      console.log(`[WORKFLOW-4] handleTitleDialogConfirm - levelValue after conversion: ${levelValue} (type: ${typeof levelValue})`);
      console.log(`[WORKFLOW-4] About to dispatch addPendingVideoStep with contentLevel: ${levelValue}`);
      dispatch(addPendingVideoStep({
        id: generateUUID(),
        title: stepTitle,
        stepNumber: nextStepNum,
        files: [selectedVideoFile], // Store as array of files
        contentLevel: levelValue,
        createdAt: new Date().toISOString(),
      }));
      console.log(`[WORKFLOW-4] Dispatched addPendingVideoStep with contentLevel: ${levelValue}`);

      // Reset dialog states
      setTitleDialogOpen(false);
      setStepTitle('');
      setSelectedVideoFile(null);
      setIsCreatingStep(false);
    } catch (err) {
      setError(`Failed to queue video step: ${err.message}`);
      console.log('⚠️ Error queuing video step:', err);
      setTitleDialogOpen(false);
      setIsCreatingStep(false);
      setSelectedVideoFile(null);
    }
  };

  // DEPRECATED: Old immediate S3 upload - now using delayed save with batch upload
  // Files are stored in pending objects and uploaded after Gemini analysis succeeds
  // const stepFilesHook = useFiles(uploadingStepId, 'VIDEO');
  // useEffect(() => {
  //   if (uploadingStepId && selectedVideoFile) {
  //     stepFilesHook.refresh();
  //     stepFilesHook.uploadFiles([selectedVideoFile]);
  //     setSelectedVideoFile(null);
  //   }
  // }, [uploadingStepId, selectedVideoFile]);
  // useEffect(() => {
  //   if (uploadingStepId && !videoIsUploading) {
  //     const timer = setTimeout(() => {
  //       setUploadingStepId(null);
  //       if (videoStepsList?.reload) {
  //         videoStepsList.reload();
  //       }
  //     }, 500);
  //     return () => clearTimeout(timer);
  //   }
  // }, [uploadingStepId, videoIsUploading, videoStepsList]);

  // DISABLED: Audio files are now uploaded during batch save (after Gemini analysis)
  // This useEffect was used for old direct-upload flow - no longer needed
  // useEffect(() => {
  //   if (uploadingAudioObjectId && audioFile) {
  //     // Refresh first to initialize the file list in state
  //     audioFilesHook.refresh();
  //     // Then upload the file
  //     audioFilesHook.uploadFiles([audioFile]);
  //   }
  // }, [uploadingAudioObjectId, audioFile]);

  // Monitor audio upload completion - read status from Redux
  useEffect(() => {
    if (uploadingAudioObjectId && !audioIsUploading) {
      // Wait a moment for state to settle, then clear
      const timer = setTimeout(() => {
        setUploadingAudioObjectId(null);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [uploadingAudioObjectId, audioIsUploading]);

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
        position: 'relative',
      }}
    >
      {/* Sam guide on home page using the final teaching-case script */}
      <SamGuide fixedStepKey={samStepKey} />
      {/* Role-based redirect guard */}
      {user ? <RoleRedirect user={user} authLoading={authLoading} /> : null}
      {/* Case Creation Overlay - Shows while case is being generated */}
      {showCaseOverlay && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10000,
            gap: '2rem',
          }}
        >
          {/* Spinner */}
          <div
            style={{
              width: '60px',
              height: '60px',
              border: '4px solid rgba(255, 255, 255, 0.3)',
              borderTop: '4px solid white',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
            }}
          />

          {/* Text */}
          <div style={{ textAlign: 'center', color: 'white' }}>
            <p style={{ fontSize: '1.2rem', fontWeight: '600', margin: '0 0 0.5rem 0' }}>
              Creating Case
            </p>
            <p style={{ fontSize: '0.95rem', margin: 0, opacity: 0.8 }}>
              Please wait while the case is being generated...
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <VFPHeader
        user={user}
        onProfileClick={() => setUserModalOpen(true)}
        onLogout={() => logout()}
        onCasesClick={() => setCasesSidebarOpen(true)}
        variant="simple"
      />

      {/* Cases Sidebar */}
      {user && (
        <CasesSidebar
          userId={user.id}
          open={casesSidebarOpen}
          onClose={() => setCasesSidebarOpen(false)}
        />
      )}

      {/* Content */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          flex: 1,
          padding: '2rem',
        }}
      >
        {/* Show authentication UI if user is not logged in */}
        {authLoading ? (
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                width: '60px',
                height: '60px',
                border: '4px solid rgba(0, 0, 0, 0.1)',
                borderTop: '4px solid #2563eb',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                margin: '0 auto',
              }}
            />
            <p style={{ marginTop: '1rem', color: '#64748b' }}>Loading...</p>
          </div>
        ) : !user ? (
          <div style={{ maxWidth: '500px', width: '100%' }}>
            {/* Auth Header */}
            <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 2 }}>
                <Icon icon="mdi:school" style={{ fontSize: '3rem', color: '#2563eb', marginRight: '1rem' }} />
                <h1 style={{ color: '#1e293b', margin: 0, fontSize: '2rem' }}>AMODISC Virtual Fellowship Programme</h1>
              </Box>
              <p style={{ color: '#64748b', fontSize: '1.1rem', marginTop: '0.5rem' }}>Sign in or create an account to get started</p>
            </div>

            {/* Auth Cards Container */}
            <div style={{
              backgroundColor: 'white',
              borderRadius: '1.5rem',
              boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
              overflow: 'hidden',
            }}>
              {/* Tabs */}
              <Box sx={{
                borderBottom: '1px solid #e2e8f0',
                display: 'flex'
              }}>
                <button
                  onClick={() => setAuthTab(0)}
                  style={{
                    flex: 1,
                    padding: '1rem',
                    border: 'none',
                    backgroundColor: authTab === 0 ? '#2563eb' : '#f8fafc',
                    color: authTab === 0 ? '#fff' : '#64748b',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    fontWeight: '600',
                    transition: 'all 0.3s ease',
                  }}
                >
                  <Icon icon="mdi:login" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                  Sign In
                </button>
                <button
                  onClick={() => setAuthTab(1)}
                  style={{
                    flex: 1,
                    padding: '1rem',
                    border: 'none',
                    backgroundColor: authTab === 1 ? '#2563eb' : '#f8fafc',
                    color: authTab === 1 ? '#fff' : '#64748b',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    fontWeight: '600',
                    transition: 'all 0.3s ease',
                  }}
                >
                  <Icon icon="mdi:account-plus" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                  Sign Up
                </button>
              </Box>

              {/* Auth Content */}
              <div style={{ padding: '2rem' }}>
                {authTab === 0 ? (
                  <S48Login
                    sx={{ mt: 2 }}
                    strings={{ title: 'Sign In', submitLabel: 'Login' }}
                    successRedirect="/app/home"
                    signupPath="/signup"
                    signupText="sign up"
                    forgotPath="/forgotpassword"
                    forgotText="Forgotten password?"
                    loginButtonStyle={{ backgroundColor: brandColours.lightColour || '#2563eb', color: '#fff' }}
                    minorButtonStyle={{ color: brandColours.alertColour || '#dc2626' }}
                  />
                ) : (
                  <S48SignUp
                    successRedirect="/app/home"
                    loginPath="/login"
                    loginText="Sign in"
                    loginButtonStyle={{ backgroundColor: brandColours.lightColour || '#2563eb', color: '#fff' }}
                    minorButtonStyle={{ color: brandColours.alertColour || '#dc2626' }}
                    sx={{ mt: 2 }}
                  />
                )}
              </div>
            </div>

            {/* Footer Info */}
            <div style={{ textAlign: 'center', marginTop: '2rem' }}>
              <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
                <Icon icon="mdi:shield-check" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                Your data is secure and encrypted
              </p>
            </div>
          </div>
        ) : (
          // Main Application UI - shown after authentication
          <div style={{ width: '100%' }}>
            {/* Loading Overlay - Shows during analysis and rendering */}
            {loading && (
              <div
                style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: 'rgba(0, 0, 0, 0.5)',
                  backdropFilter: 'blur(4px)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  zIndex: 9999,
                  gap: '2rem',
                }}
              >
                {/* Spinner */}
                <div
                  style={{
                    width: '60px',
                    height: '60px',
                    border: '4px solid rgba(255, 255, 255, 0.3)',
                    borderTop: '4px solid white',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                  }}
                />

                {/* Text */}
                <div style={{ textAlign: 'center', color: 'white' }}>
                  <p style={{ fontSize: '1.2rem', fontWeight: '600', margin: '0 0 0.5rem 0' }}>
                    Processing Analysis
                  </p>
                  <p style={{ fontSize: '0.95rem', margin: 0, opacity: 0.8 }}>
                    Please wait while we analyze the transcript...
                  </p>
                </div>
              </div>
            )}

            {/* Upload Progress Overlay - Shows during file uploads */}
            <UploadProgressOverlay />

            {/* Database Saving Overlay - Shows while backend saves complete */}
            {savingToBackend && (
              <div
                style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: 'rgba(0, 0, 0, 0.5)',
                  backdropFilter: 'blur(4px)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  zIndex: 9999,
                  gap: '2rem',
                }}
              >
                {/* Spinner */}
                <div
                  style={{
                    width: '60px',
                    height: '60px',
                    border: '4px solid rgba(255, 255, 255, 0.3)',
                    borderTop: '4px solid #10b981',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                  }}
                />

                {/* Text */}
                <div style={{ textAlign: 'center', color: 'white' }}>
                  <p style={{ fontSize: '1.2rem', fontWeight: '600', margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    <Icon icon="mdi:cup-hot" style={{ fontSize: '1.4rem' }} />
                    Uploading your videos for your case
                  </p>
                  <p style={{ fontSize: '0.95rem', margin: 0, opacity: 0.8 }}>
                    Please make yourself a cup of tea while we save the results...
                  </p>
                </div>
              </div>
            )}

            <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        .two-column-layout {
          display: flex;
          flex-direction: row;
          gap: 2rem;
          width: 100%;
          margin-bottom: 2rem;
        }
        
        @media (max-width: 767px) {
          .two-column-layout {
            flex-direction: column;
          }
        }
      `}</style>
            {!result ? (
              <div style={{ maxWidth: '1400px', width: '100%', display: 'flex', flexDirection: 'column', margin: '0 auto' }}>
                {/* DEV: Load sample transcript button - Fixed position, out of the way */}
                {/* {!transcript && !audioLoading && (
            <button
              onClick={loadSampleTranscript}
              disabled={audioLoading || loading}
              style={{
                position: 'fixed',
                top: '120px',
                left: '20px',
                padding: '0.75rem 1rem',
                backgroundColor: audioLoading || loading ? '#d8b4fe' : '#a855f7',
                color: 'white',
                border: 'none',
                borderRadius: '0.5rem',
                fontSize: '0.85rem',
                cursor: (audioLoading || loading) ? 'not-allowed' : 'pointer',
                fontWeight: '600',
                zIndex: 100,
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                opacity: (audioLoading || loading) ? 0.6 : 1,
              }}
              title="DEV: Load pre-existing transcript for faster testing"
            >
              Load Sample (DEV)
            </button>
          )} */}

                {/* Header */}
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                  <h1 style={{ color: '#1e293b', marginBottom: '0.5rem', fontSize: '2rem' }}>Surgical Procedure Studio</h1>
                  <p style={{ color: '#64748b', fontSize: '1.1rem' }}>Upload your surgical audio recording for transcription and analysis</p>
                </div>

                {/* Error message */}
                {error && (
                  <div
                    style={{
                      backgroundColor: '#fee2e2',
                      border: '1px solid #fca5a5',
                      color: '#991b1b',
                      padding: '1rem',
                      borderRadius: '0.5rem',
                      marginBottom: '2rem',
                    }}
                  >
                    <strong>Error:</strong> {error}
                  </div>
                )}

                {/* Two Column Layout */}
                <div className="two-column-layout">
                  {/* Case Information Form */}
                  <Tooltip title="Enter case details here before uploading an audio or video file for analysis" placement="bottom">
                    <div
                      style={{
                        flex: 1,
                        backgroundColor: 'white',
                        borderRadius: '1.5rem',
                        padding: '3rem',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <Icon icon="mdi:file-document" style={{ fontSize: '2rem', color: '#2563eb', marginRight: '0.75rem' }} />
                        <h2 style={{ color: '#1e293b', margin: 0, fontSize: '1.3rem' }}>Case Information</h2>
                      </div>
                      <p style={{ color: '#64748b', marginBottom: '2rem', lineHeight: '1.6' }}>
                        Enter the case details before uploading the audio file
                      </p>

                      {/* Form Grid */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                        {/* Case */}
                        <div>
                          <label style={{ display: 'block', color: '#1e293b', fontWeight: '600', marginBottom: '0.5rem', fontSize: '0.95rem' }}>
                            <Icon icon="mdi:medical-bag" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                            Case <span style={{ color: '#ef4444' }}>*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="e.g., Medial Subvastus Approach"
                            value={caseData.case}
                            onChange={(e) => {
                              const value = e.target.value;
                              setCaseData(prev => ({ ...prev, case: value }));
                              dispatch(updateCaseField({ field: 'case', value }));
                            }}
                            required
                            style={{
                              width: '100%',
                              padding: '0.75rem',
                              border: '1px solid #cbd5e1',
                              borderRadius: '0.5rem',
                              fontSize: '0.95rem',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>

                        {/* Surgeon */}
                        <div>
                          <label style={{ display: 'block', color: '#1e293b', fontWeight: '600', marginBottom: '0.5rem', fontSize: '0.95rem' }}>
                            <Icon icon="mdi:account-tie" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                            Tutor
                          </label>
                          <input
                            type="text"
                            placeholder="e.g., Mr. Ivor Hammer"
                            value={caseData.surgeon}
                            onChange={(e) => {
                              const value = e.target.value;
                              setCaseData(prev => ({ ...prev, surgeon: value }));
                              dispatch(updateCaseField({ field: 'surgeon', value }));
                            }}
                            style={{
                              width: '100%',
                              padding: '0.75rem',
                              border: '1px solid #cbd5e1',
                              borderRadius: '0.5rem',
                              fontSize: '0.95rem',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>

                        {/* Hospital */}
                        <div>
                          <label style={{ display: 'block', color: '#1e293b', fontWeight: '600', marginBottom: '0.5rem', fontSize: '0.95rem' }}>
                            <Icon icon="mdi:hospital-box" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                            Hospital
                          </label>
                          <input
                            type="text"
                            placeholder="e.g., St. Elsewhere Hospital"
                            value={caseData.hospital}
                            onChange={(e) => {
                              const value = e.target.value;
                              setCaseData(prev => ({ ...prev, hospital: value }));
                              dispatch(updateCaseField({ field: 'hospital', value }));
                            }}
                            style={{
                              width: '100%',
                              padding: '0.75rem',
                              border: '1px solid #cbd5e1',
                              borderRadius: '0.5rem',
                              fontSize: '0.95rem',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>

                        {/* Procedure Date */}
                        <div>
                          <label style={{ display: 'block', color: '#1e293b', fontWeight: '600', marginBottom: '0.5rem', fontSize: '0.95rem' }}>
                            <Icon icon="mdi:calendar" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                            Procedure Date
                          </label>
                          <input
                            type="date"
                            value={caseData.procedureDate}
                            onChange={(e) => {
                              const value = e.target.value;
                              setCaseData(prev => ({ ...prev, procedureDate: value }));
                              dispatch(updateCaseField({ field: 'procedureDate', value }));
                            }}
                            style={{
                              width: '100%',
                              padding: '0.75rem',
                              border: '1px solid #cbd5e1',
                              borderRadius: '0.5rem',
                              fontSize: '0.95rem',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>

                        {/* Participant */}
                        <div>
                          <label style={{ display: 'block', color: '#1e293b', fontWeight: '600', marginBottom: '0.5rem', fontSize: '0.95rem' }}>
                            <Icon icon="mdi:account-multiple" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                            Participant
                          </label>
                          <input
                            type="text"
                            placeholder="e.g., Resident trainee, Observer, Name etc."
                            value={caseData.participant}
                            onChange={(e) => {
                              const value = e.target.value;
                              setCaseData(prev => ({ ...prev, participant: value }));
                              dispatch(updateCaseField({ field: 'participant', value }));
                            }}
                            style={{
                              width: '100%',
                              padding: '0.75rem',
                              border: '1px solid #cbd5e1',
                              borderRadius: '0.5rem',
                              fontSize: '0.95rem',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>
                      </div>

                      {/* Submit Button */}
                      <button
                        onClick={handleCaseSubmit}
                        disabled={savingCase || !!caseInfoFromRedux?.caseObjectId || audioLoading || loading}
                        style={{
                          width: '100%',
                          padding: '1rem',
                          backgroundColor: caseInfoFromRedux?.caseObjectId ? '#10b981' : (savingCase || audioLoading || loading ? '#9ca3af' : '#2563eb'),
                          color: 'white',
                          border: 'none',
                          borderRadius: '0.5rem',
                          fontSize: '1rem',
                          fontWeight: '600',
                          cursor: (caseInfoFromRedux?.caseObjectId || savingCase || audioLoading || loading) ? 'not-allowed' : 'pointer',
                          opacity: (savingCase || audioLoading || loading) ? 0.7 : 1,
                          transition: 'all 0.3s ease',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.5rem',
                          opacity: caseInfoFromRedux?.caseObjectId ? 0.8 : 1,
                        }}
                      >
                        {caseInfoFromRedux?.caseObjectId ? (
                          <>
                            <Icon icon="mdi:check-circle" style={{ fontSize: '1.1rem' }} />
                            Case Created
                          </>
                        ) : savingCase ? (
                          <>
                            <Icon icon="mdi:loading" style={{ fontSize: '1.1rem', animation: 'spin 1s linear infinite' }} />
                            Creating Case...
                          </>
                        ) : (
                          <>
                            <Icon icon="mdi:check" style={{ fontSize: '1.1rem' }} />
                            Create Case
                          </>
                        )}
                      </button>

                      {/* Case Status Message */}
                      {(caseInfoFromRedux?.tempCaseId || caseInfoFromRedux?.caseObjectId) && (
                        <div style={{
                          marginTop: '1rem',
                          padding: '0.75rem',
                          backgroundColor: '#ecfdf5',
                          border: '1px solid #86efac',
                          borderRadius: '0.5rem',
                          color: '#166534',
                          fontSize: '0.9rem',
                          fontWeight: '500'
                        }}>
                          <Icon icon="mdi:check-circle" style={{ verticalAlign: 'middle', marginRight: '0.5rem', color: '#16a34a' }} />
                          {caseInfoFromRedux?.caseObjectId ? 'Case object created!' : 'Draft case created!'} Audio & video uploads now unlocked.
                        </div>
                      )}
                    </div>
                  </Tooltip>
                  {/* Upload Audio File + Video Steps Container */}
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    {/* Upload Audio Box */}
                    <div
                      style={{
                        backgroundColor: 'white',
                        borderRadius: '1.5rem',
                        padding: '3rem',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
                        minHeight: '280px',
                        display: 'flex',
                        flexDirection: 'column',
                        opacity: !(caseInfoFromRedux?.tempCaseId || caseInfoFromRedux?.caseObjectId) ? 0.6 : 1,
                        pointerEvents: !(caseInfoFromRedux?.tempCaseId || caseInfoFromRedux?.caseObjectId) ? 'none' : 'auto',
                      }}
                    >
                      {/* Show different content based on whether analysis is pre-loaded */}
                      {preloadedAnalysis ? (
                        <>
                          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <Icon icon="mdi:check-circle" style={{ fontSize: '2rem', color: '#10b981', marginRight: '0.75rem' }} />
                            <h2 style={{ color: '#1e293b', margin: 0, fontSize: '1.3rem' }}>Surgical Dialogue Analysis Complete</h2>
                          </div>
                          <div style={{
                            backgroundColor: '#ecfdf5',
                            border: '1px solid #86efac',
                            borderRadius: '1rem',
                            padding: '1rem',
                            marginBottom: '1.5rem',
                            color: '#166534',
                          }}>
                            <Icon icon="mdi:information" style={{ verticalAlign: 'middle', marginRight: '0.5rem', color: '#16a34a' }} />
                            <strong>Analysis Ready:</strong> Your surgical dialogue has been analyzed and is ready for case creation. Add additional videos below if needed.
                          </div>
                        </>
                      ) : (
                        <>
                          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <Icon icon="mdi:microphone" style={{ fontSize: '2rem', color: '#059669', marginRight: '0.75rem' }} />
                            <h2 style={{ color: '#1e293b', margin: 0, fontSize: '1.3rem' }}>Upload Surgical Dialogue File</h2>
                          </div>
                          {!(caseInfoFromRedux?.tempCaseId || caseInfoFromRedux?.caseObjectId) ? (
                            <div style={{
                              flex: 1,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexDirection: 'column'
                            }}>
                              <Icon icon="mdi:lock-outline" style={{ fontSize: '2.5rem', color: '#94a3b8', marginBottom: '0.75rem' }} />
                              <p style={{ color: '#64748b', textAlign: 'center', fontWeight: '600' }}>
                                Case not created yet
                              </p>
                              <p style={{ color: '#94a3b8', textAlign: 'center', fontSize: '0.9rem' }}>
                                Fill in the case details on the left and save them first
                              </p>
                            </div>
                          ) : (
                            <>
                              <p style={{ color: '#64748b', marginBottom: '2rem', lineHeight: '1.6' }}>
                                Upload a video MP4, or an audio MP3 directly. The audio will be extracted and transcribed with speaker identification and analysed.
                              </p>

                              {/* File Upload Input or Transcribing Notification */}
                              {audioLoading ? (
                                // Transcribing Notification - Replaces upload box
                                <div
                                  style={{
                                    flex: 1,
                                    border: '2px dashed #cbd5e1',
                                    borderRadius: '1rem',
                                    padding: '1.5rem 1rem',
                                    textAlign: 'center',
                                    backgroundColor: '#f0f9ff',
                                    marginBottom: '1.5rem',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <div style={{
                                width: '40px',
                                height: '40px',
                                border: '4px solid rgba(37, 99, 235, 0.2)',
                                borderTop: '4px solid #2563eb',
                                borderRadius: '50%',
                                animation: 'spin 1s linear infinite',
                                marginBottom: '0.5rem',
                              }} />
                              <p style={{ color: '#2563eb', fontWeight: 'bold', marginBottom: '0.25rem', fontSize: '0.95rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                                <Icon icon="mdi:microphone" style={{ fontSize: '1rem' }} />
                                Transcribing audio with speaker identification...
                              </p>
                              <p style={{ color: '#64748b', fontSize: '0.8rem', margin: 0 }}>This may take a few moments...</p>
                            </div>
                          ) : (
                            <div
                              style={{
                                flex: 1,
                                border: audioDragOver ? '2px solid #059669' : '2px dashed #cbd5e1',
                                borderRadius: '1rem',
                                padding: '1.5rem 1rem',
                                textAlign: 'center',
                                backgroundColor: audioDragOver ? '#ecfdf5' : '#f8fafc',
                                marginBottom: '1.5rem',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: audioLoading ? 'wait' : 'pointer',
                                transition: 'all 0.3s ease',
                              }}
                              onDragOver={!audioLoading ? handleAudioDragOver : undefined}
                              onDragLeave={!audioLoading ? handleAudioDragLeave : undefined}
                              onDrop={!audioLoading ? handleAudioDrop : undefined}
                            >
                              <input
                                type="file"
                                accept="audio/*,video/mp4,video/webm,video/quicktime"
                                onChange={handleAudioFileChange}
                                disabled={audioLoading}
                                style={{ display: 'none' }}
                                id="audio-upload"
                              />
                              <label
                                htmlFor="audio-upload"
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  cursor: audioLoading ? 'not-allowed' : 'pointer',
                                  opacity: audioLoading ? 0.6 : 1,
                                  width: '100%',
                                }}
                              >
                                <Icon icon="mdi:cloud-upload" style={{ fontSize: '2.5rem', color: '#64748b', marginBottom: '0.75rem' }} />
                                <p style={{ color: '#475569', margin: '0.25rem 0', fontWeight: '600', fontSize: '1rem' }}>
                                  {audioFile ? audioFile.name : 'Click to upload or drag and drop'}
                                </p>
                                <p style={{ color: '#94a3b8', margin: '0.25rem 0', fontSize: '0.85rem' }}>
                                  MP4, MP3, WAV, M4A, or other video/audio formats
                                </p>
                              </label>
                            </div>
                          )}

                          {/* Transcript saved confirmation */}
                          {savedTranscriptId && !audioLoading && (
                            <div style={{
                              backgroundColor: '#ecfdf5',
                              border: '1px solid #86efac',
                              borderRadius: '0.5rem',
                              padding: '1rem',
                              marginBottom: '1.5rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.75rem',
                              zIndex: 100,
                            }}>
                              {/* <Icon icon="mdi:check-circle" style={{ color: '#16a34a', fontSize: '1.5rem' }} /> */}
                              <div style={{ zIndex: 100 }}>
                                <p style={{ color: '#166534', margin: 0, fontWeight: 'bold', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                  <Icon icon="mdi:check-circle" style={{ fontSize: '1rem', color: '#16a34a' }} />
                                  Transcript saved to backend
                                </p>
                                <p style={{ color: '#15803d', margin: '0.25rem 0', fontSize: '0.85rem' }}>
                                  ID: {savedTranscriptId}
                                </p>
                              </div>
                            </div>
                          )}

                          {/* Action Buttons - Post Transcription */}
                          {transcript && !audioLoading && (
                            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                              <button
                                onClick={async () => {
                                  // Delete previous audio and video files before clearing state
                                  await deletePreviousAudioAndVideoFiles();

                                  // Clear the UI state
                                  setTranscript(null);
                                  setAudioFile(null);
                                  setSavedTranscriptId(null);
                                }}
                                style={{
                                  flex: result ? '1 1 calc(33.333% - 0.67rem)' : 1,
                                  padding: '1rem',
                                  backgroundColor: '#f3f4f6',
                                  color: '#374151',
                                  border: '1px solid #d1d5db',
                                  borderRadius: '0.5rem',
                                  fontSize: '1rem',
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
                              <button
                                onClick={handleButtonClick}
                                disabled={loading || audioLoading || savingToBackend}
                                style={{
                                  flex: result ? '1 1 calc(33.333% - 0.67rem)' : 1,
                                  padding: '1rem',
                                  backgroundColor: (loading || audioLoading || savingToBackend) ? '#9ca3af' : '#2563eb',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '0.5rem',
                                  fontSize: '1rem',
                                  cursor: (loading || audioLoading || savingToBackend) ? 'not-allowed' : 'pointer',
                                  fontWeight: '600',
                                  transition: 'all 0.3s ease',
                                  opacity: (loading || audioLoading || savingToBackend) ? 0.7 : 1,
                                }}
                              >
                                {loading || savingToBackend ? (
                                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                                    <Icon icon="mdi:loading" style={{ fontSize: '1.1rem', animation: 'spin 1s linear infinite' }} />
                                    {savingToBackend ? 'Saving...' : 'Analysing...'}
                                  </span>
                                ) : (
                                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                                    <Icon icon="mdi:chart-box" style={{ fontSize: '1.1rem' }} />
                                    Analyse Transcript
                                  </span>
                                )}
                              </button>
                              {result && (
                                <button
                                  onClick={() => {
                                    // Check if any video steps were uploaded (either backend or pending)
                                    const hasBackendVideos = videoSteps && videoSteps.length > 0;
                                    const hasPendingVideos = pendingObjectsFromRedux?.videoSteps && pendingObjectsFromRedux.videoSteps.length > 0;
                                    const hasNoVideoSteps = !hasBackendVideos && !hasPendingVideos;
                                    if (hasNoVideoSteps) {
                                      const confirmed = window.confirm(
                                        'No video steps have been uploaded or they have been deleted below. Are you sure you want to proceed without uploading any video footage to display?'
                                      );
                                      if (confirmed && caseInfoFromRedux?.caseObjectId) {
                                        router.push(`/app/home-vfp?caseId=${caseInfoFromRedux.caseObjectId}`);
                                      }
                                    } else if (caseInfoFromRedux?.caseObjectId) {
                                      router.push(`/app/home-vfp?caseId=${caseInfoFromRedux.caseObjectId}`);
                                    }
                                  }}
                                  disabled={audioLoading || loading}
                                  style={{
                                    flex: '1 1 calc(33.333% - 0.67rem)',
                                    padding: '1rem',
                                    backgroundColor: (audioLoading || loading) ? '#9ca3af' : '#10b981',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '0.5rem',
                                    fontSize: '1rem',
                                    cursor: (audioLoading || loading) ? 'not-allowed' : 'pointer',
                                    fontWeight: '600',
                                    transition: 'all 0.3s ease',
                                    opacity: (audioLoading || loading) ? 0.7 : 1,
                                  }}
                                  onMouseEnter={(e) => { if (!audioLoading && !loading) e.target.style.backgroundColor = '#059669'; }}
                                  onMouseLeave={(e) => { if (!audioLoading && !loading) e.target.style.backgroundColor = '#10b981'; }}
                                >
                                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                                    <Icon icon="mdi:view-dashboard" style={{ fontSize: '1.1rem' }} />
                                    View Analysis Results
                                  </span>
                                </button>
                              )}
                            </div>
                          )}
                            </>
                          )}
                        </>
                      )}

                      {/* Button for pre-analyzed case from PromptMaker */}
                      {preloadedAnalysis && caseInfoFromRedux?.tempCaseId && (
                        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                          <button
                            onClick={handleSubmitPreAnalyzedCase}
                            disabled={loading || savingToBackend}
                            style={{
                              flex: 1,
                              padding: '1rem',
                              backgroundColor: (loading || savingToBackend) ? '#9ca3af' : '#10b981',
                              color: 'white',
                              border: 'none',
                              borderRadius: '0.5rem',
                              fontSize: '1rem',
                              fontWeight: '600',
                              cursor: (loading || savingToBackend) ? 'not-allowed' : 'pointer',
                              transition: 'all 0.3s ease',
                              opacity: (loading || savingToBackend) ? 0.7 : 1,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '0.5rem',
                            }}
                            onMouseEnter={(e) => { if (!loading && !savingToBackend) e.currentTarget.style.backgroundColor = '#059669'; }}
                            onMouseLeave={(e) => { if (!loading && !savingToBackend) e.currentTarget.style.backgroundColor = '#10b981'; }}
                          >
                            {loading || savingToBackend ? (
                              <>
                                <Icon icon="mdi:loading" style={{ fontSize: '1.1rem', animation: 'spin 1s linear infinite' }} />
                                Saving...
                              </>
                            ) : (
                              <>
                                <Icon icon="mdi:check" style={{ fontSize: '1.1rem' }} />
                               Submit and Create Case
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Video Steps Placeholder */}
                    <div
                      style={{
                        backgroundColor: 'white',
                        borderRadius: '1.5rem',
                        padding: '3rem',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
                        minHeight: '300px',
                        display: 'flex',
                        flexDirection: 'column',
                        opacity: !(caseInfoFromRedux?.tempCaseId || caseInfoFromRedux?.caseObjectId) ? 0.6 : 1,
                        pointerEvents: !(caseInfoFromRedux?.tempCaseId || caseInfoFromRedux?.caseObjectId) ? 'none' : 'auto',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <Icon icon="mdi:video" style={{ fontSize: '2rem', color: '#7c3aed', marginRight: '0.75rem' }} />
                        <h2 style={{ color: '#1e293b', margin: 0, fontSize: '1.3rem' }}>Videos</h2>
                      </div>
                      {!(caseInfoFromRedux?.tempCaseId || caseInfoFromRedux?.caseObjectId) ? (
                        <div style={{
                          flex: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'column'
                        }}>
                          <Icon icon="mdi:lock-outline" style={{ fontSize: '2.5rem', color: '#94a3b8', marginBottom: '0.75rem' }} />
                          <p style={{ color: '#64748b', textAlign: 'center', fontWeight: '600' }}>
                            Case not created yet
                          </p>
                          <p style={{ color: '#94a3b8', textAlign: 'center', fontSize: '0.9rem' }}>
                            Fill in the case details on the left and save them first
                          </p>
                        </div>
                      ) : (
                        <>
                          <p style={{ color: '#64748b', marginBottom: '2rem', lineHeight: '1.6' }}>
                            Upload any videos you wish to showcase here.
                          </p>

                          {/* Two sections: Upload + List */}
                          <div style={{ display: 'flex', gap: '2rem', flex: 1 }}>
                            {/* Upload Video Step */}
                            <div style={{ flex: 1 }}>
                              <h3 style={{ color: '#1e293b', fontSize: '1rem', marginBottom: '1rem' }}>
                                <Icon icon="mdi:plus-circle" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                                Upload Video
                              </h3>
                              <input
                                type="file"
                                accept="video/*"
                                onChange={handleVideoInputChange}
                                disabled={uploadingStepId}
                                style={{ display: 'none' }}
                                id="video-input"
                              />
                              <div
                                style={{
                                  display: 'block',
                                  border: dragOver && !uploadingStepId ? '2px solid #7c3aed' : '2px dashed #cbd5e1',
                                  borderRadius: '1rem',
                                  padding: '2rem 1.5rem',
                                  textAlign: 'center',
                                  backgroundColor: dragOver && !uploadingStepId ? '#f3f0ff' : '#f8fafc',
                                  cursor: uploadingStepId ? 'wait' : 'pointer',
                                  transition: 'all 0.3s ease',
                                  position: 'relative',
                                  pointerEvents: uploadingStepId ? 'none' : 'auto',
                                  opacity: uploadingStepId ? 0.7 : 1,
                                }}
                                onDragOver={!uploadingStepId ? handleDragOver : undefined}
                                onDragLeave={!uploadingStepId ? handleDragLeave : undefined}
                                onDrop={!uploadingStepId ? handleDrop : undefined}
                              >
                                {uploadingStepId ? (
                                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                                    <div style={{
                                      width: '50px',
                                      height: '50px',
                                      border: '4px solid rgba(124, 58, 237, 0.2)',
                                      borderTop: '4px solid #7c3aed',
                                      borderRadius: '50%',
                                      animation: 'spin 1s linear infinite',
                                      marginBottom: '1rem',
                                    }} />
                                    <p style={{ color: '#7c3aed', fontWeight: '600', margin: '0.5rem 0' }}>
                                      Uploading video...
                                    </p>
                                    <p style={{ color: '#94a3b8', fontSize: '0.85rem', margin: 0 }}>
                                      Please wait while your file uploads
                                    </p>
                                  </div>
                                ) : (
                                  <label
                                    htmlFor="video-input"
                                    style={{
                                      display: 'flex',
                                      flexDirection: 'column',
                                      alignItems: 'center',
                                      cursor: 'pointer',
                                      width: '100%',
                                    }}
                                  >
                                    <Icon icon="mdi:video-plus" style={{ fontSize: '2.5rem', color: '#94a3b8', marginBottom: '0.75rem' }} />
                                    <p style={{ color: '#475569', margin: '0.5rem 0', fontWeight: '600' }}>
                                      Click to upload or drag and drop
                                    </p>
                                    <p style={{ color: '#94a3b8', margin: '0.5rem 0', fontSize: '0.9rem' }}>
                                      MP4 or other video formats
                                    </p>
                                  </label>
                                )}
                              </div>
                            </div>

                            {/* Video Step List */}
                            <div style={{ flex: 1 }}>
                              <h3 style={{ color: '#1e293b', fontSize: '1rem', marginBottom: '1rem' }}>
                                <Icon icon="mdi:list-box" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                                Video List
                              </h3>
                              <div
                                style={{
                                  border: '1px solid #e2e8f0',
                                  borderRadius: '1rem',
                                  padding: '1rem',
                                  backgroundColor: '#f8fafc',
                                  maxHeight: '200px',
                                  overflowY: 'auto',
                                }}
                              >
                                {videoSteps.length === 0 && pendingObjectsFromRedux?.videoSteps?.length === 0 ? (
                                  <div style={{ padding: '1rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.9rem' }}>
                                    <Icon icon="mdi:inbox-outline" style={{ fontSize: '2rem', marginBottom: '0.5rem', color: '#cbd5e1' }} />
                                    <p>No video steps uploaded yet</p>
                                  </div>
                                ) : (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                    {pendingObjectsFromRedux?.videoSteps?.length > 0 && (
                                      <>
                                        {pendingObjectsFromRedux.videoSteps.map((pendingStep, idx) => (
                                          <div
                                            key={`pending-${idx}`}
                                            style={{
                                              padding: '0.5rem 0.75rem',
                                              backgroundColor: '#fef3c7',
                                              border: '1px solid #fcd34d',
                                              borderRadius: '0.375rem',
                                              fontSize: '0.85rem',
                                              color: '#78350f',
                                              display: 'flex',
                                              alignItems: 'center',
                                              gap: '0.5rem',
                                              justifyContent: 'space-between',
                                            }}
                                          >
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                              <Icon icon="mdi:clock-outline" style={{ fontSize: '1rem' }} />
                                              <span>
                                                <strong>{pendingStep.title}</strong> (pending upload)
                                              </span>
                                            </div>
                                            <Tooltip title="Delete this pending video">
                                              <Icon
                                                icon="mdi:trash-can"
                                                style={{ fontSize: '1rem', color: '#ef4444', cursor: 'pointer', transition: 'all 0.2s', flexShrink: 0 }}
                                                onClick={() => {
                                                  console.log('🗑️ Deleting pending video:', pendingStep.id);
                                                  dispatch(removePendingVideoStep(pendingStep.id));
                                                }}
                                                onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                                                onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                                              />
                                            </Tooltip>
                                          </div>
                                        ))}
                                      </>
                                    )}
                                    {getSortedVideoSteps(videoSteps).map((step, idx) => (
                                      <VideoStepItem
                                        key={step.obId}
                                        step={step}
                                        onPlay={(step) => { }}
                                        onDelete={async (step) => {
                                          try {
                                            console.log('🗑️ Deleting video step:', step.obId);
                                            const obId = step.obId || step.id;
                                            if (!obId) {
                                              setError('Unable to delete: Video ID not found');
                                              return;
                                            }
                                            // Delete from backend
                                            await gqlAPIDeleteFileFromObject(obId, 'VIDEO');
                                            console.log('✅ Video step deleted successfully');
                                            // Reload video steps list
                                            if (videoStepsList?.reload) {
                                              videoStepsList.reload();
                                            }
                                          } catch (err) {
                                            console.error('⚠️ Error deleting video step:', err);
                                            setError(`Failed to delete video: ${err.message}`);
                                          }
                                        }}
                                        dispatch={dispatch}
                                      />
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  backgroundColor: 'white',
                  borderRadius: '1.5rem',
                  padding: '2.5rem',
                  maxWidth: '900px',
                  width: '100%',
                  boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1)',
                  maxHeight: '80vh',
                  overflowY: 'auto',
                }}
              >
                {/* <div style={{ marginBottom: '2rem' }}>
            <h1 style={{ color: '#1e293b', marginBottom: '0.5rem' }}>Transcript Analysis</h1>
            <p style={{ color: '#64748b', fontSize: '0.95rem' }}>
              Summary generated with AI
            </p>
          </div>

          {error && (
            <div
              style={{
                backgroundColor: '#fee2e2',
                border: '1px solid #fca5a5',
                color: '#991b1b',
                padding: '1rem',
                borderRadius: '0.5rem',
                marginBottom: '2rem',
              }}
            >
              <strong>Error:</strong> {error}
            </div>
          )}

          {result?.sections && result.sections.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {result.sections.map((section, index) => (
                <div key={index}>
                  {/* Collapsible Section Header 
                  <div
                    onClick={() => toggleSection(index)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '1rem 1.5rem',
                      backgroundColor: expandedSections[index] ? '#1976d2' : '#f3f4f6',
                      color: expandedSections[index] ? 'white' : '#1e293b',
                      borderRadius: '0.5rem',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      fontWeight: 'bold',
                      fontSize: '1.1rem',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = expandedSections[index] ? '#1565c0' : '#e5e7eb';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = expandedSections[index] ? '#1976d2' : '#f3f4f6';
                    }}
                  >
                    <span>{section.title}</span>
                    <Icon
                      icon={expandedSections[index] ? 'mdi:chevron-up' : 'mdi:chevron-down'}
                      style={{ fontSize: '1.5rem' }}
                    />
                  </div>

                  {/* Section Content - Only render if expanded 
                  {expandedSections[index] && (
                    <div style={{ marginTop: '1rem' }}>
                  
                  {/* Surgical Steps with arrows 
                  {section.steps && Array.isArray(section.steps) ? (
                    <Box sx={{ maxWidth: '900px', margin: '0 auto' }}>
                      {section.steps.map((step, stepIndex) => (
                        <div key={stepIndex}>
                          <Card 
                            elevation={3}
                            sx={{
                              transition: 'all 0.3s ease',
                              display: 'flex',
                              alignItems: 'center',
                              backgroundColor: '#fff',
                              border: '2px solid transparent',
                              position: 'relative',
                              minHeight: '120px',
                              mb: stepIndex < section.steps.length - 1 ? 0 : 3,
                              '&:hover': {
                                transform: 'translateX(8px)',
                                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
                                borderColor: '#1976d2',
                                backgroundColor: '#f8fafc'
                              }
                            }}
                          >
                            <Box sx={{
                              position: 'absolute',
                              left: -15,
                              width: 40,
                              height: 40,
                              borderRadius: '50%',
                              backgroundColor: '#1976d2',
                              color: 'white',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '1.1rem',
                              fontWeight: 'bold',
                              zIndex: 1,
                              border: '3px solid #f8fafc'
                            }}>
                              {stepIndex + 1}
                            </Box>
                            
                            <CardContent sx={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              width: '100%',
                              py: 3,
                              pl: 5,
                              flexDirection: 'column'
                            }}>
                              <Typography 
                                variant="h6" 
                                sx={{ 
                                  color: '#1e293b', 
                                  fontWeight: 'bold',
                                  mb: 1.5
                                }}
                              >
                                {step.heading}
                              </Typography>
                              <Typography 
                                variant="body2" 
                                sx={{ 
                                  color: '#64748b',
                                  lineHeight: 1.6
                                }}
                              >
                                {step.description}
                              </Typography>
                            </CardContent>
                          </Card>
                          
                          {stepIndex < section.steps.length - 1 && (
                            <Box sx={{
                              display: 'flex',
                              justifyContent: 'center',
                              py: 2
                            }}>
                              <Box sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: 0.5
                              }}>
                                <Box sx={{
                                  width: 3,
                                  height: 30,
                                  backgroundColor: '#1976d2',
                                  opacity: 0.6
                                }} />
                                <Box sx={{
                                  width: 0,
                                  height: 0,
                                  borderLeft: '8px solid transparent',
                                  borderRight: '8px solid transparent',
                                  borderTop: '12px solid #1976d2',
                                  opacity: 0.8
                                }} />
                              </Box>
                            </Box>
                          )}
                        </div>
                      ))}
                    </Box>
                  ) : null}
                  
                  {/* Items array sections (Landmarks, Instruments, Measurements, Teaching Points, Risks, Q&A, Tips) 
                  {section.items && Array.isArray(section.items) ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {section.items.map((item, itemIndex) => (
                        <div
                          key={itemIndex}
                          style={{
                            borderLeft: '4px solid #2563eb',
                            paddingLeft: '1.5rem',
                            paddingTop: '1rem',
                            paddingBottom: '1rem',
                            backgroundColor: '#f8fafc',
                            borderRadius: '0.5rem',
                          }}
                        >
                          {/* Format based on available fields 
                          {item.heading && item.description ? (
                            <>
                              <p style={{ color: '#1e293b', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                                {item.heading}
                              </p>
                              <p style={{ color: '#475569', lineHeight: '1.6', marginBottom: 0 }}>
                                {item.description}
                              </p>
                            </>
                          ) : item.name && item.description ? (
                            <>
                              <p style={{ color: '#1e293b', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                                {item.name}
                              </p>
                              <p style={{ color: '#475569', lineHeight: '1.6', marginBottom: 0 }}>
                                {item.description}
                              </p>
                            </>
                          ) : item.parameter && item.value ? (
                            <>
                              <p style={{ color: '#1e293b', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                                {item.parameter}
                              </p>
                              <p style={{ color: '#475569', lineHeight: '1.6', marginBottom: 0 }}>
                                {item.value}
                              </p>
                            </>
                          ) : item.point && item.explanation ? (
                            <>
                              <p style={{ color: '#1e293b', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                                {item.point}
                              </p>
                              <p style={{ color: '#475569', lineHeight: '1.6', marginBottom: 0 }}>
                                {item.explanation}
                              </p>
                            </>
                          ) : item.risk && item.precaution ? (
                            <>
                              <p style={{ color: '#dc2626', fontWeight: 'bold', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Icon icon="mdi:alert-circle" style={{ fontSize: '1.1rem' }} />
                                {item.risk}
                              </p>
                              <p style={{ color: '#475569', lineHeight: '1.6', marginBottom: 0 }}>
                                <strong>Precaution:</strong> {item.precaution}
                              </p>
                            </>
                          ) : item.question && item.answer ? (
                            <>
                              <p style={{ color: '#1e293b', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                                Q: {item.question}
                              </p>
                              <p style={{ color: '#475569', lineHeight: '1.6', marginBottom: 0 }}>
                                <strong>A:</strong> {item.answer}
                              </p>
                            </>
                          ) : item.tip && item.explanation ? (
                            <>
                              <p style={{ color: '#059669', fontWeight: 'bold', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Icon icon="mdi:lightbulb" style={{ fontSize: '1.1rem' }} />
                                {item.tip}
                              </p>
                              <p style={{ color: '#475569', lineHeight: '1.6', marginBottom: 0 }}>
                                {item.explanation}
                              </p>
                            </>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : null}
                  
                  {/* Regular details sections (Time Estimates, Summary, etc) 
                  {section.details && !section.items && section.title !== 'AI Overview' ? (
                    <div style={{
                      borderLeft: '4px solid #2563eb',
                      paddingLeft: '1.5rem',
                      paddingTop: '1rem',
                      paddingBottom: '1rem',
                      backgroundColor: '#f8fafc',
                      borderRadius: '0.5rem',
                    }}>
                      <p style={{ color: '#475569', lineHeight: '1.6', marginBottom: 0 }}>
                        {section.details}
                      </p>
                    </div>
                  ) : null}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: '#64748b', textAlign: 'center' }}>No sections found in the analysis.</p>
          )}

          <button
            onClick={() => {
              setResult(null);
              setTranscript(null);
              setAudioFile(null);
              setSavedTranscriptId(null);
              setActiveComponent(null);
              setMcqData(null);
              setQuickfireData(null);
            }}
            style={{
              marginTop: '2rem',
              padding: '0.75rem 1.5rem',
              backgroundColor: '#2563eb',
              color: 'white',
              border: 'none',
              borderRadius: '0.5rem',
              cursor: 'pointer',
              fontWeight: '500',
              transition: 'background-color 0.3s ease',
            }}
            onMouseEnter={(e) => (e.target.style.backgroundColor = '#1d4ed8')}
            onMouseLeave={(e) => (e.target.style.backgroundColor = '#2563eb')}
          >
            Analyse Another
          </button> */}
              </div>
            )}
          </div>
        )}
      </div>

      {/* User Information Modal */}
      <Dialog
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{
          backgroundColor: '#2563eb',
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
            Please classify the surgical content in your video according to the graphic content level.
          </Typography>
          <ContentLevelSelector
            value={selectedContentLevel}
            onChange={(level) => {
              console.log(`[WORKFLOW-1] ContentLevelSelector.onChange fired`);
              console.log(`[WORKFLOW-1] Received level: ${level} (type: ${typeof level})`);
              const normalizedLevel = typeof level === 'number' ? level : parseInt(level) || 1;
              console.log(`[WORKFLOW-1] Normalized level: ${normalizedLevel} (type: ${typeof normalizedLevel})`);
              setSelectedContentLevel(normalizedLevel);
              console.log(`[WORKFLOW-1] setSelectedContentLevel called with: ${normalizedLevel}`);
            }}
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

      {/* Video Step Title Dialog */}
      <Dialog
        open={titleDialogOpen}
        onClose={() => !isCreatingStep && setTitleDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{
          backgroundColor: '#7c3aed',
          color: 'white',
          display: 'flex',
          alignItems: 'center'
        }}>
          <Icon icon="mdi:video" style={{ fontSize: '1.5rem', marginRight: '0.5rem' }} />
          Enter Video Step Title
        </DialogTitle>
        <DialogContent sx={{ pt: 4 }}>
          <TextField
            autoFocus
            fullWidth
            label="Step Title"
            placeholder="e.g., Suturing Technique, Incision Site"
            value={stepTitle}
            onChange={(e) => setStepTitle(e.target.value)}
            disabled={isCreatingStep}
            sx={{ mb: 2 }}
          />
          {selectedVideoFile && (
            <Box sx={{
              p: 1.5,
              backgroundColor: '#f0f9ff',
              borderRadius: '0.5rem',
              border: '1px solid #bfdbfe'
            }}>
              <Typography variant="caption" sx={{ color: '#1e40af', fontWeight: '600' }}>
                Selected File:
              </Typography>
              <Typography variant="caption" sx={{ color: '#1e40af', display: 'block' }}>
                {selectedVideoFile.name}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setTitleDialogOpen(false)}
            disabled={isCreatingStep}
          >
            Cancel
          </Button>
          <Button
            onClick={handleTitleDialogConfirm}
            variant="contained"
            disabled={!stepTitle.trim() || isCreatingStep}
            sx={{
              backgroundColor: '#7c3aed',
              '&:hover': { backgroundColor: '#6d28d9' }
            }}
          >
            {isCreatingStep ? 'Creating...' : 'Create Step'}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
