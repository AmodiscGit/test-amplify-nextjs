import React, { useState, useRef } from 'react';
import { useRouter } from 'next/router';
import { useDispatch, useSelector } from 'react-redux';
import { Box, Typography, CircularProgress } from '@mui/material';
import { Icon } from '@iconify/react';
import Swal from 'sweetalert2';
import AuthGuard from 'src/s48/Security/guards/AuthGuard';
import AclGuard from 'src/s48/Security/guards/AclGuard';
import VFPHeader from 'src/s48ReactComponents/VFPHeader';
import CasesSidebar from 'src/s48ReactComponents/CasesSidebar';
import FeedbackCaseSelector from 'src/s48ReactComponents/FeedbackCaseSelector';
import ProcSummaryComponent from 'src/dashboardComponents/ProcSummaryComponent';
import MCQDataComponent from 'src/dashboardComponents/MCQDataComponent';
import DeepDiveComponent from 'src/dashboardComponents/DeepDiveComponent';
import QuickfireComponent from 'src/dashboardComponents/QuickfireComponent';
import SelectableAIOutput from 'src/s48ReactComponents/SelectableAIOutput';
import CorrectionsPanel from 'src/s48ReactComponents/CorrectionsPanel';
import { useAuth } from 'src/s48/Hooks/useAuth';
import { useCorrections } from 'src/s48/Hooks/useCorrections';
import { useListByNameSpace } from 'src/s48/Hooks/useListByNameSpace';
import { clearAllProcessors, resetFileStore } from 'src/s48/FileStorage/store/fileStore';
import { clearCaseInfo } from 'src/s48/Store/slices/caseInfo';
import { useParentList } from '../../src/s48/Hooks/useLists';
import { parseGeminiAnalysis } from 'src/utils/parseGeminiAnalysis';

function FeedbackPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { user, loading: authLoading, logout } = useAuth();
  const caseInfo = useSelector(state => state.caseInfo || {});
  const [headerVisible, setHeaderVisible] = useState(true);
  const [casesSidebarOpen, setCasesSidebarOpen] = useState(false);
  const [caseSelectorOpen, setCaseSelectorOpen] = useState(false);
  const [activeComponent, setActiveComponent] = useState('summary');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Use the corrections hook
  const {
    corrections,
    addCorrection,
    updateCorrection,
    deleteCorrection,
    toggleHighlight,
    clearAllCorrections,
  } = useCorrections();

  // Get caseObjectId from Redux store
  const caseObjectId = caseInfo?.caseObjectId;

  // Handler for when corrections are saved - clear corrections and refresh data
  const handleSaveCompleteAndRefresh = () => {
    clearAllCorrections();
    // Trigger a refetch of the AIOUTPUTS data by incrementing refresh counter
    setRefreshTrigger(prev => prev + 1);
  };

  // Determine if user is the case creator
  const isCreator = user?.id === caseInfo.creator;

  // Debug logging for isCreator calculation
  React.useEffect(() => {
    console.log('=== feedback.js isCreator Calculation ===');
    console.log('user?.id:', user?.id);
    console.log('caseInfo.creator:', caseInfo.creator);
    console.log('isCreator result:', isCreator);
    console.log('Should show "Corrections" button:', isCreator);
  }, [user?.id, caseInfo.creator, isCreator]);

  // Log user ID when case is selected
  React.useEffect(() => {
    if (caseObjectId) {
      console.log('Case selected - Current User ID:', user?.id);
      console.log('case info creator:', caseInfo.creator ?? 'no creator set');

      // Check if user is the case creator
      if (user?.id && caseInfo.creator) {
        if (user.id !== caseInfo.creator) {
          // User did not create this case
          Swal.fire({
            title: 'Welcome to Feedback',
            text: 'You did not create this case, but please feel free to make suggestions by correcting the text.',
            icon: 'info',
            confirmButtonText: 'Got it',
          });
        } else {
          // User is the creator
          Swal.fire({
            title: 'Welcome Back',
            text: 'This is your case that you created. Please go ahead and correct this document to your preference.',
            icon: 'info',
            confirmButtonText: 'Got it',
          });
        }
      }
    }
  }, [caseObjectId, user?.id, caseInfo.creator]);

  // Load AI outputs (contains analysisData)
  const outputsList = useParentList({ parentId: caseObjectId}).items;
