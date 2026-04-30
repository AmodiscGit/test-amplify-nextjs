import React, { useState, useEffect, useRef, useContext } from 'react';
import { useRouter } from 'next/router';
import { useDispatch } from 'react-redux';
import { Box, Typography, TextField, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, Button, CircularProgress } from '@mui/material';
import { Icon } from '@iconify/react';
import AuthGuard from 'src/s48/Security/guards/AuthGuard';
import AclGuard from 'src/s48/Security/guards/AclGuard';
import VFPHeader from 'src/s48ReactComponents/VFPHeader';
import LogoutButton from 'src/s48ReactComponents/LogoutButton';
import CasesSidebar from 'src/s48ReactComponents/CasesSidebar';
import VideoPlayerComponent from 'src/dashboardComponents/VideoPlayerComponent';
import AmoChat from 'src/dashboardComponents/amochat';
import ProcSummaryComponent from 'src/dashboardComponents/ProcSummaryComponent';
import MCQDataComponent from 'src/dashboardComponents/MCQDataComponent';
import WelcomeComponent from 'src/dashboardComponents/WelcomeComponent';
import AnalyticsComponent from 'src/dashboardComponents/AnalyticsComponent';
import DeepDiveComponent from 'src/dashboardComponents/DeepDiveComponent';
import QuickfireComponent from 'src/dashboardComponents/QuickfireComponent';
import { useAuth } from 'src/s48/Hooks/useAuth';
import { useParentNamespaceList } from 'src/s48/Hooks/useLists';
import { useObject } from 'src/s48/Hooks/useObject';
import { clearAllProcessors, resetFileStore } from 'src/s48/FileStorage/store/fileStore';
import { clearCaseInfo } from 'src/s48/Store/slices/caseInfo';
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions';
import S48NotAuthorized from 'src/s48ReactComponents/S48NotAuthorized';
import { AbilityContext } from 'src/s48/Security/AbilityContext';
import SamGuide from 'src/components/SamGuide';

// Child component performs role check only when user is available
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
  
  // Check both SUPER_ROLE and VFP_ACCESS_ROLE
  const superRoles = (process.env.NEXT_PUBLIC_SUPER_ROLES || process.env.NEXT_PUBLIC_SUPER_ROLE || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  
  const vfpRoles = (process.env.NEXT_PUBLIC_VFP_ACCESS_ROLES || process.env.NEXT_PUBLIC_VFP_ACCESS_ROLE || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  
  const allowedSet = new Set([...superRoles, ...vfpRoles]);
  const hasAuthorizedRole = roles.some(r => allowedSet.has(String(r)));
  
  const rolePropPresent = !!(
    userObj && (
      typeof userObj.roles === 'string' || Array.isArray(userObj.roles) ||
      (Array.isArray(userObj.props) && userObj.props.some(p => p && p.key === 'roles'))
    )
  );

  // Show not authorized screen ONLY if:
  // 1. Role check is enabled AND
  // 2. Roles prop exists AND
  // 3. Roles array is NOT empty (i.e., roles have actually loaded) AND
  // 4. User doesn't have an authorized role
  // This prevents showing "not authorized" during initial load or after fresh signup
  const isRoleCheckEnabled = process.env.ENABLE_VFP_ROLE_CHECK !== 'false';
  const shouldShowUnauthorized = 
    isRoleCheckEnabled && 
    rolePropPresent && 
    roles.length > 0 && 
    !hasAuthorizedRole;

  if (shouldShowUnauthorized) {
    return (
      <Box
        sx={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
        }}
      >
        <S48NotAuthorized delaySeconds={3} />
      </Box>
    );
  }

  return null;
}

