'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Box, Button, Paper, Typography, IconButton, CircularProgress, Tooltip } from '@mui/material';
import { Icon } from '@iconify/react';
import Swal from 'sweetalert2';
import { useParentList } from '../s48/Hooks/useLists';
import { useFileStore, useSignedFileUrl } from "../s48/Hooks";
import { useObject } from '../s48/Hooks/useObject';
import { useAuth } from '../s48/Hooks/useAuth';
import { store } from 'src/store';
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions';
import ReportVideoModal from '../s48ReactComponents/ReportVideoModal';
import { createVideoReport, checkAutoHideThreshold, sendAutoHideNotification } from '../services/videoReportService';
import ContentClassificationWarning from './ContentClassificationWarning';
import { requiresWarning, getContentLevelById } from '../config/contentLevelConfig';


// Component for each video button that handles its own data fetching
const VideoButton = React.memo(({ obId, index, isActive, onVideoSelect, isHidden }) => {
  // Performance timing for debugging 5+ minute delays
  const startTime = useRef(Date.now());
  
  // Log parameters for debugging
  useEffect(() => {
    console.log(`🎬 VideoButton rendering with obId:`, obId, `fileGroup: VIDEO, isHidden: ${isHidden}`);
  }, [obId, isHidden]);
  
  // Get full object details using useObject
  const element = useObject(obId); // useObject returns the object directly, not wrapped in .obj
  
  // Log when element loads
  useEffect(() => {
    if (element) {
      const elapsed = Date.now() - startTime.current;
      console.log(`⏱️ VideoButton[${obId}] useObject took ${elapsed}ms`);
    }
  }, [element, obId]);
  
  // Get signed URL for video (skip if hidden)
  const { url, ensuring } = useSignedFileUrl({ 
    obId: isHidden ? null : obId,
    fileGroup: 'VIDEO', 
    index: 0 
  });
  
  // Log when URL resolves
  useEffect(() => {
    if (url) {
      const elapsed = Date.now() - startTime.current;
      console.log(`⏱️ VideoButton[${obId}] useSignedFileUrl took ${elapsed}ms`);
    }
  }, [url, obId]);
  
  // Extract title from props array, with fallbacks
  const getTitleFromProps = (obj) => {
    if (!obj?.props) return null;
    const titleProp = obj.props.find(p => p.key === 'title');
    return titleProp?.value;
  };
  
  const videoName = getTitleFromProps(element) || element?.title || element?.name || obId || `Video ${index + 1}`;
  const isUnavailable = !url && !ensuring;
  const isUrlLoading = ensuring; 
  const isElementLoading = !element; 
  
  // Early return if still loading to reduce render complexity
  if (isElementLoading && isUrlLoading) {
    return (
      <Button variant="contained" disabled sx={{ minWidth: '200px', opacity: 0.5, display: 'flex', alignItems: 'center', gap: '8px' }}>
        <CircularProgress size={20} sx={{ color: 'rgba(255, 255, 255, 0.7)' }} />
        Loading...
      </Button>
    );
  }
  
  const handleClick = () => {
    if (isHidden) {
      // Show blocked alert
      Swal.fire({
        title: 'Video Blocked',
        html: '<p>This video is currently blocked and under review due to community reports.</p><p style="margin-top: 1rem; font-size: 0.9rem;">If you believe this is an error, please contact us at <strong>info@amodisc.com</strong></p>',
        icon: 'warning',
        confirmButtonText: 'OK',
        confirmButtonColor: '#ef4444'
      });
    } else if (!isUnavailable && url) {
      // Extract content level from props if available
      const contentLevel = element?.contentLevel ? parseInt(element.contentLevel) :
                          (element?.props?.find(p => p.key === 'contentLevel')?.value ? parseInt(element.props.find(p => p.key === 'contentLevel').value) : 1);
      
      onVideoSelect({
        name: videoName,
        url: url,
        obId: obId,
        contentLevel: contentLevel,
        title: videoName,
        status: element?.status || 'ACTIVE'
      });
    }
  };
  
  return (
    <Button
      variant="contained"
      disabled={!isHidden && (isUnavailable || isUrlLoading)}
      onClick={handleClick}
      sx={{
        backgroundColor: isHidden ? 'rgba(239, 68, 68, 0.3)' : 'rgba(255, 255, 255, 0.1)',
        border: isActive ? '2px solid #1976d2' : isHidden ? '2px solid #ef4444' : '2px solid transparent',
        color: isHidden ? '#fca5a5' : isActive ? '#1976d2' : '#d1d5db',
        minWidth: '200px',
        padding: '12px 16px',
        textTransform: 'none',
        opacity: isUrlLoading ? 0.7 : isHidden ? 0.8 : 1,
        textShadow: isActive ? '1px 1px 1px rgba(255,255,255,1)' : '1px 1px 1px rgba(0,0,0,1)',
        fontWeight: 'normal',
        justifyContent: 'flex-start',
        textAlign: 'left',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        cursor: isHidden ? 'pointer' : 'default',
        '&:hover': {
          backgroundColor: isHidden ? 'rgba(239, 68, 68, 0.4)' : 'rgba(255, 255, 255, 0.2)',
        },
      }}
    >
      {isHidden ? (
        <>
          <Icon icon="mdi:alert-circle" style={{ fontSize: '20px', color: '#ef4444' }} />
          <span>{videoName} (Blocked)</span>
        </>
      ) : isUrlLoading ? (
        <>
          <CircularProgress size={20} sx={{ color: 'rgba(255, 255, 255, 0.7)' }} />
          <span>{videoName} (Loading...)</span>
        </>
      ) : isUnavailable ? (
        <>
          <CircularProgress size={20} sx={{ color: 'rgba(255, 255, 255, 0.5)' }} />
          <span>{videoName} (Uploading...)</span>
        </>
      ) : (
        videoName
      )}
    </Button>
  );
});

