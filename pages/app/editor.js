import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useSelector, useDispatch } from 'react-redux';
import { Box, Button, Container, Typography, Dialog, DialogTitle, DialogContent, DialogActions, CircularProgress, TextField, Tooltip } from '@mui/material';
import { Icon } from '@iconify/react';
import Swal from 'sweetalert2';
import CasesSidebar from 'src/s48ReactComponents/CasesSidebar';
import UserCaseSidebar from 'src/s48ReactComponents/UserCaseSidebar';
import VFPHeader from 'src/s48ReactComponents/VFPHeader';
import VideoFilePreview from 'src/s48ReactComponents/VideoFilePreview';
import VideoUploadConsentModal from 'src/dashboardComponents/VideoUploadConsentModal';
import ContentLevelSelector from 'src/dashboardComponents/ContentLevelSelector';
import { CONTENT_LEVELS } from 'src/config/contentLevelConfig';
import { setCaseInfo } from 'src/s48/Store/slices/caseInfo';
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions';
import { addObject } from 'src/s48/Store/slices/objects';
import { gqlAPI } from 'src/s48/Core/s48GQL/gqlAPI';
import { useAuth } from 'src/s48/Hooks/useAuth';
import { useObject } from 'src/s48/Hooks/useObject';
import { useParentList, useParentNamespaceList } from 'src/s48/Hooks/useLists';
import useFileStore from 'src/s48/Hooks/useFileStore';
import { useFiles } from 'src/s48/Hooks/useFiles';
import { deleteFile as deleteFileThunk } from 'src/s48/FileStorage/store/fileStore';
import { listFiles as listFilesThunk } from 'src/s48/FileStorage/store/fileStore';
import { initiateUploadProcessor } from 'src/s48/FileStorage/store/fileStore';
import { generateUUID } from 'src/lib/uuidUtil';

// Separate component for role checking - only renders when user exists
function RoleRedirect({ user, authLoading }) {
  // Early return if no user - must be before any hooks
  if (!user) {
    return null;
  }
  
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
    if (redirectDoneRef.current) return;
    if (authLoading) return;
    if (!router.isReady) return;
    if (!rolePropPresent) return;
    if (!hasSuperAbility && router.pathname === '/app/editor') {
      redirectDoneRef.current = true;
      router.replace('/app/home-vfp');
    }
  }, [authLoading, rolePropPresent, hasSuperAbility, router.isReady, router.pathname]);

  return null;
}