function HomeVfpCasePage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { user, loading: authLoading, logout } = useAuth();
  
  // Mount role redirect checker when user exists
  const roleCheck = user ? <RoleRedirect user={user} authLoading={authLoading} /> : null;
  const [activeComponent, setActiveComponent] = useState('welcome');
  const [chatMessage, setChatMessage] = useState('');
  const [chatMessages, setChatMessages] = useState([]);
  const [headerVisible, setHeaderVisible] = useState(true);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [casesSidebarOpen, setCasesSidebarOpen] = useState(false);
  const [hasVideoSteps, setHasVideoSteps] = useState(false);

  // 🎯 PERPLEXITY TOKEN TRACKING FOR CHATBOT SESSION
  const perplexityTokenRef = useRef({
    totalTokens: 0,
    totalCost: 0,
    requestCount: 0,
  });

  // Handler for cloud button - navigate back using browser history
  const handleUploadClick = async () => {
    try {
      // Save any pending Perplexity tokens before navigating away
      await savePendingPerplexityTokens();
      
      // Clear all state before navigating back
      await dispatch(clearAllProcessors()).unwrap();
      dispatch(resetFileStore());
      dispatch(clearCaseInfo()); // Clear case creation state
      // Use router.back() to navigate back through browser history
      router.back();
    } catch (err) {
      // If dispatch fails, still try to navigate back
      dispatch(clearCaseInfo()); // Still try to clear case info
      router.back();
    }
  };

  // Handler for logout button - save Perplexity tokens before logging out
  const handleLogout = async () => {
    try {
      // Save any pending Perplexity tokens before logging out
      await savePendingPerplexityTokens();
      // Then logout
      logout();
    } catch (err) {
      console.error('Error saving tokens before logout:', err);
      // Still logout even if token save fails
      logout();
    }
  };

  // Handler for cases sidebar button - save Perplexity tokens before navigating
  const handleCasesSidebarClick = async () => {
    try {
      // Save any pending Perplexity tokens before opening cases sidebar
      await savePendingPerplexityTokens();
      // Then open sidebar
      setCasesSidebarOpen(true);
    } catch (err) {
      console.error('Error saving tokens before cases sidebar:', err);
      // Still open sidebar even if token save fails
      setCasesSidebarOpen(true);
    }
  };

  // Get caseObjectId from URL query parameter (wait for router to be ready)
  const caseObjectId = router.isReady ? router.query.caseId : undefined;

  // State to track when to force load video steps
  const [forceLoadVideos, setForceLoadVideos] = useState(false);

  // Fetch case object data using useObject (only if caseObjectId exists)
  const caseInfo = useObject(caseObjectId || null);

  // Fetch video steps from S48 backend using caseObjectId from URL (only if caseObjectId exists)
  const videoStepsList = useParentNamespaceList({
    parentId: caseObjectId,
    namespace: caseObjectId ? 'AMO.USER.VFP.CASE.STEP' : null,
    stateOnly: !caseObjectId, // Only read state if caseObjectId is not ready
    forceLoad: forceLoadVideos // Force load when caseObjectId becomes available
  });

  // Trigger a force load of videos when caseObjectId first becomes available
  useEffect(() => {
    if (caseObjectId && !forceLoadVideos) {
      setForceLoadVideos(true);
    }
  }, [caseObjectId, forceLoadVideos]);

  // Check if any video steps exist
  useEffect(() => {
    if (videoStepsList?.objects && Array.isArray(videoStepsList.objects)) {
      setHasVideoSteps(videoStepsList.objects.length > 0);
    } else {
      setHasVideoSteps(false);
    }
  }, [videoStepsList]);

  // DEBUG: Log when home-vfp loads and when components change
  useEffect(() => {
    console.log('🏠 HOME-VFP: Mounted/Updated');
    console.log('   caseObjectId:', caseObjectId);
    console.log('   activeComponent:', activeComponent);
    console.log('   hasVideoSteps:', hasVideoSteps);
  }, [caseObjectId, activeComponent, hasVideoSteps]);

  const components = [
    {
      id: 'welcome',
      name: 'Welcome',
      icon: 'mdi:home',
      component: <WelcomeComponent user={user} />
    },
    {
      id: 'video',
      name: 'Video Steps',
      icon: 'mdi:play-circle',
      component: <VideoPlayerComponent caseObjectId={caseObjectId} />
    },
    {
      id: 'summary',
      name: 'Procedure Summary',
      icon: 'mdi:view-dashboard',
      component: <ProcSummaryComponent caseObjectId={caseObjectId} />
    },
    {
      id: 'quickfire',
      name: 'Quickfire',
      icon: 'mdi:lightning-bolt',
      component: <QuickfireComponent caseObjectId={caseObjectId} />
    },
    {
      id: 'deep-dive',
      name: 'Deep Dive',
      icon: 'mdi:magnify',
      component: <DeepDiveComponent caseObjectId={caseObjectId} />
    },
    {
      id: 'files',
      name: 'Multiple Choice Quiz',
      icon: 'mdi:clipboard-list',
      component: <MCQDataComponent caseObjectId={caseObjectId} />
    },
    // add analytics button here for Image analystics features...........................................
    // {
    //   id: 'analytics',
    //   name: 'Analytics',
    //   icon: 'mdi:eye',
    //   component: <AnalyticsComponent />
    // }
  ];

  const handleSendMessage = () => {
    if (chatMessage.trim()) {
      const newMessage = {
        id: Date.now(),
        text: chatMessage.trim(),
        sender: 'user',
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, newMessage]);
      setActiveComponent('chat');
      setChatMessage('');
    }
  };

  const handleNewMessage = (message) => {
    setChatMessages(prev => [...prev, message]);
  };

  const handleClearMessages = () => {
    // Save Perplexity tokens before clearing chat
    savePendingPerplexityTokens();
    setChatMessages([]);
  };

  // 🎯 ACCUMULATE PERPLEXITY TOKENS FROM EACH REQUEST
  const handlePerplexityTokens = (tokenData) => {
    if (!tokenData) return;
    
    const inputTokens = tokenData.inputTokens || 0;
    const outputTokens = tokenData.outputTokens || 0;
    const totalTokens = tokenData.totalTokens || (inputTokens + outputTokens) || 0;
    const cost = tokenData.cost || 0;
    
    // Accumulate tokens
    perplexityTokenRef.current.totalTokens += totalTokens;
    perplexityTokenRef.current.totalCost += cost;
    perplexityTokenRef.current.requestCount += 1;
    
    console.log('💾 [PERPLEXITY-ACCUMULATE] Tokens added:', { 
      inputTokens, 
      outputTokens, 
      totalTokens, 
      cost,
      sessionTotal: perplexityTokenRef.current.totalTokens,
      sessionCost: perplexityTokenRef.current.totalCost,
      requestCount: perplexityTokenRef.current.requestCount,
    });
  };

  // 🎯 SAVE ACCUMULATED PERPLEXITY TOKENS TO BACKEND
  const savePendingPerplexityTokens = async () => {
    // Only save if there are accumulated tokens
    if (perplexityTokenRef.current.totalTokens === 0) {
      console.log('ℹ️ [PERPLEXITY-SAVE] No tokens to save');
      return;
    }

    try {
      const userId = user?.id;
      if (!userId) {
        console.error('[PERPLEXITY-SAVE] Cannot save - no authenticated user');
        return;
      }

      const now = new Date();
      const timestamp = now.toISOString();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const year = String(now.getFullYear());

      // Create Perplexity token tracking object
      const perplexityTokenObj = await objectFunctions.createEmptyObjectV2({
        parentId: userId,
        nameSpace: 'AMO.USER.VFP.TOKEN.TRACKING||CHATBOT',
        name: `CHATBOT-SESSION||${timestamp}`,
        siloA: `userId||${userId}`,
        siloB: `MONTH||${month}`,
        siloC: `YEAR||${year}`,
        siloD: `SESSION||${timestamp.split('T')[0]}`,
        siloE: null,
        siloF: null,
        siloG: null,
      });

      if (!perplexityTokenObj?.obId) {
        console.error('[PERPLEXITY-SAVE] Failed to create Perplexity token object');
        return;
      }

      // Store accumulated token data
      perplexityTokenObj.perplexityTotalTokens = perplexityTokenRef.current.totalTokens;
      perplexityTokenObj.perplexityTotalCost = parseFloat(perplexityTokenRef.current.totalCost);
      perplexityTokenObj.requestCount = perplexityTokenRef.current.requestCount;
      perplexityTokenObj.createdAt = timestamp;

      // Dispatch save via Redux
      dispatch(objectFunctions.saveObject({ object: perplexityTokenObj }));
      
      console.log('✅ [PERPLEXITY-SAVE] Tokens saved:', {
        obId: perplexityTokenObj.obId,
        totalTokens: perplexityTokenRef.current.totalTokens,
        totalCost: perplexityTokenRef.current.totalCost,
        requestCount: perplexityTokenRef.current.requestCount,
      });

      // Reset tokens for next session
      perplexityTokenRef.current = { totalTokens: 0, totalCost: 0, requestCount: 0 };
    } catch (err) {
      console.error('[PERPLEXITY-SAVE] Error saving tokens:', err);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      handleSendMessage();
    }
  };

  const activeComponentData = components.find(c => c.id === activeComponent);

  // Render chat component separately since it's not in the sidebar
  const renderActiveComponent = () => {
    if (activeComponent === 'chat') {
      return <AmoChat messages={chatMessages} onNewMessage={handleNewMessage} onClearMessages={handleClearMessages} onPerplexityTokens={handlePerplexityTokens} />;
    }
    return activeComponentData?.component;
  };

  // Header auto-hide logic (desktop only)
  React.useEffect(() => {
    // Check if device is mobile
    const isMobile = window.innerWidth <= 768;
    if (isMobile) {
      setHeaderVisible(true);
      return; // Don't set up auto-hide on mobile
    }

    let hideTimer;

    const handleMouseMove = (e) => {
      // Show header when mouse is near top (within 100px)
      if (e.clientY <= 100) {
        setHeaderVisible(true);
        clearTimeout(hideTimer);
      } else if (e.clientY > 150) {
        // Hide header after 2 seconds of mouse being away from top
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => {
          setHeaderVisible(false);
        }, 2000);
      }
    };

    const handleMouseLeave = () => {
      // Hide header when mouse leaves window
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        setHeaderVisible(false);
      }, 1000);
    };

    const handleResize = () => {
      // Show header and disable auto-hide if window becomes mobile size
      if (window.innerWidth <= 768) {
        setHeaderVisible(true);
        clearTimeout(hideTimer);
      }
    };

    const handleClick = (e) => {
      // Hide header when clicking away from it (but not on header itself)
      const header = document.querySelector('.s48-header');
      if (header && !header.contains(e.target)) {
        setHeaderVisible(false);
        clearTimeout(hideTimer);
      }
    };

    // Add event listeners
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('click', handleClick);
    window.addEventListener('resize', handleResize);

    // Initial hide timer (only on desktop)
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

  // 🎯 SAVE PERPLEXITY TOKENS ON PAGE UNLOAD
  useEffect(() => {
    const handleBeforeUnload = async (e) => {
      // Save pending tokens before page closes
      if (perplexityTokenRef.current.totalTokens > 0) {
        await savePendingPerplexityTokens();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [dispatch, user?.id]);

  return (
    <AuthGuard fallback={<div>Loading...</div>}>
      <AclGuard aclAbilities={{ action: 'use', subject: 'VFPApp' }}>
        {roleCheck}
        <div className="s48-dashboard">
          {/* Sam guide on completed case page using afterCaseCompleted script */}
          <SamGuide fixedStepKey="afterCaseCompleted" />
          {/* Header */}
          <VFPHeader
            user={user}
            onProfileClick={() => setUserModalOpen(true)}
            onLogout={handleLogout}
            onCasesClick={handleCasesSidebarClick}
            onUploadClick={handleUploadClick}
            headerVisible={headerVisible}
            variant="dashboard"
          />

          {/* Cases Sidebar */}
          {user && (
            <CasesSidebar
              userId={user.id}
              open={casesSidebarOpen}
              onClose={() => setCasesSidebarOpen(false)}
            />
          )}

          {/* Main Container */}
          <div className="s48-main-container">
            {/* Main Content Area */}
            <div className="s48-main-content">
              <div className="s48-content-header">
                <h2 className="s48-content-title">
                  <Icon icon={activeComponent === 'chat' ? 'mdi:chat' : activeComponentData?.icon || 'mdi:home'} style={{ marginRight: '0.5rem' }} />
                  {activeComponent === 'chat' ? 'Chat' : activeComponentData?.name || 'Welcome'}
                </h2>
              </div>
              <div className="s48-content-body">
                {renderActiveComponent()}
              </div>
            </div>

            {/* Sidebar */}
            <div className="s48-sidebar">
              {/* Case Information */}
              <div className="s48-user-info s48-slide-in">
                <h3 className="s48-user-info-title">Case Information</h3>
                <div className="s48-user-info-detail">
                  <strong>Case:</strong> {caseInfo?.props?.find(p => p.key === 'case')?.value || 'Not provided'}
                </div>
                <div className="s48-user-info-detail">
                  <strong>Tutor:</strong> {caseInfo?.props?.find(p => p.key === 'surgeon')?.value || 'Not provided'}
                </div>
                <div className="s48-user-info-detail">
                  <strong>Hospital:</strong> {caseInfo?.props?.find(p => p.key === 'hospital')?.value || 'Not provided'}
                </div>
                <div className="s48-user-info-detail">
                  <strong>Date:</strong> {caseInfo?.props?.find(p => p.key === 'procedureDate')?.value ? new Date(caseInfo.props.find(p => p.key === 'procedureDate').value).toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Not provided'}
                </div>
                <div className="s48-user-info-detail">
                  <strong>Participant:</strong> {caseInfo?.props?.find(p => p.key === 'participant')?.value || 'Not provided'}
                </div>
              </div>

              {/* Component Buttons - Grid Layout */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '8px',
                marginTop: '12px'
              }}>
                {components.map((component, index) => (
                  <button
                    key={component.id}
                    className={`s48-sidebar-button ${activeComponent === component.id ? 'active' : ''} s48-slide-in ${
                      component.id === 'video' && !hasVideoSteps ? 'disabled' : ''
                    }`}
                    onClick={async () => {
                      if (component.id === 'video' && !hasVideoSteps) {
                        return; // Don't allow clicking if no video steps
                      }
                      // Save Perplexity tokens before switching components
                      await savePendingPerplexityTokens();
                      setActiveComponent(component.id);
                    }}
                    onMouseDown={(e) => {
                      if (component.id === 'video' && !hasVideoSteps) return;
                      e.currentTarget.style.opacity = '0.7';
                    }}
                    onMouseUp={(e) => {
                      if (component.id === 'video' && !hasVideoSteps) return;
                      e.currentTarget.style.opacity = component.id === 'video' && !hasVideoSteps ? '0.5' : '1';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.opacity = component.id === 'video' && !hasVideoSteps ? '0.5' : '1';
                    }}
                    disabled={component.id === 'video' && !hasVideoSteps}
                    style={{ 
                      animationDelay: `${index * 50}ms`,
                      opacity: component.id === 'video' && !hasVideoSteps ? 0.5 : 1,
                      cursor: component.id === 'video' && !hasVideoSteps ? 'not-allowed' : 'pointer',
                      transition: 'opacity 0.15s ease',
                      gridColumn: component.id === 'analytics' ? 'span 2' : 'auto',
                    }}
                    title={component.id === 'video' && !hasVideoSteps ? 'No video steps uploaded' : ''}
                  >
                    <div className="s48-sidebar-button-icon">
                      <Icon icon={component.icon} />
                    </div>
                    <span>{component.name}</span>
                  </button>
                ))}
              </div>

              {/* Chat Interface - In Sidebar Grid */}
              <div style={{
                gridColumn: '1 / -1',
                marginTop: '12px',
                position: 'relative'
              }}>
                <textarea
                  className="s48-chat-input"
                  placeholder="Ask a question..."
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  rows="4"
                  style={{
                    width: '100%',
                    padding: '8px 12px 40px 12px',
                    borderRadius: '10px',
                    border: '1px solid #e5e7eb',
                    fontFamily: 'inherit',
                    fontSize: '0.85rem',
                    resize: 'none',
                    boxSizing: 'border-box'
                  }}
                />
                <button
                  className="s48-chat-send"
                  onClick={handleSendMessage}
                  disabled={!chatMessage.trim()}
                  style={{
                    position: 'absolute',
                    bottom: '8px',
                    right: '8px',
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: chatMessage.trim() ? '#10b981' : '#d1d5db',
                    color: 'white',
                    border: 'none',
                    cursor: chatMessage.trim() ? 'pointer' : 'not-allowed',
                    fontSize: '1.2rem',
                    fontWeight: '500',
                    transition: 'background-color 0.2s ease',
                    zIndex: 10,
                    padding: 0
                  }}
                >
                  <Icon icon="mdi:arrow-up" />
                </button>
              </div>
            </div>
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
        </div>
      </AclGuard>
    </AuthGuard>
  );
}

// Lightweight wrapper to avoid calling heavy hooks before auth/router/caseId are ready
export default function HomePage() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [casesSidebarOpen, setCasesSidebarOpen] = useState(false);

  const caseObjectId = router.query.caseId;

  // 🎯 HANDLERS FOR TOKEN SAVING (used in wrapper when no case selected)
  const handleLogout = async () => {
    try {
      // Logout
      logout();
    } catch (err) {
      console.error('Error during logout:', err);
      logout();
    }
  };

  const handleCasesSidebarClick = () => {
    setCasesSidebarOpen(true);
  };

  const savePendingPerplexityTokens = async () => {
    // No tokens to save in wrapper - tokens are only accumulated in HomeVfpCasePage
    return;
  };

  if (authLoading || !router.isReady) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
        <Typography variant="h6" sx={{ ml: 2 }}>
          Loading...
        </Typography>
      </div>
    );
  }

  if (!caseObjectId) {
    return (
      <AuthGuard>
        <div className="s48-dashboard">
          <VFPHeader
            user={user}
            onProfileClick={() => setUserModalOpen(true)}
            onLogout={handleLogout}
            onCasesClick={handleCasesSidebarClick}
            onUploadClick={() => {
              savePendingPerplexityTokens();
              router.back();
            }}
            headerVisible={true}
            variant="dashboard"
          />
          <CasesSidebar userId={user?.id} open={casesSidebarOpen} onClose={() => setCasesSidebarOpen(false)} />
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              height: 'calc(100vh - 64px)',
              textAlign: 'center'
            }}
          >
            <Box>
              <Icon icon="mdi:folder-open-outline" style={{ fontSize: '4rem', color: '#cbd5e1' }} />
              <Typography variant="h5" sx={{ mt: 2, fontWeight: 'bold' }}>
                No Case Selected
              </Typography>
              <Typography variant="body1" sx={{ mt: 1, color: '#64748b' }}>
                Please select a case from the Previous Cases panel (clock-back icon).
              </Typography>
              <Button
                variant="contained"
                startIcon={<Icon icon="mdi:history" />}
                onClick={() => setCasesSidebarOpen(true)}
                sx={{ mt: 3 }}
              >
                View Previous Cases
              </Button>
            </Box>
          </div>
        </div>
      </AuthGuard>
    );
  }

  return <HomeVfpCasePage />;
}