// Hardcoded video data - fallback (not used with VideoButton approach)
const vD = [
  {
    name: "demo video 1",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"
  },
  {
    name: "demo video 2",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4"
  },
  {
    name: "demo video 3",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"
  },
  {
    name: "demo video 4",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4"
  }
];

export default function VideoPlayerComponent({ caseObjectId }) {
  const componentStartTime = useRef(Date.now());
  const { user } = useAuth();
  
  // Report modal state - store only the ID to avoid plain object serialization
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportingVideoStepId, setReportingVideoStepId] = useState(null);
  const [reportError, setReportError] = useState(null);
  const [existingReportsForVideo, setExistingReportsForVideo] = useState([]);
  
  // Content classification warning state
  const [warningOpen, setWarningOpen] = useState(false);
  const [warningVideoId, setWarningVideoId] = useState(null);
  const [warningVideoTitle, setWarningVideoTitle] = useState('');
  const [warningContentLevel, setWarningContentLevel] = useState(null);
  const [pendingVideoToPlay, setPendingVideoToPlay] = useState(null);
  
  // Session-based tracking of acknowledged content warnings (reset on page reload)
  const acknowledgedVideosRef = useRef(new Set());
  
  // Always call useObject with reportingVideoStepId - hook handles null gracefully
  // This gives us the S48 instance with all methods bound

  
  // Fetch existing reports for the video being reported
  const videoReportsList = useParentList({
    parentId: reportingVideoStepId,
    stateOnly: !reportingVideoStepId
  });

  // Update existing reports when video changes
  useEffect(() => {
    if (videoReportsList?.objects) {
      const reports = videoReportsList.objects.filter(
        r => r.nameSpace === 'AMO.USER.VFP.CASE.STEP.REPORT'
      );
      setExistingReportsForVideo(reports);
      console.log(`📊 Fetched ${reports.length} existing reports for video ${reportingVideoStepId}`);
    } else {
      setExistingReportsForVideo([]);
    }
  }, [videoReportsList?.objects, reportingVideoStepId]);
  
  const videoStepsList = useParentList({
    parentId: caseObjectId,
    stateOnly: !caseObjectId
  });
  
  // Get all video steps (including hidden ones)
  const allVideoSteps = useMemo(() => {
    if (videoStepsList?.objects && Array.isArray(videoStepsList.objects)) {
      return videoStepsList.objects.filter(step => 
        step.nameSpace === 'AMO.USER.VFP.CASE.STEP'
      );
    }
    return [];
  }, [videoStepsList?.objects]);
  
  // Separate visible and hidden videos
  const filteredVideoSteps = useMemo(() => {
    return allVideoSteps.filter(step => step.status !== 'HIDDEN');
  }, [allVideoSteps]);
  
  const hiddenVideoSteps = useMemo(() => {
    return allVideoSteps.filter(step => step.status === 'HIDDEN');
  }, [allVideoSteps]);
  
  // Combine for rendering: visible first, then hidden
  const allVideoStepsForRender = useMemo(() => {
    return [...filteredVideoSteps, ...hiddenVideoSteps];
  }, [filteredVideoSteps, hiddenVideoSteps]);
  
  // Log when video steps list loads
  useEffect(() => {
    if (allVideoStepsForRender?.length > 0) {
      const elapsed = Date.now() - componentStartTime.current;
      console.log(`⏱️ VideoPlayerComponent: got ${allVideoStepsForRender.length} total video steps (${filteredVideoSteps.length} visible, ${hiddenVideoSteps.length} hidden)`);
    }
  }, [allVideoStepsForRender?.length, filteredVideoSteps.length, hiddenVideoSteps.length]);
  
  const ready = Boolean(filteredVideoSteps?.length > 0); 
  
  // State for video player
  const [currentVideo, setCurrentVideo] = useState(null);
  const [showControls, setShowControls] = useState(true);
  const [showButtons, setShowButtons] = useState(true);
  const videoRef = useRef(null);
  const controlsTimeoutRef = useRef(null);
  const buttonsTimeoutRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);

  // Log showButtons state changes
  useEffect(() => {
    console.log('showButtons state changed to:', showButtons);
  }, [showButtons]);

  // Detect mobile view
  useEffect(() => {
    console.log('Mobile detection effect running');
    const checkMobile = () => {
      const isMob = window.innerWidth <= 768;
      console.log('checkMobile called:', window.innerWidth, 'isMobile:', isMob);
      setIsMobile(isMob);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  
  // Extract obIds from the video steps list (including hidden ones)
  // Extract obIds from the video steps list (including hidden ones so they show warning icon)
  const elementObIds = useMemo(() => {
    if (allVideoStepsForRender && Array.isArray(allVideoStepsForRender)) {
      return allVideoStepsForRender.map(step => ({
        obId: step?.obId,
        isHidden: step?.status === 'HIDDEN'
      })).filter(item => item.obId);
    }
    return [];
  }, [allVideoStepsForRender]);
  
  const handleVideoSelect = (video) => {
    console.log('Video button pressed:', video.name);
    
    // Check if video is hidden - show alert instead
    if (video?.status === 'HIDDEN') {
      Swal.fire({
        icon: 'warning',
        title: 'Video Blocked',
        text: video?.hideReason || 'This video has been blocked from viewing due to policy violations or user reports.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#ff9800',
      });
      return;
    }
    
    // Check for content classification warning requirement
    const contentLevel = video?.contentLevel ? parseInt(video.contentLevel) : 
                       (video?.props?.find(p => p.key === 'contentLevel')?.value ? parseInt(video.props.find(p => p.key === 'contentLevel').value) : 1);
    
    console.log(`📊 Video content level: ${contentLevel}`);
    
    if (requiresWarning(contentLevel) && !acknowledgedVideosRef.current.has(video.obId)) {
      // Show warning modal instead of playing immediately
      console.log(`⚠️ Showing content warning for Level ${contentLevel} video`);
      setWarningVideoId(video.obId);
      setWarningVideoTitle(video.name || video.title || 'This video');
      setWarningContentLevel(contentLevel);
      setPendingVideoToPlay(video);
      setWarningOpen(true);
      return;
    }
    
    // Play video directly (Level 1 or already acknowledged Level 2/3)
    console.log('▶️ Playing video (no warning needed or already acknowledged)');
    setCurrentVideo(video);
    // Small delay to ensure video element updates before trying to play
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.load();
      }
    }, 100);
    
    if (isMobile) {
      console.log('Mobile: Hiding buttons, keeping controls for 2s');
      // Hide buttons immediately
      setShowButtons(false);
      // Keep controls visible for 2 seconds
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
      setShowControls(true);
      controlsTimeoutRef.current = setTimeout(() => {
        console.log('2s elapsed: hiding controls');
        setShowControls(false);
      }, 2000);
    }
  };

  const handleWarningAcknowledge = () => {
    // User acknowledged the warning - add to acknowledged set and play video
    console.log(`✅ User acknowledged content warning for video ${warningVideoId}`);
    if (warningVideoId) {
      acknowledgedVideosRef.current.add(warningVideoId);
    }
    setWarningOpen(false);
    
    // Play the pending video
    if (pendingVideoToPlay) {
      setCurrentVideo(pendingVideoToPlay);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.load();
        }
      }, 100);
      
      if (isMobile) {
        setShowButtons(false);
        setShowControls(true);
        if (controlsTimeoutRef.current) {
          clearTimeout(controlsTimeoutRef.current);
        }
        controlsTimeoutRef.current = setTimeout(() => {
          setShowControls(false);
        }, 2000);
      }
    }
    
    // Clean up
    setWarningVideoId(null);
    setWarningVideoTitle('');
    setWarningContentLevel(null);
    setPendingVideoToPlay(null);
  };

  const handleWarningCancel = () => {
    // User cancelled - don't play video
    console.log('❌ User cancelled content warning');
    setWarningOpen(false);
    setWarningVideoId(null);
    setWarningVideoTitle('');
    setWarningContentLevel(null);
    setPendingVideoToPlay(null);
  };

  const toggleFullscreen = () => {
    if (videoRef.current) {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else {
        videoRef.current.requestFullscreen();
      }
    }
  };

  const handleReportClick = (videoStep) => {
    // Store only the ID, not the object - useObject hook will fetch the fresh S48 instance
    setReportingVideoStepId(videoStep.obId);
    setReportModalOpen(true);
    setReportError(null);
  };

  const handleReportSubmit = async (reportData) => {
    try {
      // Get the S48 instance from filteredVideoSteps - already fetched via useParentList
      const reportingVideoStep = filteredVideoSteps.find(step => step.obId === reportingVideoStepId);
      
      if (!reportingVideoStep) {
        throw new Error('Video step not found');
      }
      
      console.log('videoStepToUse for report ready to send:', reportingVideoStep?.obId);
      
      // Create report in S48 with existing reports for auto-hide threshold checking
      const report = await createVideoReport({
        ...reportData,
        videoStep: reportingVideoStep,  // ✅ S48 instance from filteredVideoSteps
        reports: existingReportsForVideo // Pass existing reports so service can check threshold
      });
      console.log('✅ Report created successfully:', report.obId);

      // Now check auto-hide threshold and hide if needed
      await checkAndAutoHideIfThresholdMet({
        videoStep: reportingVideoStep,
        reports: existingReportsForVideo,
        newReportCreatorEmail: report.creatorEmail
      });

      // Close modal
      setReportModalOpen(false);
      setReportingVideoStepId(null);
      setExistingReportsForVideo([]);
    } catch (err) {
      console.error('❌ Error submitting report:', err);
      setReportError(err.message || 'Failed to submit report');
      throw err; // Re-throw so modal can handle it
    }
  };

  /**
   * Check if video should be auto-hidden based on reports
   */
  const checkAndAutoHideIfThresholdMet = async ({
    videoStep,
    reports = [],
    newReportCreatorEmail = null
  }) => {
    try {
      if (!reports || reports.length === 0) {
        console.log('ℹ️ No reports passed - auto-hide check skipped');
        return;
      }

      console.log(`📊 Checking auto-hide for video ${videoStep?.obId}: ${reports.length} reports`);

      // Check threshold
      const { shouldHide, reason } = checkAutoHideThreshold(reports);

      if (shouldHide) {
        console.log('🔴 Auto-hide threshold reached:', reason);
        
        // Use the passed videoStep object - already a proper S48 instance
        if (videoStep && videoStep.obId) {
          await autoHideVideo({
            videoStep,
            autoHideReason: reason,
            creatorEmail: newReportCreatorEmail
          });
        }
      }
    } catch (err) {
      console.error('❌ Error checking auto-hide threshold:', err);
    }
  };

  /**
   * Hide a video step and notify uploader
   * Component version - fetches fresh S48 instance and has access to hooks
   */
  const autoHideVideo = async ({
    videoStep,
    autoHideReason,
    creatorEmail
  }) => {
    console.log('autoHideVideo called with videoStepId:', videoStep?.obId ?? 'null', 'Reason:', autoHideReason ?? 'null');

    try {
      if (!videoStep || !videoStep.obId) {
        console.warn('⚠️ videoStep is null/undefined in autoHideVideo, skipping auto-hide');
        return;
      }

      console.log('🔒 Auto-hiding video step:', videoStep.obId, 'Reason:', autoHideReason);

      // videoStep is already a fresh S48 instance from fetchObject - has all methods
      const updatedVideoStep = videoStep.clone();
      
      // Update video step status to HIDDEN
      updatedVideoStep.status = 'HIDDEN';
      updatedVideoStep.hiddenAt = new Date().toISOString();
      updatedVideoStep.hideReason = autoHideReason;

      console.log('💾 Saving auto-hidden video step:', updatedVideoStep.obId);
      // Save updated video step using store.dispatch (S48 pattern)
      await store.dispatch(objectFunctions.saveObject({ object: updatedVideoStep }));

      console.log('✅ Video auto-hidden:', updatedVideoStep.obId, autoHideReason);

      // Send email notification to creator if email exists
      if (creatorEmail) {
        await sendAutoHideNotification({
          uploaderEmail: creatorEmail,
          uploaderName: creatorEmail,
          videoTitle: updatedVideoStep.objName || 'Untitled Video',
          reason: autoHideReason
        });
      }
    } catch (err) {
      console.error('❌ Error auto-hiding video:', err);
      throw err;
    }
  };

  return (
    <>
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          height: '100vh',
          maxHeight: '80vh',
          background: currentVideo 
            ? '#000' 
            : 'radial-gradient(ellipse at center right, #333 0%, #000 70%)',
          borderRadius: 2,
          overflow: 'hidden',
          '&:hover': {
            '& .video-controls': {
              opacity: 1
            }
          }
        }}
        onMouseMove={() => setShowControls(true)}
        onMouseLeave={() => {
          if (controlsTimeoutRef.current) {
            clearTimeout(controlsTimeoutRef.current);
          }
          const hideDelay = isMobile ? 500 : 1000;
          controlsTimeoutRef.current = setTimeout(() => setShowControls(false), hideDelay);
        }}
        onTouchStart={() => {
          console.log('Touch start on video area');
          setShowControls(true);
          setShowButtons(true);
          // Clear any pending hide timeouts
          if (controlsTimeoutRef.current) {
            clearTimeout(controlsTimeoutRef.current);
          }
          if (buttonsTimeoutRef.current) {
            clearTimeout(buttonsTimeoutRef.current);
          }
        }}
        onTouchEnd={() => {
          console.log('Touch end on video area');
          if (controlsTimeoutRef.current) {
            clearTimeout(controlsTimeoutRef.current);
          }
          if (buttonsTimeoutRef.current) {
            clearTimeout(buttonsTimeoutRef.current);
          }
          // Hide buttons after 1 second
          buttonsTimeoutRef.current = setTimeout(() => {
            console.log('1s elapsed: hiding buttons');
            setShowButtons(false);
          }, 1000);
          // Hide controls after 3 seconds
          controlsTimeoutRef.current = setTimeout(() => {
            console.log('3s elapsed: hiding controls');
            setShowControls(false);
          }, 3000);
        }}
      >
      {/* Video Element */}
      {currentVideo ? (
        <video
          ref={videoRef}
          key={currentVideo.url} // Force re-render when URL changes
          src={currentVideo.url}
          controls
          autoPlay
          crossOrigin="anonymous"
          preload="metadata"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
          }}
          onLoadStart={() => console.log('📹 Video loading started for:', currentVideo.name)}
          onCanPlay={() => console.log('✅ Video can play:', currentVideo.name)}
          onError={(e) => console.error('❌ Video error:', currentVideo.name, e)}
          onProgress={(e) => {
            const video = e.currentTarget;
            if (video.buffered.length > 0) {
              const bufferedEnd = video.buffered.end(video.buffered.length - 1);
              const duration = video.duration;
              if (duration > 0) {
                const percentBuffered = (bufferedEnd / duration) * 100;
                if (percentBuffered % 20 < 1) { // Log every ~20%
                  console.log(`📊 Video buffered: ${Math.round(percentBuffered)}%`);
                }
              }
            }
          }}
        >
          Your browser does not support the video tag.
        </video>
      ) : null}

      {/* Video Selection Overlay */}
      <Box
        className="video-controls"
        sx={{
          position: 'absolute',
          top: '50%',
          right: 16,
          transform: 'translateY(-50%)',
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
          maxHeight: 'calc(100% - 32px)',
          overflowY: 'auto',
          opacity: 1,
          pointerEvents: 'auto',
          zIndex: 10,
          '&::-webkit-scrollbar': {
            width: '8px',
          },
          '&::-webkit-scrollbar-track': {
            backgroundColor: 'rgba(255,255,255,0.1)',
            borderRadius: '4px',
          },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: 'rgba(255,255,255,0.3)',
            borderRadius: '4px',
            '&:hover': {
              backgroundColor: 'rgba(255,255,255,0.5)',
            },
          },
        }}
      >
        {/* <Typography
          variant="body2"
          sx={{
            color: 'white',
            backgroundColor: 'rgba(0,0,0,0.7)',
            padding: '8px 12px',
            borderRadius: 1,
            textAlign: 'center',
            fontWeight: 'bold',
            marginBottom: 1
          }}
        >
          Video Steps ({elementObIds.length})
        </Typography> */}

        {/* Debug info */}
        {/* {elementObIds.length === 0 && (
          <Typography
            variant="caption"
            sx={{
              color: 'white',
              backgroundColor: 'rgba(255,0,0,0.3)',
              padding: '4px 8px',
              borderRadius: 1,
              textAlign: 'center',
              marginBottom: 1
            }}
          >
            No obIds found. Check console.
          </Typography>
        )} */}

        {elementObIds.map((item, index) => (
          <VideoButton
            key={item.obId}
            obId={item.obId}
            index={index}
            isActive={currentVideo?.obId === item.obId}
            isHidden={item.isHidden}
            onVideoSelect={handleVideoSelect}
          />
        ))}
      </Box>

      {/* Fullscreen Button */}
      <IconButton
        onClick={toggleFullscreen}
        sx={{
          position: 'absolute',
          top: 16,
          left: 16,
          backgroundColor: 'rgba(0,0,0,0.5)',
          color: 'white',
          opacity: showControls ? 1 : 0,
          transition: 'opacity 0.3s ease-in-out',
          zIndex: 10,
          '&:hover': {
            backgroundColor: 'rgba(0,0,0,0.7)',
          }
        }}
        className="video-controls"
      >
        <Icon icon="mdi:fullscreen" />
      </IconButton>

      {/* Report Button */}
      <Tooltip title="Report inappropriate content">
        <span>
          <IconButton
            onClick={() => {
              // Find the full video step object from filteredVideoSteps based on current video obId
              const fullVideoStep = filteredVideoSteps.find(step => step.obId === currentVideo?.obId);
              if (fullVideoStep) {
                handleReportClick(fullVideoStep);
              }
            }}
            disabled={!currentVideo}
            sx={{
              position: 'absolute',
              top: 16,
              right: 16,
              backgroundColor: 'rgba(0,0,0,0.5)',
              color: 'white',
              opacity: showControls ? 1 : 0,
              transition: 'opacity 0.3s ease-in-out',
              zIndex: 10,
              '&:hover': {
              backgroundColor: 'rgba(229, 29, 29, 0.7)',
            },
            '&:disabled': {
              color: 'rgba(255,255,255,0.3)',
              backgroundColor: 'rgba(0,0,0,0.3)'
            }
          }}
          className="video-controls"
          >
            <Icon icon="mdi:flag-outline" />
          </IconButton>
        </span>
      </Tooltip>

      {/* Current Video Title Overlay */}
      <Box
        className="video-controls"
        sx={{
          position: 'absolute',
          bottom: 56,
          left: 16,
          backgroundColor: 'rgba(0,0,0,0.7)',
          color: 'white',
          padding: '8px 16px',
          borderRadius: 1,
          opacity: showControls ? 1 : 0,
          transition: 'opacity 0.3s ease-in-out',
          zIndex: 10,
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
          {currentVideo?.name}
        </Typography>
        <Typography variant="body2" sx={{ opacity: 0.8 }}>
          {/* put subtitle here */}
        </Typography>
      </Box>

      {/* Report Video Modal */}
      <ReportVideoModal
        open={reportModalOpen}
        onClose={() => {
          setReportModalOpen(false);
          setReportingVideoStepId(null);
          setReportError(null);
        }}
        videoStep={filteredVideoSteps.find(step => step.obId === currentVideo?.obId)}
        currentUser={user}
        onReportSubmitted={handleReportSubmit}
      />

      {/* Content Classification Warning Modal */}
      <ContentClassificationWarning
        open={warningOpen}
        contentLevel={warningContentLevel}
        videoTitle={warningVideoTitle}
        onAcknowledge={handleWarningAcknowledge}
        onCancel={handleWarningCancel}
      />
    </Box>
    </>
  );
}