console.log('Outputs List:', outputsList);
  // Extract AIOUTPUTS object from outputsList
  const getAiOutputsObject = () => {
    if (!outputsList || outputsList.length === 0) return undefined;
    
    for (let i = 0; i < outputsList.length; i++) {
      const obj = outputsList[i];
      if (obj?.nameSpace === 'AMO.USER.VFP.CASE.AIOUTPUTS' && obj?.analysisData) {
        return obj;
      }
    }
    return undefined;
  };

  const aiOutputsObject = getAiOutputsObject();

  // Extract RAW analysisData (for corrections - needs the full unparsed structure)
  const getRawAnalysisData = () => {
    if (!outputsList || outputsList.length === 0) return undefined;
    
    // Find AIOUTPUTS object with analysisData
    for (let i = 0; i < outputsList.length; i++) {
      const obj = outputsList[i];
      
      if (obj?.nameSpace === 'AMO.USER.VFP.CASE.AIOUTPUTS' && obj?.analysisData) {
        try {
          const analysisStr = typeof obj.analysisData === 'string' 
            ? obj.analysisData 
            : JSON.stringify(obj.analysisData);
          const rawData = JSON.parse(analysisStr);
          console.log('[feedback.js] Raw analysisData structure:', {
            hasAnalysis: !!rawData.analysis,
            hasJobId: !!rawData.jobId,
            hasSections: !!rawData.sections,
            analysisHasSections: !!rawData.analysis?.sections,
          });
          return rawData;
        } catch (e) {
          console.error('[feedback.js] Error parsing raw analysisData:', e);
          return undefined;
        }
      }
    }
    return undefined;
  };

  const rawAnalysisData = getRawAnalysisData();

  // Extract analysisData from outputsList (parsed for display)
  const getAnalysisData = () => {
    if (!outputsList || outputsList.length === 0) return undefined;
    
    // Find AIOUTPUTS object with analysisData
    for (let i = 0; i < outputsList.length; i++) {
      const obj = outputsList[i];
      
      if (obj?.nameSpace === 'AMO.USER.VFP.CASE.AIOUTPUTS' && obj?.analysisData) {
        try {
          console.log('[feedback.js] Found AIOUTPUTS object, parsing analysisData');
          const analysisStr = typeof obj.analysisData === 'string' 
            ? obj.analysisData 
            : JSON.stringify(obj.analysisData);
          const rawData = JSON.parse(analysisStr);
          const parsedAnalysis = parseGeminiAnalysis(rawData);
          console.log('[feedback.js] ✅ Successfully parsed AIOUTPUTS analysisData');
          return parsedAnalysis;
        } catch (e) {
          console.error('[feedback.js] Error parsing AIOUTPUTS analysisData:', e);
          console.error('[feedback.js] Raw analysisData:', obj.analysisData);
          return undefined;
        }
      }
    }

    console.warn('[feedback.js] ⚠️ No AIOUTPUTS object with analysisData found');
    return undefined;
  };

  const analysisData = getAnalysisData();

  // Handle text selection from AI outputs
  const handleSelectionMade = (selection) => {
    addCorrection({
      selectedText: selection.selectedText,
      originalText: selection.selectedText, // Will be edited by user
      aiOutputType: selection.aiOutputType,
      aiOutputId: selection.aiOutputId,
      context: selection.context, // Pass context info about where text was selected from
    });

    // Clear selection on next tick to hide both inner and outer SelectableAIOutput menus
    setTimeout(() => {
      if (window.getSelection) {
        window.getSelection().removeAllRanges();
      }
    }, 0);
  };

  // Components available in feedback
  const components = [
    {
      id: 'summary',
      name: 'Procedure Summary',
      icon: 'mdi:view-dashboard',
      component: <ProcSummaryComponent key={`summary-${refreshTrigger}`} caseObjectId={caseObjectId} />
    },
    {
      id: 'quickfire',
      name: 'Quickfire',
      icon: 'mdi:lightning-bolt',
      component: <QuickfireComponent key={`quickfire-${refreshTrigger}`} caseObjectId={caseObjectId} />
    },
    {
      id: 'deep-dive',
      name: 'Deep Dive',
      icon: 'mdi:magnify',
      component: <DeepDiveComponent key={`deep-dive-${refreshTrigger}`} caseObjectId={caseObjectId} />
    },
    {
      id: 'files',
      name: 'Multiple Choice Quiz',
      icon: 'mdi:clipboard-list',
      component: <MCQDataComponent key={`mcq-${refreshTrigger}`} caseObjectId={caseObjectId} onSelectionMade={handleSelectionMade} isCreator={isCreator} disableShuffle={true} />
    }
  ];

  // Handler for profile button - show user details
  const handleProfileClick = () => {
    if (user) {
      Swal.fire({
        title: 'User Profile',
        html: `
          <div style="text-align: left;">
            <p><strong>Name:</strong> ${user.name || 'N/A'}</p>
            <p><strong>Email:</strong> ${user.email || 'N/A'}</p>
            <!-- <p><strong>User ID:</strong> ${user.id || 'N/A'}</p> -->
            <p><strong>Groups:</strong> ${user.groups ? user.groups.join(', ') : 'N/A'}</p>
          </div>
        `,
        icon: 'info',
        confirmButtonText: 'Close',
      });
    }
  };

  // Handler for cloud button - navigate back using browser history
  const handleUploadClick = async () => {
    try {
      // Clear all state before navigating back
      await dispatch(clearAllProcessors()).unwrap();
      dispatch(resetFileStore());
      dispatch(clearCaseInfo());
      router.back();
    } catch (err) {
      dispatch(clearCaseInfo());
      router.back();
    }
  };

  // Header auto-hide logic (desktop only)
  React.useEffect(() => {
    const isMobile = window.innerWidth <= 768;
    if (isMobile) {
      setHeaderVisible(true);
      return;
    }

    let hideTimer;

    const handleMouseMove = (e) => {
      if (e.clientY <= 100) {
        setHeaderVisible(true);
        clearTimeout(hideTimer);
      } else if (e.clientY > 150) {
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => {
          setHeaderVisible(false);
        }, 2000);
      }
    };

    const handleMouseLeave = () => {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        setHeaderVisible(false);
      }, 1000);
    };

    const handleResize = () => {
      if (window.innerWidth <= 768) {
        setHeaderVisible(true);
        clearTimeout(hideTimer);
      }
    };

    const handleClick = (e) => {
      const header = document.querySelector('.s48-header');
      if (header && !header.contains(e.target)) {
        setHeaderVisible(false);
        clearTimeout(hideTimer);
      }
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('click', handleClick);
    window.addEventListener('resize', handleResize);

    hideTimer = setTimeout(() => {
      setHeaderVisible(false);
    }, 3000);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('click', handleClick);
      window.removeEventListener('resize', handleResize);
      clearTimeout(hideTimer);
    };
  }, []);

  return (
    <AuthGuard fallback={<div>Loading...</div>}>
      <AclGuard aclAbilities={{ action: 'use', subject: 'VFPApp' }}>
        <div className="s48-dashboard">
          {/* Header */}
          <VFPHeader
            user={user}
            onProfileClick={handleProfileClick}
            onLogout={logout}
            onCasesClick={() => setCasesSidebarOpen(true)}
            onUploadClick={handleUploadClick}
            headerVisible={headerVisible}
            variant="dashboard"
            headerTitle="AMODISC VFP - Feedback Page"
          />

          {/* Cases Sidebar */}
          {user && (
            <CasesSidebar
              userId={user.id}
              open={casesSidebarOpen}
              onClose={() => setCasesSidebarOpen(false)}
            />
          )}

          {/* Feedback Case Selector */}
          <FeedbackCaseSelector
            open={caseSelectorOpen}
            onClose={() => setCaseSelectorOpen(false)}
          />

          {/* Main Container */}
          <div className="s48-main-container">
            {/* Main Content Area */}
            <div className="s48-main-content">
              <div className="s48-content-header">
                <h2 className="s48-content-title">
                  <Icon icon={components.find(c => c.id === activeComponent)?.icon || 'mdi:comment-multiple'} style={{ marginRight: '0.5rem' }} />
                  {components.find(c => c.id === activeComponent)?.name || 'VFP-Feedback'}
                </h2>
              </div>
              <div className="s48-content-body">
                {caseInfo?.caseObjectId ? (
                  <SelectableAIOutput
                    aiOutputType={activeComponent}
                    aiOutputId={caseObjectId}
                    onSelectionMade={handleSelectionMade}
                    isCreator={isCreator}
                  >
                    {components.find(c => c.id === activeComponent)?.component}
                  </SelectableAIOutput>
                ) : (
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '100%',
                    textAlign: 'center',
                    gap: '1rem'
                  }}>
                    <Icon icon="mdi:folder-multiple" style={{
                      fontSize: '4rem',
                      color: 'var(--success-color)',
                      opacity: 0.8
                    }} />
                    <h3 style={{
                      color: '#1e293b',
                      fontSize: '1.25rem',
                      fontWeight: '600',
                      margin: 0
                    }}>
                      Please select a case to proceed
                    </h3>
                    <p style={{
                      color: '#64748b',
                      fontSize: '0.95rem',
                      margin: 0,
                      maxWidth: '300px'
                    }}>
                      Use the "Select Case" button to choose a case and provide corrections.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar */}
            <div className="s48-sidebar">
              {/* Feedback Information - Fixed at top */}
              <div className="s48-user-info s48-slide-in s48-sticky-header">
                <h3 className="s48-user-info-title">{isCreator ? 'Corrections' : 'Feedback & Suggestions'}</h3>
                {caseInfo?.caseObjectId ? (
                  <>
                    <div className="s48-user-info-detail">
                      <strong>Case:</strong> {caseInfo.case || 'N/A'}
                    </div>
                    <div className="s48-user-info-detail">
                      <strong>Tutor:</strong> {caseInfo.surgeon || 'N/A'}
                    </div>
                    <div className="s48-user-info-detail">
                      <strong>Hospital:</strong> {caseInfo.hospital || 'N/A'}
                    </div>
                    <div className="s48-user-info-detail">
                      <strong>Date:</strong> {caseInfo.procedureDate || 'N/A'}
                    </div>
                    <div className="s48-user-info-detail">
                      <strong>Participant:</strong> {caseInfo.participant || 'N/A'}
                    </div>
                  </>
                ) : (
                  <div className="s48-user-info-detail">
                    <strong>Status:</strong> Select a case to begin
                  </div>
                )}
              </div>

              {/* Scrollable Section - Buttons and Corrections */}
              <div className="s48-sidebar-scrollable">
                {/* Select Case Button - Full Width */}
                <button
                  className="s48-sidebar-button s48-slide-in"
                  onClick={() => setCaseSelectorOpen(true)}
                  style={{
                    animationDelay: '50ms',
                    transition: 'opacity 0.15s ease',
                    gridColumn: '1 / -1',
                  }}
                >
                  <div className="s48-sidebar-button-icon">
                    <Icon icon="mdi:folder-multiple" style={{ color: 'var(--success-color)' }} />
                  </div>
                  <span>Select Case</span>
                </button>

                {/* Component Buttons - Grid Layout */}
                {components.map((component, index) => (
                  <button
                    key={component.id}
                    className={`s48-sidebar-button ${activeComponent === component.id ? 'active' : ''} s48-slide-in`}
                    onClick={() => setActiveComponent(component.id)}
                    onMouseDown={(e) => {
                      e.currentTarget.style.opacity = '0.7';
                    }}
                    onMouseUp={(e) => {
                      e.currentTarget.style.opacity = '1';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.opacity = '1';
                    }}
                    style={{ 
                      animationDelay: `${(index + 1) * 50}ms`,
                      transition: 'opacity 0.15s ease',
                    }}
                  >
                    <div className="s48-sidebar-button-icon">
                      <Icon icon={component.icon} />
                    </div>
                    <span>{component.name}</span>
                  </button>
                ))}

                {/* Corrections Panel Container - Show only after case is selected */}
                {caseObjectId ? (
                  <div className="s48-sidebar-corrections-container">
                    <CorrectionsPanel
                      corrections={corrections}
                      onUpdateCorrection={updateCorrection}
                      onDeleteCorrection={deleteCorrection}
                      onToggleHighlight={toggleHighlight}
                      onSaveComplete={handleSaveCompleteAndRefresh}
                      caseObjectId={caseObjectId}
                      userId={user?.id}
                      isCreator={isCreator}
                      originalAnalysisData={rawAnalysisData}
                      aiOutputsObject={aiOutputsObject}
                    />
                  </div>
                ) : (
                  <div className="s48-sidebar-corrections-container" style={{ minHeight: '250px' }} />
                )}
              </div>
            </div>
          </div>
        </div>
      </AclGuard>
    </AuthGuard>
  );
}

// Export the main component
export default FeedbackPage;