// Component placeholders
function SummaryComponent() {
  return (
    <div className="s48-fade-in" style={{ textAlign: 'center', padding: '2rem' }}>
      <Icon icon="mdi:view-dashboard" style={{ fontSize: '4rem', color: '#0ea5e9', marginBottom: '1rem' }} />
      <Typography variant="h5" sx={{ mb: 2 }}>Procedure Summary</Typography>
      <Typography variant="body2" sx={{ color: '#64748b' }}>
        Procedure Summary component will be implemented here
      </Typography>
    </div>
  );
}

function ChatComponent({ messages }) {
  return (
    <div className="s48-fade-in" style={{ padding: '1rem', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Typography variant="h4" sx={{ mb: 3, color: '#1e293b', textAlign: 'center' }}>
        <Icon icon="mdi:chat" style={{ fontSize: '2rem', marginRight: '0.5rem', verticalAlign: 'middle' }} />
        Chat
      </Typography>

      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '1rem',
        backgroundColor: '#f8fafc',
        borderRadius: '1rem',
        minHeight: '300px'
      }}>
        {messages.length === 0 ? (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            color: '#64748b',
            textAlign: 'center'
          }}>
            <Typography variant="body1">
              No messages yet. Send a message using the chat input below to start the conversation.
            </Typography>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {messages.map((message) => (
              <div key={message.id} style={{
                display: 'flex',
                justifyContent: message.sender === 'user' ? 'flex-end' : 'flex-start'
              }}>
                <div style={{
                  maxWidth: '70%',
                  padding: '0.75rem 1rem',
                  borderRadius: '1rem',
                  backgroundColor: message.sender === 'user' ? '#2563eb' : '#ffffff',
                  color: message.sender === 'user' ? '#ffffff' : '#1e293b',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                  position: 'relative',
                  wordBreak: 'break-word'
                }}>
                  <Typography variant="body1">
                    {message.text}
                  </Typography>
                  <Typography variant="caption" sx={{
                    opacity: 0.7,
                    display: 'block',
                    mt: 0.5,
                    fontSize: '0.7rem'
                  }}>
                    {message.timestamp.toLocaleTimeString()}
                  </Typography>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FilesComponent() {
  return (
    <div className="s48-fade-in" style={{ textAlign: 'center', padding: '2rem' }}>
      <Icon icon="mdi:clipboard-list" style={{ fontSize: '4rem', color: '#8b5cf6', marginBottom: '1rem' }} />
      <Typography variant="h5" sx={{ mb: 2 }}>Multiple Choice Quiz</Typography>
      <Typography variant="body2" sx={{ color: '#64748b' }}>
        Multiple choice quiz component will be implemented here
      </Typography>
    </div>
  );
}

// export default HomePage;