export default function Editor() {
  const router = useRouter();
  const dispatch = useDispatch();
  const caseInfo = useSelector(state => state.caseInfo);
  const allObjects = useSelector(state => state?.objects?.objectData) || {};
  const { user, loading: authLoading, logout } = useAuth();
  
  // Get the case object from store using selectedCaseId
  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const caseObject = useSelector(state => {
    if (!selectedCaseId) return null;
    return state?.objects?.objectData?.[selectedCaseId] ?? null;
  });
  
  const [casesSidebarOpen, setCasesSidebarOpen] = useState(false);
  const [userCasesSidebarOpen, setUserCasesSidebarOpen] = useState(false);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [editedData, setEditedData] = useState({
    case: '',
    surgeon: '',
    hospital: '',
    procedureDate: '',
    participant: ''
  });
  
  const [isEditing, setIsEditing] = useState(false);
  const [selectedVideoStepId, setSelectedVideoStepId] = useState(null);

  // Video upload states - similar to home.js
  const [selectedVideoFile, setSelectedVideoFile] = useState(null);
  const [titleDialogOpen, setTitleDialogOpen] = useState(false);
  const [stepTitle, setStepTitle] = useState('');
  const [isCreatingStep, setIsCreatingStep] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [uploadingStepId, setUploadingStepId] = useState(null);
  const [editorVideoSteps, setEditorVideoSteps] = useState([]);
  const [error, setError] = useState(null);
  const [forceLoadVideos, setForceLoadVideos] = useState(false);
  const [videoListRefreshKey, setVideoListRefreshKey] = useState(0);
  const [newlyCreatedSteps, setNewlyCreatedSteps] = useState([]);
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [contentLevelModalOpen, setContentLevelModalOpen] = useState(false);
  const [selectedContentLevel, setSelectedContentLevel] = useState(1);

  // Helper function to extract title from props array (like home.js)
  // Define early so it can be used in useEffects
  const getTitleFromProps = (obj) => {
    if (!obj?.props) return null;
    const titleProp = obj.props.find(p => p.key === 'title');
    return titleProp?.value;
  };

  // Log when refresh key changes
  useEffect(() => {
    console.log('🟦 EDITOR: refreshKey changed to:', refreshKey);
  }, [refreshKey]);

  // Trigger a sidebar refresh when editor page first loads
  // This ensures newly created cases from other pages appear in the sidebar
  useEffect(() => {
    console.log('🟦 EDITOR: Page loaded, triggering sidebar refresh');
    setRefreshKey(prev => prev + 1);
  }, []);

  // Fetch all children of case and filter by namespace
  // useParentList is more reliable than useParentNamespaceList
  const allCaseChildren = useParentList({
    parentId: selectedCaseId
  });
  
  // Filter to get only STEP objects with the correct namespace
  const videoStepsList = {
    objects: (allCaseChildren?.items || []).filter(
      item => item?.nameSpace === 'AMO.USER.VFP.CASE.STEP'
    )
  };

  const videoSteps = [
    ...newlyCreatedSteps,
    ...(videoStepsList?.objects || []).filter(
      step => step?.nameSpace === 'AMO.USER.VFP.CASE.STEP'
    )
  ];

  // Log when videoSteps list changes
  useEffect(() => {
    console.log('📹 videoSteps list updated, count:', videoSteps.length, 'videoListRefreshKey:', videoListRefreshKey);
    if (videoStepsList?.objects) {
      console.log('   Raw objects in list:', videoStepsList.objects.length, 'items');
      videoStepsList.objects.forEach((o, idx) => {
        console.log(`     [${idx}] obId: ${o?.obId}, nameSpace: ${o?.nameSpace}, title: ${getTitleFromProps(o) || o?.title}`);
      });
    }
  }, [videoSteps, videoListRefreshKey]);
  
  // Fetch all user objects and filter for FORDELETION objects
  const allUserObjectsData = useParentList({ parentId: user?.id || null });
  const forDeletionObjectsData = {
    items: allUserObjectsData?.items?.filter(obj => obj?.nameSpace === 'AMO.USER.VFP.FORDELETION') || []
  };
  // console.log('🗑️ forDeletionObjectsData:', forDeletionObjectsData);
  const fileForDeletionObj = forDeletionObjectsData?.items?.[0] || null;
  
  // State to track the STEP object being inspected for files
  const [stepObjectIdForFiles, setStepObjectIdForFiles] = useState(null);
  
  // Fetch VIDEO files for the current STEP object using useFileStore hook
  const videoFiles = useFileStore({ 
    obId: stepObjectIdForFiles || null, 
    fileGroup: 'VIDEO',
    autoFetch: true
  });
  useEffect(() => {
    setEditedData({
      case: caseInfo.case || '',
      surgeon: caseInfo.surgeon || '',
      hospital: caseInfo.hospital || '',
      procedureDate: caseInfo.procedureDate || '',
      participant: caseInfo.participant || ''
    });
    
    if (caseInfo.caseObjectId) {
      setSelectedCaseId(caseInfo.caseObjectId);
      setIsEditing(true);
    }
  }, [caseInfo.caseObjectId, caseInfo.case, caseInfo.surgeon, caseInfo.hospital, caseInfo.procedureDate, caseInfo.participant]);

  // Early return if no user (must be after all hooks)
  if (!user) {
    return null;
  }
  
  // Always render RoleRedirect (it handles returning null internally if needed)
  // This must happen after all state hooks are declared above

  const handleCaseSidebarClose = () => {
    setCasesSidebarOpen(false);
  };

  const handleInputChange = (field, value) => {
    setEditedData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmitEdits = async () => {
    if (!caseObject || !selectedCaseId) {
      await Swal.fire({
        title: 'Error',
        text: 'No case object found. Please select a case first.',
        icon: 'error',
        confirmButtonText: 'OK'
      });
      return;
    }
    
    // Clone the object properly - S48 objects have a clone() method
    const updatedCaseObject = caseObject.clone ? caseObject.clone() : caseObject;
    
    // Update the properties on the cloned object
    updatedCaseObject.case = editedData.case;
    updatedCaseObject.surgeon = editedData.surgeon;
    updatedCaseObject.hospital = editedData.hospital;
    updatedCaseObject.procedureDate = editedData.procedureDate;
    updatedCaseObject.participant = editedData.participant;
    
    // Also update the props array to ensure props are synced
    if (Array.isArray(updatedCaseObject.props)) {
      updatedCaseObject.props = updatedCaseObject.props.map(prop => {
        if (prop.key === 'case') return { ...prop, value: editedData.case };
        if (prop.key === 'surgeon') return { ...prop, value: editedData.surgeon };
        if (prop.key === 'hospital') return { ...prop, value: editedData.hospital };
        if (prop.key === 'procedureDate') return { ...prop, value: editedData.procedureDate };
        if (prop.key === 'participant') return { ...prop, value: editedData.participant };
        return prop;
      });
    }
    
    // Dispatch the saveObject action to update backend
    await dispatch(objectFunctions.saveObject({ object: updatedCaseObject }));
    
    // CRITICAL: Also dispatch addObject to update Redux with the new props
    // This ensures the sidebar sees the updated values
    dispatch(addObject({ data: updatedCaseObject }));
    
    // Fetch the updated object from the backend to ensure UI reflects latest data
    await dispatch(objectFunctions.fetchObject(selectedCaseId));
    
    // Update local editedData state to trigger re-render with fresh data
    setEditedData({
      case: editedData.case,
      surgeon: editedData.surgeon,
      hospital: editedData.hospital,
      procedureDate: editedData.procedureDate,
      participant: editedData.participant
    });
    
    // Trigger sidebar refresh - object properties have changed
    setRefreshKey(prev => prev + 1);
    
    await Swal.fire({
      title: 'Success',
      text: 'Case changes saved successfully!',
      icon: 'success',
      confirmButtonText: 'OK'
    });
  };

  const handleCancelEdits = () => {
    setEditedData({
      case: caseInfo.case || '',
      surgeon: caseInfo.surgeon || '',
      hospital: caseInfo.hospital || '',
      procedureDate: caseInfo.procedureDate || '',
      participant: caseInfo.participant || ''
    });
  };

  // Video upload handlers - similar to home.js
  const handleVideoFileSelect = (file) => {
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
    // User has selected content level - proceed with title dialog
    setContentLevelModalOpen(false);
    setTitleDialogOpen(true);
  };

  const handleContentLevelCancel = () => {
    // User cancelled content level selection - reset video file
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

  const handleTitleDialogConfirm = async () => {
    if (!stepTitle.trim() || !selectedVideoFile) return;

    try {
      setIsCreatingStep(true);

      // Create a new video step object to be saved later, including content level
      const newStep = {
        id: generateUUID(),
        title: stepTitle,
        file: selectedVideoFile,
        contentLevel: selectedContentLevel,
        createdAt: new Date().toISOString(),
      };

      console.log(`[DEBUG] Video step queued with contentLevel:`, {
        title: stepTitle,
        contentLevel: selectedContentLevel,
        newStep: newStep
      });

      // Add to editor's local video steps list
      setEditorVideoSteps(prev => [...prev, newStep]);

      // Reset dialog states
      setTitleDialogOpen(false);
      setStepTitle('');
      setSelectedVideoFile(null);
      setSelectedContentLevel(1);
      setIsCreatingStep(false);
    } catch (err) {
      setError(`Failed to queue video step: ${err.message}`);
      console.log('⚠️ Error queuing video step:', err);
      setTitleDialogOpen(false);
      setIsCreatingStep(false);
      setSelectedVideoFile(null);
    }
  };

  const handleRemoveEditorVideoStep = (stepId) => {
    setEditorVideoSteps(prev => prev.filter(step => step.id !== stepId));
  };

  const handleUploadEditorVideos = async () => {
    console.log('🎬 Queued videos to upload:', editorVideoSteps);
    console.log('[DEBUG] Video steps with contentLevel:', editorVideoSteps.map(step => ({
      title: step.title,
      contentLevel: step.contentLevel,
      id: step.id
    })));
    console.log('📦 Case ID:', selectedCaseId);
    console.log('📋 Case Object:', caseObject);
    console.log('👤 User ID:', user?.id);

    if (!selectedCaseId || !caseObject || !user?.id) {
      console.error('❌ Missing case ID, case object, or user ID');
      return;
    }

    // Get the highest stepNumber from existing video steps
    const maxExistingStepNumber = videoSteps.length > 0 
      ? Math.max(...videoSteps.map(step => {
          const stepNumberProp = step?.props?.find(p => p.key === 'stepNumber');
          return parseInt(stepNumberProp?.value || 0);
        }))
      : -1;

    // Create and save STEP objects for each video
    const createdStepsWithFiles = [];
    
    for (let i = 0; i < editorVideoSteps.length; i++) {
      try {
        const videoStep = editorVideoSteps[i];
        const newStepNumber = maxExistingStepNumber + i + 1;

        console.log(`\n📹 Creating STEP object ${i + 1}/${editorVideoSteps.length}`);

        // Step 1: Create the STEP object
        const stepObj = await objectFunctions.createEmptyObjectV2({
          parentId: selectedCaseId,
          nameSpace: 'AMO.USER.VFP.CASE.STEP',
          name: videoStep.title,
          siloA: `caseObjectId||${selectedCaseId}`,
          siloB: `userId||${user?.id}`,
          siloC: `caseName||${caseObject?.objName || 'Unnamed Case'}`,
          siloD: null,
          siloE: null,
          siloF: null,
          siloG: null,
        });

        if (!stepObj?.obId) {
          console.error('❌ Failed to create STEP object - no obId returned');
          continue;
        }

        console.log('✅ STEP object created with obId:', stepObj.obId);

        // Step 2: Clone the object before modifying (S48 pattern)
        const clonedStepObj = stepObj.clone ? stepObj.clone() : stepObj;
        console.log('[DEBUG] Step object cloned, has clone method:', !!stepObj.clone);
        
        // Step 2a: Set the basic properties
        clonedStepObj.title = String(videoStep.title);
        clonedStepObj.stepNumber = String(newStepNumber);
        clonedStepObj.createdAt = new Date().toISOString();
        
        console.log('   Title:', clonedStepObj.title);
        console.log('   Step Number:', clonedStepObj.stepNumber);
        console.log('[DEBUG] Props before contentLevel:', JSON.stringify(clonedStepObj.props));
        
        // Step 2b: Add content classification level to props using S48 prop pattern
        if (!clonedStepObj.props) {
          clonedStepObj.props = [];
          console.log('[DEBUG] Props array was missing, created new one');
        }
        
        const contentLevelValue = String(videoStep.contentLevel || 1);
        console.log(`[DEBUG] Adding contentLevel prop with value: ${contentLevelValue}`);
        
        const existingContentLevelProp = clonedStepObj.props.find(p => p.key === 'contentLevel');
        if (existingContentLevelProp) {
          console.log('[DEBUG] Updating existing contentLevel prop');
          existingContentLevelProp.value = contentLevelValue;
        } else {
          console.log('[DEBUG] Creating new contentLevel prop');
          clonedStepObj.props.push({ key: 'contentLevel', value: contentLevelValue });
        }
        
        console.log('[DEBUG] Props after contentLevel:', JSON.stringify(clonedStepObj.props));

        // Step 3: Save the STEP object to S48 backend
        console.log('💾 Saving STEP object to S48 backend...');
        console.log('[DEBUG] Object being saved:', { 
          obId: clonedStepObj.obId, 
          title: clonedStepObj.title,
          stepNumber: clonedStepObj.stepNumber,
          contentLevel: contentLevelValue,
          propsCount: clonedStepObj.props?.length 
        });
        await dispatch(objectFunctions.saveObject({ object: clonedStepObj }));

        console.log('✅ STEP object saved to backend');
        
        // Add to both Redux and local state so it appears immediately
        dispatch(addObject({ data: clonedStepObj }));
        setNewlyCreatedSteps(prev => [...prev, clonedStepObj]);
        console.log('   Added to Redux store and local list');
        
        console.log('   obId (parentId for files):', clonedStepObj.obId);
        console.log('   File to upload:', videoStep.file.name);
        console.log('   File size:', (videoStep.file.size / 1024 / 1024).toFixed(2), 'MB');
        console.log('   File type:', videoStep.file.type || 'video/mp4');

        // Store for file upload step
        createdStepsWithFiles.push({
          stepObj: stepObj,
          file: videoStep.file,
          parentId: stepObj.obId
        });

      } catch (err) {
        console.error('❌ Error creating STEP object:', err);
      }
    }
    
    console.log(`\n📝 Created ${createdStepsWithFiles.length} STEP objects successfully`);

    // Step 4: Upload files for each created STEP object
    console.log('\n📤 Starting file uploads...');
    const uploadPromises = [];
    
    for (let i = 0; i < createdStepsWithFiles.length; i++) {
      try {
        const { stepObj, file, parentId } = createdStepsWithFiles[i];

        console.log(`\n📹 Uploading file ${i + 1}/${createdStepsWithFiles.length}: ${file.name}`);
        console.log('   Parent STEP obId:', parentId);
        console.log('   File size:', (file.size / 1024 / 1024).toFixed(2), 'MB');
        console.log('   File type:', file.type || 'video/mp4');

        // Upload the file using the initiateUploadProcessor thunk
        // This will upload to S3 and register in the s48 file store
        const uploadPromise = dispatch(
          initiateUploadProcessor({
            object: { obId: parentId },
            propMetaData: { key: 'VIDEO' },
            files: [file]
          })
        );
        
        uploadPromises.push(uploadPromise);
        console.log('✅ File upload initiated for:', file.name);

      } catch (err) {
        console.error('❌ Error uploading file:', err);
      }
    }

    console.log('\n✅ All file uploads queued');
    
    // Wait for all uploads to complete before refreshing
    await Promise.all(uploadPromises);
    
    console.log('🎬 Videos successfully uploaded to fileStore');
    
    // Clear the queued videos
    setEditorVideoSteps([]);
    
    // Refresh the video list now that uploads are complete
    console.log('🔄 Refreshing video list after all uploads complete...');
    setVideoListRefreshKey(prev => prev + 1);
    
    // Also trigger sidebar refresh in case new steps affect the sidebars
    setRefreshKey(prev => prev + 1);
  };

  const handleDeleteVideoStepFromList = async (stepId) => {
    const stepToDelete = allObjects[stepId];

    if (!stepToDelete) {
      await Swal.fire({
        title: 'Error',
        text: 'Video step not found',
        icon: 'error',
        confirmButtonText: 'OK'
      });
      return;
    }

    const result = await Swal.fire({
      title: 'Delete this video?',
      text: 'You will no longer be able to access it without contacting the administrator. This step is irreversible.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#ef4444'
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      console.log('📝 Archiving STEP object:', stepId);

      // Use the archiveObject function instead of manually changing nameSpace
      // This bypasses the read-only property issue
      await dispatch(objectFunctions.archiveObject({ object: stepToDelete }));

      console.log('✅ STEP object archived successfully');

      await Swal.fire({
        title: 'Success',
        text: 'Video step successfully deleted!',
        icon: 'success',
        confirmButtonText: 'OK'
      });

      // Clear the selected video step if this is the one being deleted
      if (selectedVideoStepId === stepId) {
        setSelectedVideoStepId(null);
        setStepObjectIdForFiles(null);
      }

      // Refresh both the sidebar and video list to show the deletion
      setRefreshKey(prev => prev + 1);
      setVideoListRefreshKey(prev => prev + 1);
    } catch (error) {
      console.error('❌ Error archiving video step:', error);
      await Swal.fire({
        title: 'Error',
        text: 'Error archiving video step. Please try again.',
        icon: 'error',
        confirmButtonText: 'OK'
      });
    }
  };

  const saveFilesForDeletion = async (stepObjectIds) => {
    console.log('📝 SAVE FILES FOR DELETION:', { stepObjectIds, userId: user?.id });
  };

  const handleDeleteCase = async () => {
    if (!selectedCaseId || !caseObject) {
      await Swal.fire({
        title: 'Error',
        text: 'No case selected',
        icon: 'error',
        confirmButtonText: 'OK'
      });
      return;
    }

    const caseNameForConfirm = editedData.case || caseObject?.case || 'Untitled Case';
    const result = await Swal.fire({
      title: 'Delete this case?',
      html: `<strong>Case Name:</strong> ${caseNameForConfirm}<br><br>You will no longer be able to access it without contacting the administrator. This step is irreversible.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#ef4444'
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      // Clone the case object using the same method as video step
      const archivedCase = caseObject.clone ? caseObject.clone() : caseObject;
      
      // Change nameSpace to archive it (this filters it out of lists but keeps it in DB)
      archivedCase.nameSpace = 'AMO.USER.VFPARCHIVE.CASE';

      // Dispatch saveObject to update backend
      await dispatch(objectFunctions.saveObject({ object: archivedCase }));
      
      // Dispatch addObject to update Redux
      dispatch(addObject({ data: archivedCase }));

      await Swal.fire({
        title: 'Success',
        text: `Case "${caseNameForConfirm}" archived successfully!`,
        icon: 'success',
        confirmButtonText: 'OK'
      });

      // Reset editor state
      setSelectedCaseId(null);
      setIsEditing(false);
      setEditedData({
        case: '',
        surgeon: '',
        hospital: '',
        procedureDate: '',
        participant: ''
      });
      
      // Trigger sidebar refresh to remove archived case from list
      // The namespace filter will re-evaluate and exclude the archived case
      setRefreshKey(prev => prev + 1);
    } catch (error) {
      console.error('❌ Error archiving case:', error);
      await Swal.fire({
        title: 'Error',
        text: 'Error archiving case. Please try again.',
        icon: 'error',
        confirmButtonText: 'OK'
      });
    }
  };

  // Input styling from home.js
  const inputStyle = {
    width: '100%',
    padding: '0.75rem',
    border: '1px solid #cbd5e1',
    borderRadius: '0.5rem',
    fontSize: '0.95rem',
    boxSizing: 'border-box',
  };

  const labelStyle = {
    display: 'block',
    color: '#1e293b',
    fontWeight: '600',
    marginBottom: '0.5rem',
    fontSize: '0.95rem'
  };

  return (
    <div>
      {/* Role redirect check - renders after user is guaranteed to exist */}
      <RoleRedirect user={user} authLoading={authLoading} />
      
      {/* VFP Header */}
      <VFPHeader
        user={user}
        onProfileClick={() => setUserModalOpen(true)}
        onCasesClick={() => setCasesSidebarOpen(true)}
        onLogout={logout}
        variant="dashboard"
      />

      {/* Page Header */}
      <Box
        sx={{
          backgroundColor: '#f8fafc',
          borderBottom: '1px solid #e2e8f0',
          padding: '1.5rem 2rem',
          marginBottom: '2rem'
        }}
      >
        <Container maxWidth="xl">
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h4" sx={{ fontWeight: '700', color: '#1e293b' }}>
              <Icon icon="mdi:file-edit" style={{ marginRight: '0.75rem', verticalAlign: 'middle' }} />
              Case Editor
            </Typography>
            <Button
              variant="outlined"
              onClick={() => setUserCasesSidebarOpen(true)}
              startIcon={<Icon icon="mdi:folder-open" />}
              sx={{
                color: '#64748b',
                borderColor: '#cbd5e1',
                '&:hover': {
                  borderColor: '#64748b',
                  backgroundColor: '#f8fafc'
                }
              }}
            >
              Select a Case
            </Button>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="md">
        {!isEditing ? (
          <Box
            sx={{
              textAlign: 'center',
              padding: '3rem 2rem',
              backgroundColor: '#f8fafc',
              borderRadius: '0.5rem',
              border: '2px dashed #cbd5e1'
            }}
          >
            <Icon icon="mdi:inbox-multiple" style={{ fontSize: '3rem', color: '#94a3b8', marginBottom: '1rem' }} />
            <Typography variant="h6" sx={{ color: '#64748b', marginBottom: '1rem' }}>
              No case selected
            </Typography>
            <Typography variant="body2" sx={{ color: '#94a3b8', marginBottom: '1.5rem' }}>
              Click "Select a Case" to choose a case from the sidebar
            </Typography>
            <Button
              variant="contained"
              onClick={() => setUserCasesSidebarOpen(true)}
              startIcon={<Icon icon="mdi:folder-open" />}
              sx={{
                backgroundColor: '#0f172a',
                color: '#fff',
                '&:hover': {
                  backgroundColor: '#1e293b'
                }
              }}
            >
              Open Cases
            </Button>
          </Box>
        ) : (
          <>
            {/* Selected Case Title with Select Cases Button */}
            <Box sx={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
              <Typography variant="h5" sx={{ fontWeight: '700', color: '#1e293b' }}>
                Editing Case: <span style={{ color: '#0f172a' }}>{editedData.case || 'Untitled'}</span>
              </Typography>
              <Button
                variant="outlined"
                onClick={() => setUserCasesSidebarOpen(true)}
                startIcon={<Icon icon="mdi:folder-open" />}
                sx={{
                  color: 'var(--black-color)',
                  borderColor: 'var(--black-color)',
                  '&:hover': {
                    backgroundColor: '#fef2f2',
                    borderColor: '#dc2626'
                  }
                }}
              >
                Select a Case
              </Button>
            </Box>

            {/* Editable Form Box + Video List + Video Upload Box */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gap: '2rem',
                marginBottom: '2rem'
              }}
            >
              {/* LEFT: Editable Form Box */}
              <Box
                sx={{
                  backgroundColor: '#fff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '0.5rem',
                  padding: '1.5rem',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.5rem'
                }}
              >
                {/* Case */}
                <div>
                  <label style={labelStyle}>
                    <Icon icon="mdi:medical-bag" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                    Case <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Medial Subvastus Approach"
                    value={editedData.case}
                    onChange={(e) => handleInputChange('case', e.target.value)}
                    style={inputStyle}
                  />
                </div>

                {/* Surgeon */}
                <div>
                  <label style={labelStyle}>
                    <Icon icon="mdi:account-tie" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                    Tutor
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Mr. Ivor Hammer"
                    value={editedData.surgeon}
                    onChange={(e) => handleInputChange('surgeon', e.target.value)}
                    style={inputStyle}
                  />
                </div>

                {/* Hospital */}
                <div>
                  <label style={labelStyle}>
                    <Icon icon="mdi:hospital-box" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                    Hospital
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., St. Elsewhere Hospital"
                    value={editedData.hospital}
                    onChange={(e) => handleInputChange('hospital', e.target.value)}
                    style={inputStyle}
                  />
                </div>

                {/* Procedure Date */}
                <div>
                  <label style={labelStyle}>
                    <Icon icon="mdi:calendar" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                    Procedure Date
                  </label>
                  <input
                    type="date"
                    value={editedData.procedureDate}
                    onChange={(e) => handleInputChange('procedureDate', e.target.value)}
                    style={inputStyle}
                  />
                </div>

                {/* Participant */}
                <div>
                  <label style={labelStyle}>
                    <Icon icon="mdi:account-multiple" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                    Participant
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., John Doe"
                    value={editedData.participant}
                    onChange={(e) => handleInputChange('participant', e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </Box>

              {/* RIGHT: Video Steps List Box */}
              <Box
                sx={{
                  backgroundColor: '#fff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '0.5rem',
                  padding: '1.5rem',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem'
                }}
              >
                {/* Video List Header */}
                <div>
                  <Typography variant="subtitle1" sx={{ fontWeight: '700', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Icon icon="mdi:video-multiple" style={{ fontSize: '1.3rem' }} />
                    Video Steps ({videoSteps.length})
                  </Typography>
                </div>

                {/* Scrollable Video Steps List */}
                <Box
                  sx={{
                    flex: 1,
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                    minHeight: '300px',
                    maxHeight: '400px',
                    paddingRight: '0.5rem',
                    '&::-webkit-scrollbar': {
                      width: '8px'
                    },
                    '&::-webkit-scrollbar-track': {
                      backgroundColor: '#f1f5f9'
                    },
                    '&::-webkit-scrollbar-thumb': {
                      backgroundColor: '#cbd5e1',
                      borderRadius: '4px',
                      '&:hover': {
                        backgroundColor: '#94a3b8'
                      }
                    }
                  }}
                >
                  {videoSteps.length === 0 ? (
                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#94a3b8',
                        textAlign: 'center',
                        padding: '2rem 1rem'
                      }}
                    >
                      <Icon icon="mdi:video-off" style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }} />
                      <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                        No video steps found
                      </Typography>
                    </Box>
                  ) : (
                    videoSteps.map((step) => (
                      <Box
                        key={step.obId}
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.75rem',
                          padding: '0.75rem',
                          backgroundColor: selectedVideoStepId === step.obId ? '#f3f0ff' : '#f8fafc',
                          border: selectedVideoStepId === step.obId ? '2px solid #7c3aed' : '1px solid #e2e8f0',
                          borderRadius: '0.5rem',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          '&:hover': {
                            backgroundColor: '#f3f0ff',
                            borderColor: '#7c3aed'
                          }
                        }}
                      >
                        {/* Video Title Button */}
                        <Button
                          onClick={() => {
                            setSelectedVideoStepId(step.obId);
                            setStepObjectIdForFiles(step.obId);
                          }}
                          sx={{
                            flex: 1,
                            textAlign: 'left',
                            textTransform: 'none',
                            color: '#1e293b',
                            justifyContent: 'flex-start',
                            padding: '0',
                            '&:hover': {
                              backgroundColor: 'transparent'
                            }
                          }}
                        >
                          <Box>
                            <Typography
                              variant="body2"
                              sx={{
                                fontWeight: '600',
                                color: '#1e293b',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem'
                              }}
                            >
                              <Icon icon="mdi:video" style={{ fontSize: '1rem' }} />
                              {getTitleFromProps(step) || step.title || 'Untitled Step'}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{
                                color: '#64748b',
                                fontSize: '0.75rem'
                              }}
                            >
                              ID: {step.obId?.slice(0, 8)}...
                            </Typography>
                          </Box>
                        </Button>

                        {/* Delete Button */}
                        <Button
                          size="small"
                          onClick={() => handleDeleteVideoStepFromList(step.obId)}
                          title="Delete this video step"
                          sx={{
                            minWidth: '40px',
                            padding: '0.5rem',
                            backgroundColor: 'transparent',
                            color: '#ef4444',
                            '&:hover': {
                              backgroundColor: '#fee2e2'
                            }
                          }}
                        >
                          <Icon
                            icon="mdi:trash-can"
                            style={{
                              fontSize: '1.1rem',
                              color: 'currentColor'
                            }}
                          />
                        </Button>
                      </Box>
                    ))
                  )}
                </Box>
              </Box>

              {/* Video Upload Box - Upload videos to be saved with case */}
              <Box
                sx={{
                  backgroundColor: '#fff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '0.5rem',
                  padding: '1.5rem',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem'
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <Icon icon="mdi:video-plus" style={{ fontSize: '1.3rem', color: '#7c3aed', marginRight: '0.5rem' }} />
                  <Typography variant="subtitle1" sx={{ fontWeight: '700', color: '#1e293b', margin: 0, fontSize: '1rem' }}>
                    Upload New Videos
                  </Typography>
                </Box>

              <Typography variant="caption" sx={{ color: '#64748b', marginBottom: '1rem' }}>
                Add videos to this case. Click "Upload Videos" to save them to the database.
              </Typography>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {/* Upload Video Section */}
                  <Box>
                    <Typography variant="caption" sx={{ fontWeight: '600', color: '#1e293b', marginBottom: '0.75rem', display: 'block' }}>
                      <Icon icon="mdi:plus-circle" style={{ marginRight: '0.5rem', verticalAlign: 'middle', fontSize: '0.9rem' }} />
                      Upload Video
                    </Typography>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoInputChange}
                      style={{ display: 'none' }}
                      id="editor-video-input"
                    />
                    <Box
                      style={{
                        display: 'block',
                        border: dragOver ? '2px solid #7c3aed' : '2px dashed #cbd5e1',
                        borderRadius: '0.75rem',
                        padding: '1rem',
                        textAlign: 'center',
                        backgroundColor: dragOver ? '#f3f0ff' : '#f8fafc',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                      }}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                    >
                      <label
                        htmlFor="editor-video-input"
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          cursor: 'pointer',
                          width: '100%',
                        }}
                      >
                        <Icon icon="mdi:video-plus" style={{ fontSize: '1.8rem', color: '#94a3b8', marginBottom: '0.5rem' }} />
                        <Typography variant="caption" sx={{ color: '#475569', margin: '0.25rem 0', fontWeight: '600', fontSize: '0.8rem' }}>
                          Click to upload or drag
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#94a3b8', margin: '0.25rem 0', fontSize: '0.75rem' }}>
                          MP4 or video formats
                        </Typography>
                      </label>
                    </Box>
                  </Box>

                  {/* Pending Videos List */}
                  <Box>
                    <Typography variant="caption" sx={{ fontWeight: '600', color: '#1e293b', marginBottom: '0.75rem', display: 'block' }}>
                      <Icon icon="mdi:list-box" style={{ marginRight: '0.5rem', verticalAlign: 'middle', fontSize: '0.9rem' }} />
                      Pending Videos ({editorVideoSteps.length})
                    </Typography>
                    <Box
                      sx={{
                        border: '1px solid #e2e8f0',
                        borderRadius: '0.5rem',
                        padding: '0.75rem',
                        backgroundColor: '#f8fafc',
                        maxHeight: '150px',
                        overflowY: 'auto',
                        fontSize: '0.85rem'
                      }}
                    >
                      {editorVideoSteps.length === 0 ? (
                        <Box sx={{ padding: '0.75rem', textAlign: 'center', color: '#94a3b8' }}>
                          <Icon icon="mdi:inbox-outline" style={{ fontSize: '1.5rem', marginBottom: '0.25rem', color: '#cbd5e1' }} />
                          <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.75rem' }}>
                            No videos added yet
                          </Typography>
                        </Box>
                      ) : (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          {editorVideoSteps.map((step) => (
                            <Box
                              key={step.id}
                              sx={{
                                padding: '0.5rem',
                                backgroundColor: '#fef3c7',
                                border: '1px solid #fcd34d',
                                borderRadius: '0.375rem',
                                fontSize: '0.8rem',
                                color: '#78350f',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                justifyContent: 'space-between',
                              }}
                            >
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: 0 }}>
                                <Icon icon="mdi:clock-outline" style={{ fontSize: '0.9rem', flexShrink: 0 }} />
                                <Typography variant="caption" sx={{ fontWeight: '500', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.75rem' }}>
                                  <strong>{step.title}</strong>
                                </Typography>
                              </Box>
                              <Icon
                                icon="mdi:trash-can"
                                style={{ fontSize: '0.9rem', color: '#ef4444', cursor: 'pointer', transition: 'all 0.2s', flexShrink: 0 }}
                                onClick={() => handleRemoveEditorVideoStep(step.id)}
                                onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                                onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                              />
                            </Box>
                          ))}
                        </Box>
                      )}
                    </Box>
                  </Box>
                </Box>

                {/* Upload Videos Button */}
                {editorVideoSteps.length > 0 && (
                  <Button
                    variant="contained"
                    onClick={handleUploadEditorVideos}
                    startIcon={<Icon icon="mdi:cloud-upload" />}
                    fullWidth
                    sx={{
                      backgroundColor: '#7c3aed',
                      color: '#fff',
                      fontWeight: '600',
                      '&:hover': {
                        backgroundColor: '#6d28d9'
                      }
                    }}
                  >
                    Upload {editorVideoSteps.length} Video{editorVideoSteps.length !== 1 ? 's' : ''}
                  </Button>
                )}
              </Box>
            </Box>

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

            {/* Title Dialog for Video */}
            <Dialog
              open={titleDialogOpen}
              onClose={() => setTitleDialogOpen(false)}
              maxWidth="sm"
              fullWidth
            >
              <DialogTitle sx={{ fontWeight: '700', color: '#1e293b' }}>
                <Icon icon="mdi:video-plus" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                Name This Video Step
              </DialogTitle>
              <DialogContent sx={{ pt: 2 }}>
                <TextField
                  autoFocus
                  fullWidth
                  placeholder="e.g., Incision and Exposure"
                  value={stepTitle}
                  onChange={(e) => setStepTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleTitleDialogConfirm();
                    }
                  }}
                  sx={{ mb: 2 }}
                />
              </DialogContent>
              <DialogActions>
                <Button onClick={() => setTitleDialogOpen(false)}>Cancel</Button>
                <Button
                  onClick={handleTitleDialogConfirm}
                  variant="contained"
                  disabled={!stepTitle.trim()}
                  sx={{ backgroundColor: '#7c3aed' }}
                >
                  Add Video
                </Button>
              </DialogActions>
            </Dialog>

            {/* Video Preview Box - shows when a video step is selected */}
            {selectedVideoStepId && (
              <Box
                sx={{
                  backgroundColor: '#fff',
                  border: '2px solid #7c3aed',
                  borderRadius: '0.5rem',
                  padding: '1.5rem',
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                  marginBottom: '2rem'
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                  <Typography variant="h6" sx={{ fontWeight: '700', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Icon icon="mdi:video-box" style={{ fontSize: '1.3rem', color: '#7c3aed' }} />
                    Video Preview
                  </Typography>
                  <Box sx={{ display: 'flex', gap: '0.5rem' }}>
                    <Button
                      size="small"
                      onClick={() => handleDeleteVideoStepFromList(selectedVideoStepId)}
                      title="Delete this video step"
                      sx={{
                        minWidth: '40px',
                        padding: '0.5rem',
                        backgroundColor: 'transparent',
                        color: '#ef4444',
                        '&:hover': {
                          backgroundColor: '#fee2e2'
                        }
                      }}
                    >
                      <Icon
                        icon="mdi:trash-can"
                        style={{
                          fontSize: '1.1rem',
                          color: 'currentColor'
                        }}
                      />
                    </Button>
                  </Box>
                </Box>

                {/* Video File Player */}
                {videoFiles?.files && videoFiles.files.length > 0 ? (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    {videoFiles.files.map((file, index) => (
                      <VideoFilePreview
                        key={file?.fileKey}
                        file={file}
                        index={index}
                        stepObjectId={selectedVideoStepId}
                      />
                    ))}
                  </Box>
                ) : (
                  <Box
                    sx={{
                      padding: '2rem',
                      textAlign: 'center',
                      color: '#94a3b8',
                      backgroundColor: '#f8fafc',
                      borderRadius: '0.5rem'
                    }}
                  >
                    <Icon icon="mdi:inbox-outline" style={{ fontSize: '2rem', marginBottom: '0.5rem' }} />
                    <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                      No video files uploaded yet
                    </Typography>
                  </Box>
                )}
              </Box>
            )}

            {/* Action Buttons */}
            <Box
              sx={{
                display: 'flex',
                gap: '1rem',
                marginTop: '1rem',
                justifyContent: 'space-between'
              }}
            >
              <Button
                variant="contained"
                onClick={handleDeleteCase}
                startIcon={<Icon icon="mdi:delete" />}
                sx={{
                  backgroundColor: '#ef4444',
                  color: '#fff',
                  '&:hover': {
                    backgroundColor: '#dc2626'
                  }
                }}
              >
                Delete Case
              </Button>
              <Box sx={{ display: 'flex', gap: '1rem' }}>
                <Button
                  variant="outlined"
                  onClick={handleCancelEdits}
                  sx={{
                    color: '#64748b',
                    borderColor: '#cbd5e1',
                    '&:hover': {
                      borderColor: '#64748b',
                      backgroundColor: '#f8fafc'
                    }
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  onClick={handleSubmitEdits}
                  startIcon={<Icon icon="mdi:content-save" />}
                  sx={{
                    backgroundColor: 'var(--danger-color)',
                    color: '#fff',
                    '&:hover': {
                      backgroundColor: 'var(--danger-color)'
                    }
                  }}
                >
                  Save Changes
                </Button>
              </Box>
            </Box>
          </>
        )}
      </Container>

      {/* Previous Cases Sidebar (right) */}
      <CasesSidebar
        open={casesSidebarOpen}
        onClose={() => setCasesSidebarOpen(false)}
        skipDispatch={true}
        refreshKey={refreshKey}
      />

      {/* User Cases Sidebar (left) */}
      <UserCaseSidebar
        userId={user?.id}
        open={userCasesSidebarOpen}
        onClose={() => {
          console.log('🔴 RED SIDEBAR: Closing');
          setUserCasesSidebarOpen(false);
        }}
        refreshKey={refreshKey}
        onCaseSelected={(caseItem, caseInfoPayload) => {
          console.log('🔴 RED SIDEBAR: Case selected:', caseInfoPayload);
          // Just close the sidebar, don't navigate away from editor
          setUserCasesSidebarOpen(false);
        }}
      />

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
    </div>
  );
}
