/**
 * Admin Reports Dashboard
 * Page for admins to view and manage video reports
 * Route: /app/admin/reports
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box,
  Container,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Chip,
  CircularProgress,
  Alert,
  Stack,
  Card,
  CardContent
} from '@mui/material';
import { Icon } from '@iconify/react';
import Swal from 'sweetalert2';
import AuthGuard from 'src/s48/Security/guards/AuthGuard';
import { useAuth } from 'src/s48/Hooks/useAuth';
import { useNamespaceList } from 'src/s48/Hooks/useLists';
import VFPHeader from 'src/s48ReactComponents/VFPHeader';
import { resolveReport, autoHideVideo, sendAutoHideNotification } from 'src/services/videoReportService';
import { VIDEO_REPORT_CONFIG } from '../../../config/api';
import { store } from 'src/store';
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
dayjs.extend(relativeTime);

// Main admin reports page
function AdminReportsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState(null);
  const [selectedVideoStep, setSelectedVideoStep] = useState(null);
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [adminAction, setAdminAction] = useState('');
  const [isResolving, setIsResolving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [emailComposerOpen, setEmailComposerOpen] = useState(false);
  const [emailComposerData, setEmailComposerData] = useState({
    to: '',
    subject: '',
    body: ''
  });
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [filters, setFilters] = useState({
    video: '',
    creator: '',
    reason: '',
    reporter: '',
    status: ''
  });

  // FETCH REPORTS FIRST - before any conditional hooks
  const reportsData = useNamespaceList({ 
    namespace: 'AMO.USER.VFP.CASE.STEP.REPORT',
    loadMode: 'auto'
  });
  
  // Also fetch directly from Redux using the correct path (like CasesSidebar does)
  const allObjectsRedux = useSelector(state => state?.objects?.objectData || {});
  const reduxReports = Object.values(allObjectsRedux).filter(obj => 
    obj?.nameSpace === 'AMO.USER.VFP.CASE.STEP.REPORT'
  );
  
  // Use whichever has data
  const allReports = reportsData?.objects?.length > 0 ? reportsData.objects : reduxReports;
  console.log('📋 reportsData.objects:', reportsData?.objects?.length);
  console.log('📋 reduxReports:', reduxReports.length);
  console.log('📋 Using allReports:', allReports.length);

  // Defensive check: verify user has admin ability, otherwise redirect
  useEffect(() => {
    if (!authLoading && user) {
      // Check if user has manage:All ability
      const hasAdminAbility = user.abilities && user.abilities.some(
        ability => ability.action === 'manage' && ability.subject === 'All'
      );
      
      console.log('🔐 Admin auth check:', {
        hasAdminAbility,
        userAbilities: user.abilities?.length || 0,
        manages: user.abilities?.filter(a => a.action === 'manage').map(a => a.subject)
      });
      
      if (!hasAdminAbility) {
        console.warn('❌ Unauthorized: User does not have admin ability. Redirecting...');
        router.push('/app/home-vfp');
      }
    }
  }, [authLoading, user?.id || '']);
  
  // Trigger load and populate state when reports data changes
  useEffect(() => {
    console.log('📋 useEffect: allReports changed, updating state:', allReports.length);
    setReports(allReports);
    setLoading(false);
  }, [allReports.length]);

  // Filter reports by status
  const displayReports = reports.length > 0 ? reports : allReports;
  const openReports = displayReports.filter(r => r.status === 'OPEN' || !r.status);
  const inReviewReports = displayReports.filter(r => r.status === 'IN_REVIEW');
  const resolvedReports = displayReports.filter(r => r.status === 'RESOLVED');

  // Calculate metrics
  const seriousReports = displayReports.filter(r => 
    VIDEO_REPORT_CONFIG.SERIOUS_REASONS.includes(r.reason)
  );
  const flaggedVideos = new Set(
    displayReports.map(r => r.siloA?.split('||')[1]).filter(Boolean)
  ).size;

  // Helper function to apply filters to reports
  const applyFilters = (reportsToFilter) => {
    return reportsToFilter.filter(report => {
      const videoId = report.siloA?.split('||')[1] || '';
      const creatorEmail = report.reporterEmail || '';
      const reason = report.reason || '';
      const reporterEmail = report.reporterEmail || '';

      return (
        (!filters.video || videoId.toLowerCase().includes(filters.video.toLowerCase())) &&
        (!filters.creator || creatorEmail.toLowerCase().includes(filters.creator.toLowerCase())) &&
        (!filters.reason || reason.toLowerCase().includes(filters.reason.toLowerCase())) &&
        (!filters.reporter || reporterEmail.toLowerCase().includes(filters.reporter.toLowerCase()))
      );
    });
  };

  // Handle opening resolve dialog - fetch video step first
  const handleOpenResolveDialog = (report) => {
    // Extract videoStepId from siloA
    const videoStepId = report?.siloA?.split('||')[1];
    // We'll fetch it in the useEffect below
    setSelectedReport(report);
    setSelectedVideoStep(null); // Reset while loading
    setAdminAction('');
    setResolveDialogOpen(true);
    setError(null);
  };

  // Fetch video step when modal opens
  useEffect(() => {
    if (!resolveDialogOpen || !selectedReport) {
      setSelectedVideoStep(null);
      return;
    }
    
    const videoStepId = selectedReport?.siloA?.split('||')[1];
    if (!videoStepId) {
      setSelectedVideoStep(null);
      return;
    }

    // Fetch the video step data from Redux
    const allObjects = store.getState()?.objects?.objectData || {};
    let videoStepData = Object.values(allObjects).find(
      obj => obj?.obId === videoStepId && obj?.nameSpace === 'AMO.USER.VFP.CASE.STEP'
    );
    
    // If not in Redux, try to fetch it
    if (!videoStepData) {
      console.log('⏳ Video step not in Redux, fetching from backend...');
      store.dispatch(objectFunctions.fetchObject(videoStepId)).then(fetched => {
        if (fetched) {
          console.log('✅ Video step fetched:', fetched.obId);
          setSelectedVideoStep(fetched);
        }
      }).catch(err => {
        console.error('❌ Error fetching video step:', err);
      });
    } else {
      setSelectedVideoStep(videoStepData);
    }
  }, [resolveDialogOpen, selectedReport?.obId]);

  // Handle toggling video status - toggle between ACTIVE and HIDDEN, and mark report as RESOLVED
  const handleToggleVideoStatus = async () => {
    if (!selectedReport) {
      setError('No report selected');
      return;
    }
    
    if (!selectedVideoStep) {
      setError('Video step not loaded. Please wait or try again.');
      return;
    }
    
    if (!adminAction.trim()) {
      setError('Please describe the action taken');
      return;
    }

    setIsResolving(true);
    setError(null);

    try {
      // Clone the video step or use it directly if clone is not available
      const updatedVideoStep = selectedVideoStep.clone ? selectedVideoStep.clone() : { ...selectedVideoStep };
      
      // Determine current status and toggle it
      const currentStatus = updatedVideoStep.status || 'ACTIVE';
      const newStatus = currentStatus === 'HIDDEN' ? 'ACTIVE' : 'HIDDEN';
      const isHiding = newStatus === 'HIDDEN';
      
      console.log(`🎬 Toggling video status: ${currentStatus} -> ${newStatus}`);
      
      // Update the status property
      updatedVideoStep.status = newStatus;
      
      console.log('💾 Dispatching saveObject for video step...');
      await store.dispatch(objectFunctions.saveObject({ object: updatedVideoStep }));
      console.log(`✅ Video step status changed to ${newStatus}`);

      // Mark report as RESOLVED
      const resolvedReport = await resolveReport({
        report: selectedReport,
        adminAction: adminAction.trim(),
        adminId: user?.id
      });

      // Update local state
      setReports(prev =>
        prev.map(r => (r.obId === resolvedReport.obId ? resolvedReport : r))
      );

      const successMessage = isHiding ? 'Video hidden and report resolved' : 'Video unhidden and report resolved';
      setSuccess(successMessage);
      setResolveDialogOpen(false);
      setSelectedReport(null);
      setAdminAction('');
      setIsResolving(false);

      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('❌ Error toggling video status:', err);
      setError(err.message || 'Failed to toggle video status');
      setIsResolving(false);
    }
  };

  // Handle deleting video - archive video step and mark report as RESOLVED
  const handleDeleteVideo = async () => {
    if (!selectedReport) {
      setError('No report selected');
      return;
    }
    
    if (!selectedVideoStep) {
      setError('Video step not loaded. Please wait or try again.');
      return;
    }
    
    if (!adminAction.trim()) {
      setError('Please describe the action taken');
      return;
    }

    setIsResolving(true);
    setError(null);

    try {
      console.log(`🗑️ Deleting (archiving) video: ${selectedVideoStep.obId}`);

      // Clone the video step or use it directly if clone is not available
      const archivedVideoStep = selectedVideoStep.clone ? selectedVideoStep.clone() : { ...selectedVideoStep };
      
      // Update the namespace to archive
      archivedVideoStep.nameSpace = 'AMO.USER.VFP.CASE.REMOVED.REPORTED.STEP';
      
      console.log('💾 Dispatching saveObject for archived video step...');
      await store.dispatch(objectFunctions.saveObject({ object: archivedVideoStep }));
      console.log('✅ Video step archived successfully');

      // Mark report as RESOLVED
      const resolvedReport = await resolveReport({
        report: selectedReport,
        adminAction: adminAction.trim(),
        adminId: user?.id
      });

      // Update local state
      setReports(prev =>
        prev.map(r => (r.obId === resolvedReport.obId ? resolvedReport : r))
      );

      setSuccess('Video deleted and report resolved');
      setResolveDialogOpen(false);
      setSelectedReport(null);
      setAdminAction('');
      setIsResolving(false);

      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('❌ Error deleting video:', err);
      setError(err.message || 'Failed to delete video');
      setIsResolving(false);
    }
  };

  // Handle resolving report only (no video status change)
  const handleResolveReportOnly = async () => {
    if (!selectedReport) {
      setError('No report selected');
      return;
    }
    
    if (!adminAction.trim()) {
      setError('Please describe the action taken');
      return;
    }

    setIsResolving(true);
    setError(null);

    try {
      console.log(`✅ Resolving report: ${selectedReport.obId}`);

      // Clone the report object
      const resolvedReport = selectedReport.clone ? selectedReport.clone() : { ...selectedReport };
      
      // Change status to RESOLVED
      resolvedReport.status = 'RESOLVED';
      
      // Save the report
      console.log('💾 Dispatching saveObject for resolved report...');
      await store.dispatch(objectFunctions.saveObject({ object: resolvedReport }));
      console.log('✅ Report resolved successfully');

      // Update local state
      setReports(prev =>
        prev.map(r => (r.obId === resolvedReport.obId ? resolvedReport : r))
      );

      setSuccess('Report resolved');
      setResolveDialogOpen(false);
      setSelectedReport(null);
      setAdminAction('');
      setIsResolving(false);

      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('❌ Error resolving report:', err);
      setError(err.message || 'Failed to resolve report');
      setIsResolving(false);
    }
  };

  // Handle emailing creator and resolving report
  const handleEmailCreator = async () => {
    if (!selectedReport) {
      setError('No report selected');
      return;
    }
    
    const creatorEmail = selectedReport.creatorEmail;
    if (!creatorEmail) {
      setError('Creator email not available');
      return;
    }
    
    if (!adminAction.trim()) {
      setError('Please describe the action taken');
      return;
    }

    // Compose default email
    const subject = 'Video Policy Violation';
    const body = `Dear Creator,

Your video has been reviewed and removed from the platform due to a policy violation.

Reason: ${selectedReport.reason}

Admin Notes: ${adminAction.trim()}

If you believe this action was taken in error, please contact our support team.

---
Amodisc Policy Team`;

    // Open email composer modal with pre-filled data
    setEmailComposerData({
      to: creatorEmail,
      subject,
      body
    });
    setEmailComposerOpen(true);
  };

  // Helper function to send email via Lambda
  const sendEmailViaLambda = async (to, subject, body, reportId) => {
    console.log(`📧 Sending email via AWS SES Lambda...`);
    const apiGatewayUrl = process.env.NEXT_PUBLIC_EMAIL_API_GATEWAY_URL;
    const emailResponse = await fetch(apiGatewayUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to,
        subject,
        body,
        reportId,
      }),
    });

    if (!emailResponse.ok) {
      const errorData = await emailResponse.json();
      throw new Error(errorData.error || 'Failed to send email');
    }

    const emailResult = await emailResponse.json();
    console.log(`✅ Email sent successfully. MessageId: ${emailResult.messageId}`);
    return emailResult;
  };

  // Handle sending email and resolving report
  const handleSendAndResolve = async () => {
    if (!emailComposerData.to || !emailComposerData.subject || !emailComposerData.body) {
      setError('All email fields are required');
      return;
    }

    setIsSendingEmail(true);
    setError(null);

    try {
      console.log(`📧 Sending email and resolving report...`);

      // Update report to RESOLVED
      const resolvedReport = selectedReport.clone ? selectedReport.clone() : { ...selectedReport };
      resolvedReport.status = 'RESOLVED';
      resolvedReport.emailSent = 'true';
      resolvedReport.emailSentAt = new Date().toISOString();
      
      console.log('💾 Dispatching saveObject for resolved report...');
      await store.dispatch(objectFunctions.saveObject({ object: resolvedReport }));
      console.log('✅ Report resolved successfully');

      // Send email
      await sendEmailViaLambda(
        emailComposerData.to,
        emailComposerData.subject,
        emailComposerData.body,
        selectedReport.obId
      );

      // Update local state
      setReports(prev =>
        prev.map(r => (r.obId === resolvedReport.obId ? resolvedReport : r))
      );

      setSuccess('Email sent and report resolved');
      setResolveDialogOpen(false);
      setEmailComposerOpen(false);
      setSelectedReport(null);
      setAdminAction('');
      setEmailComposerData({ to: '', subject: '', body: '' });
      setIsSendingEmail(false);

      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('❌ Error sending email:', err);
      setError(err.message || 'Failed to send email');
      setIsSendingEmail(false);
    }
  };

  // Handle sending email and keeping report open
  const handleSendAndKeepOpen = async () => {
    if (!emailComposerData.to || !emailComposerData.subject || !emailComposerData.body) {
      setError('All email fields are required');
      return;
    }

    setIsSendingEmail(true);
    setError(null);

    try {
      console.log(`📧 Sending email and keeping report open...`);

      // Update report to OPEN (or keep as is)
      const openReport = selectedReport.clone ? selectedReport.clone() : { ...selectedReport };
      openReport.status = 'OPEN';
      openReport.emailSent = 'true';
      openReport.emailSentAt = new Date().toISOString();
      
      console.log('💾 Dispatching saveObject for open report...');
      await store.dispatch(objectFunctions.saveObject({ object: openReport }));
      console.log('✅ Report kept open successfully');

      // Send email
      await sendEmailViaLambda(
        emailComposerData.to,
        emailComposerData.subject,
        emailComposerData.body,
        selectedReport.obId
      );

      // Update local state
      setReports(prev =>
        prev.map(r => (r.obId === openReport.obId ? openReport : r))
      );

      setSuccess('Email sent and report kept open');
      setResolveDialogOpen(false);
      setEmailComposerOpen(false);
      setSelectedReport(null);
      setAdminAction('');
      setEmailComposerData({ to: '', subject: '', body: '' });
      setIsSendingEmail(false);

      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('❌ Error sending email:', err);
      setError(err.message || 'Failed to send email');
      setIsSendingEmail(false);
    }
  };

  // Handle sending email and deleting video
  const handleSendAndDeleteVideo = async () => {
    if (!emailComposerData.to || !emailComposerData.subject || !emailComposerData.body) {
      setError('All email fields are required');
      return;
    }

    if (!selectedVideoStep) {
      setError('Video step not loaded. Please wait or try again.');
      return;
    }

    setIsSendingEmail(true);
    setError(null);

    try {
      console.log(`📧 Sending email, resolving report, and deleting video...`);

      // Update report to RESOLVED
      const resolvedReport = selectedReport.clone ? selectedReport.clone() : { ...selectedReport };
      resolvedReport.status = 'RESOLVED';
      resolvedReport.emailSent = 'true';
      resolvedReport.emailSentAt = new Date().toISOString();
      
      console.log('💾 Dispatching saveObject for resolved report...');
      await store.dispatch(objectFunctions.saveObject({ object: resolvedReport }));
      console.log('✅ Report resolved successfully');

      // Archive video step (same as handleDeleteVideo)
      console.log(`🗑️ Deleting (archiving) video: ${selectedVideoStep.obId}`);
      const archivedVideoStep = selectedVideoStep.clone ? selectedVideoStep.clone() : { ...selectedVideoStep };
      archivedVideoStep.nameSpace = 'AMO.USER.VFP.CASE.REMOVED.REPORTED.STEP';
      
      console.log('💾 Dispatching saveObject for archived video step...');
      await store.dispatch(objectFunctions.saveObject({ object: archivedVideoStep }));
      console.log('✅ Video step archived successfully');

      // Send email
      await sendEmailViaLambda(
        emailComposerData.to,
        emailComposerData.subject,
        emailComposerData.body,
        selectedReport.obId
      );

      // Update local state for both report and video
      setReports(prev =>
        prev.map(r => (r.obId === resolvedReport.obId ? resolvedReport : r))
      );

      setSuccess('Email sent, report resolved, and video deleted');
      setResolveDialogOpen(false);
      setEmailComposerOpen(false);
      setSelectedReport(null);
      setAdminAction('');
      setEmailComposerData({ to: '', subject: '', body: '' });
      setIsSendingEmail(false);

      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('❌ Error sending email:', err);
      setError(err.message || 'Failed to send email');
      setIsSendingEmail(false);
    }
  };

  // Handle deleting (archiving) report - changes status from RESOLVED to DELETED
  const handleDeleteReport = async (report) => {
    const result = await Swal.fire({
      title: 'Delete Report?',
      text: 'This will permanently delete this report record. This action cannot be undone.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d32f2f',
      cancelButtonColor: '#757575',
      confirmButtonText: 'Yes, delete it',
      cancelButtonText: 'Cancel'
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      setError(null);
      console.log(`🗑️ Deleting report: ${report.obId}`);

      // Clone the report object
      const deletedReport = report.clone ? report.clone() : report;
      
      // Change status to DELETED
      deletedReport.status = 'DELETED';
      
      // Save the report
      console.log('💾 Dispatching saveObject for deleted report...');
      await store.dispatch(objectFunctions.saveObject({ object: deletedReport }));
      console.log('✅ Report deleted successfully');

      // Update local state
      setReports(prev =>
        prev.filter(r => r.obId !== deletedReport.obId)
      );

      setSuccess('Report deleted successfully');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('❌ Error deleting report:', err);
      setError(err.message || 'Failed to delete report');
    }
  };

  // Handle auto-hiding video
  const handleAutoHideVideo = async (report) => {
    const result = await Swal.fire({
      title: 'Hide Video?',
      text: 'This will immediately hide the video from all users and notify the uploader.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ff9800',
      cancelButtonColor: '#757575',
      confirmButtonText: 'Yes, hide it',
      cancelButtonText: 'Cancel'
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      // Get objectFunctions from store
      const state = store.getState();
      const objectFunctions = state?.s48ObjectFunctions || {};

      // Get video step object
      const videoStep = await objectFunctions.getObject(report.parentId);
      if (!videoStep) {
        throw new Error('Video step not found');
      }

      // Get uploader's user object to get their email
      const uploaderUser = await objectFunctions.getObject(videoStep.creatorSub);

      // Auto-hide video
      await autoHideVideo({
        videoStep,
        autoHideReason: `Auto-hidden by admin: ${adminAction || 'policy violation'}`,
        uploaderUser
      });

      setSuccess('Video hidden and uploader notified');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('❌ Error hiding video:', err);
      setError(err.message || 'Failed to hide video');
    }
  };

  // Check if user has admin ability (manage All)
  const hasAdminAbility = user && user.abilities && user.abilities.some(
    ability => ability.action === 'manage' && ability.subject === 'All'
  );
  
  if (!loading && !hasAdminAbility) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Alert severity="error">
          <Typography>You do not have permission to access this page.</Typography>
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f5f5f5' }}>
      <VFPHeader 
        user={user}
        onProfileClick={() => setUserModalOpen(true)}
        onCasesClick={() => router.push('/app/home-vfp')}
        onLogout={() => {
          router.push('/app/home');
        }}
      />

      <Container maxWidth="lg" sx={{ py: 4 }}>
        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
            <Icon icon="mdi:flag-outline" style={{ marginRight: '8px', verticalAlign: 'middle' }} />
            Video Reports Dashboard
          </Typography>
          <Typography variant="body2" sx={{ color: '#666' }}>
            Manage video reports and content moderation
          </Typography>
        </Box>

        {/* Summary Cards */}
        <Stack direction="row" spacing={2} sx={{ mb: 4 }}>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Open Reports
              </Typography>
              <Typography variant="h5">{openReports.length}</Typography>
            </CardContent>
          </Card>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Serious Reports
              </Typography>
              <Typography variant="h5" sx={{ color: '#d32f2f' }}>{seriousReports.length}</Typography>
            </CardContent>
          </Card>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Flagged Videos
              </Typography>
              <Typography variant="h5">{flaggedVideos}</Typography>
            </CardContent>
          </Card>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Resolved
              </Typography>
              <Typography variant="h5">{resolvedReports.length}</Typography>
            </CardContent>
          </Card>
        </Stack>

        {/* Error/Success Messages */}
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        {/* Loading State */}
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {/* Open Reports Table */}
            {openReports.length > 0 && (
              <Box sx={{ mb: 4 }}>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                  Open Reports ({openReports.length})
                </Typography>
                <ReportsTable
                  reports={applyFilters(openReports)}
                  onResolve={handleOpenResolveDialog}
                  onHideVideo={handleAutoHideVideo}
                  filters={filters}
                  onFilterChange={setFilters}
                />
              </Box>
            )}

            {/* In Review Reports Table */}
            {inReviewReports.length > 0 && (
              <Box sx={{ mb: 4 }}>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                  In Review ({inReviewReports.length})
                </Typography>
                <ReportsTable
                  reports={applyFilters(inReviewReports)}
                  onResolve={handleOpenResolveDialog}
                  onHideVideo={handleAutoHideVideo}
                  filters={filters}
                  onFilterChange={setFilters}
                />
              </Box>
            )}

            {/* Resolved Reports Table */}
            {resolvedReports.length > 0 && (
              <Box sx={{ mb: 4 }}>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, color: '#999' }}>
                  Resolved ({resolvedReports.length})
                </Typography>
                <ReportsTable
                  reports={applyFilters(resolvedReports)}
                  onResolve={handleOpenResolveDialog}
                  onHideVideo={handleAutoHideVideo}
                  onDeleteReport={handleDeleteReport}
                  filters={filters}
                  onFilterChange={setFilters}
                  isArchived
                />
              </Box>
            )}

            {/* Empty State */}
            {reports.length === 0 && (
              <Paper sx={{ p: 4, textAlign: 'center' }}>
                <Icon icon="mdi:check-circle" style={{ fontSize: '48px', color: '#4caf50', marginBottom: '16px' }} />
                <Typography variant="h6">No reports yet</Typography>
                <Typography variant="body2" sx={{ color: '#666' }}>
                  All content is safe and compliant
                </Typography>
              </Paper>
            )}
          </>
        )}
      </Container>

      {/* Resolve Report Dialog - pure presentational component */}
      <ResolveReportModal
        open={resolveDialogOpen}
        selectedReport={selectedReport}
        videoStep={selectedVideoStep}
        adminAction={adminAction}
        isResolving={isResolving}
        error={error}
        user={user}
        onAdminActionChange={setAdminAction}
        onToggleVideoStatus={handleToggleVideoStatus}
        onResolveReportOnly={handleResolveReportOnly}
        onEmailCreator={handleEmailCreator}
        onDeleteVideo={handleDeleteVideo}
        onClose={() => {
          setResolveDialogOpen(false);
          setSelectedReport(null);
          setAdminAction('');
          setError(null);
        }}
      />

      {/* Email Composer Modal */}
      <EmailComposerModal
        open={emailComposerOpen}
        data={emailComposerData}
        onDataChange={setEmailComposerData}
        onSendAndResolve={handleSendAndResolve}
        onSendAndKeepOpen={handleSendAndKeepOpen}
        onSendAndDeleteVideo={handleSendAndDeleteVideo}
        isSending={isSendingEmail}
        onClose={() => {
          setEmailComposerOpen(false);
          setEmailComposerData({ to: '', subject: '', body: '' });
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
    </Box>
  );
}

// Show report status as text/chip (not video status)
function ReportStatus({ report }) {
  // Get status from report object itself
  const reportStatus = report?.status || 'OPEN';
  
  const getStatusColor = (status) => {
    if (status === 'OPEN') return 'warning';
    if (status === 'IN_REVIEW') return 'info';
    if (status === 'RESOLVED') return 'success';
    if (status === 'DELETED') return 'error';
    return 'default';
  };
  
  return (
    <Chip
      label={reportStatus}
      size="small"
      color={getStatusColor(reportStatus)}
      variant="outlined"
    />
  );
}

// Component to display creator email from report data
// No hooks needed - creator email is stored in report.creatorEmail at creation time
function CreatorEmailCell({ report }) {
  const creatorEmail = report?.creatorEmail || 'Unknown';
  
  return (
    <Typography variant="caption">{creatorEmail}</Typography>
  );
}

// Reports Table Component
function ReportsTable({ reports, onResolve, onHideVideo, onDeleteReport, filters = {}, onFilterChange, isArchived = false }) {
  return (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow sx={{ bgcolor: '#f5f5f5' }}>
            <TableCell>Video</TableCell>
            <TableCell>Creator Email</TableCell>
            <TableCell>Reason</TableCell>
            <TableCell>Reporter</TableCell>
            <TableCell>Submitted</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
          {onFilterChange && (
            <TableRow sx={{ bgcolor: '#fafafa' }}>
              <TableCell>
                <input
                  type="text"
                  placeholder="Filter video..."
                  value={filters.video || ''}
                  onChange={(e) => onFilterChange({ ...filters, video: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '6px',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '0.85rem'
                  }}
                />
              </TableCell>
              <TableCell>
                <input
                  type="text"
                  placeholder="Filter creator..."
                  value={filters.creator || ''}
                  onChange={(e) => onFilterChange({ ...filters, creator: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '6px',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '0.85rem'
                  }}
                />
              </TableCell>
              <TableCell>
                <input
                  type="text"
                  placeholder="Filter reason..."
                  value={filters.reason || ''}
                  onChange={(e) => onFilterChange({ ...filters, reason: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '6px',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '0.85rem'
                  }}
                />
              </TableCell>
              <TableCell>
                <input
                  type="text"
                  placeholder="Filter reporter..."
                  value={filters.reporter || ''}
                  onChange={(e) => onFilterChange({ ...filters, reporter: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '6px',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '0.85rem'
                  }}
                />
              </TableCell>
              <TableCell colSpan="3" />
            </TableRow>
          )}
        </TableHead>
        <TableBody>
          {reports.map(report => (
            <TableRow key={report.obId} sx={{ '&:hover': { bgcolor: '#fafafa' } }}>
              <TableCell>
                <Typography variant="body2" sx={{ fontWeight: 500, fontFamily: 'monospace', fontSize: '0.85rem' }}>
                  {report.siloA?.split('||')[1] || report.videoTitle || 'Unknown'}
                </Typography>
              </TableCell>
              <TableCell>
                <CreatorEmailCell report={report} />
              </TableCell>
              <TableCell>
                <Chip
                  label={VIDEO_REPORT_CONFIG.REPORT_REASONS.find(r => r.value === report.reason)?.label || report.reason}
                  size="small"
                  color={VIDEO_REPORT_CONFIG.SERIOUS_REASONS.includes(report.reason) ? 'error' : 'default'}
                  variant="outlined"
                />
              </TableCell>
              <TableCell>
                <Typography variant="caption">{report.reporterEmail}</Typography>
              </TableCell>
              <TableCell>
                <Typography variant="caption">
                  {dayjs(report.reportedAt).fromNow()}
                </Typography>
              </TableCell>
              <TableCell>
                <ReportStatus report={report} />
              </TableCell>
              <TableCell align="right">
                {!isArchived && (
                  <Button
                    size="small"
                    variant="outlined"
                    color="warning"
                    onClick={() => onResolve(report)}
                  >
                    Review
                  </Button>
                )}
                {isArchived && onDeleteReport && (
                  <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    onClick={() => onDeleteReport(report)}
                  >
                    Delete Report
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

// Email Composer Modal Component
function EmailComposerModal({ open, data, onDataChange, onSendAndResolve, onSendAndKeepOpen, onSendAndDeleteVideo, isSending, onClose }) {
  const isFormValid = data.to && data.subject && data.body;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        display: 'flex',
        alignItems: 'center'
      }}>
        <Icon icon="mdi:email-edit" style={{ fontSize: '1.5rem', marginRight: '0.5rem' }} />
        Compose Email to Creator
      </DialogTitle>
      
      <DialogContent sx={{ pt: 3 }}>
        <Stack spacing={2}>
          {/* To Field */}
          <TextField
            label="To"
            fullWidth
            value={data.to}
            onChange={(e) => onDataChange({ ...data, to: e.target.value })}
            disabled
            variant="outlined"
            helperText="Creator email address"
          />
          
          {/* Subject Field */}
          <TextField
            label="Subject"
            fullWidth
            value={data.subject}
            onChange={(e) => onDataChange({ ...data, subject: e.target.value })}
            variant="outlined"
            placeholder="Enter email subject"
          />
          
          {/* Body Field */}
          <TextField
            label="Message"
            fullWidth
            multiline
            rows={8}
            value={data.body}
            onChange={(e) => onDataChange({ ...data, body: e.target.value })}
            variant="outlined"
            placeholder="Edit the email message before sending"
          />
        </Stack>
      </DialogContent>
      
      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button 
          onClick={onClose} 
          variant="outlined"
          disabled={isSending}
        >
          Cancel
        </Button>
        <Button
          onClick={onSendAndResolve}
          variant="contained"
          color="success"
          disabled={isSending || !isFormValid}
          startIcon={isSending ? <CircularProgress size={20} /> : <Icon icon="mdi:check-circle" />}
          size="small"
        >
          {isSending ? 'Sending...' : 'Send & Resolve'}
        </Button>
        <Button
          onClick={onSendAndKeepOpen}
          variant="contained"
          color="info"
          disabled={isSending || !isFormValid}
          startIcon={isSending ? <CircularProgress size={20} /> : <Icon icon="mdi:clock-outline" />}
          size="small"
        >
          {isSending ? 'Sending...' : 'Send & Keep Open'}
        </Button>
        <Button
          onClick={onSendAndDeleteVideo}
          variant="contained"
          color="error"
          disabled={isSending || !isFormValid}
          startIcon={isSending ? <CircularProgress size={20} /> : <Icon icon="mdi:delete" />}
          size="small"
        >
          {isSending ? 'Sending...' : 'Send & Delete'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// Separate component for the Resolve/Delete modal
// Pure presentational component - NO hooks that depend on props
function ResolveReportModal({
  open,
  selectedReport,
  videoStep,
  adminAction,
  isResolving,
  error,
  user,
  onAdminActionChange,
  onToggleVideoStatus,
  onResolveReportOnly,
  onEmailCreator,
  onDeleteVideo,
  onClose,
}) {
  const [localError, setLocalError] = useState(null);

  if (!selectedReport) return null;

  const hasText = adminAction.trim().length > 0;
  const videoStatus = videoStep?.status || 'ACTIVE';
  const isVideoHidden = videoStatus === 'HIDDEN';
  const toggleButtonLabel = isVideoHidden ? 'Unhide Video' : 'Hide Video';
  const toggleButtonColor = isVideoHidden ? 'success' : 'error';
  const toggleLoadingLabel = isVideoHidden ? 'Unhiding...' : 'Hiding...';
  
  // Debug logging for creator email - check multiple locations
  const creatorEmail = selectedReport.creatorEmail || selectedReport.siloE?.split('||')[1];
  console.log('🔍 Modal debug:', {
    selectedReportId: selectedReport.obId,
    creatorEmail,
    hasCreatorEmail: !!creatorEmail,
    directCreatorEmail: selectedReport.creatorEmail,
    siloE: selectedReport.siloE,
    siloEParsed: selectedReport.siloE?.split('||')[1],
    allKeys: Object.keys(selectedReport),
    reportSnapshot: {
      obId: selectedReport.obId,
      reason: selectedReport.reason,
      creatorEmail: selectedReport.creatorEmail,
      siloE: selectedReport.siloE,
      reporterEmail: selectedReport.reporterEmail
    }
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>Review Report</DialogTitle>
      <DialogContent sx={{ pt: 2 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Box sx={{ p: 1.5, bgcolor: '#f0f0f0', borderRadius: 1 }}>
            <Typography variant="caption" sx={{ color: '#666', fontWeight: 600 }}>
              REPORT DETAILS
            </Typography>
            <Typography variant="body2" sx={{ mt: 1 }}>
              <strong>Reason:</strong> {selectedReport.reason}
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              <strong>Reporter:</strong> {selectedReport.reporterEmail}
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              <strong>Submitted:</strong> {dayjs(selectedReport.reportedAt).format('MMM DD, YYYY HH:mm')}
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              <strong>Video Status:</strong> <Chip label={videoStatus} size="small" sx={{ ml: 1 }} />
            </Typography>
          </Box>

          {selectedReport.description && (
            <Box sx={{ p: 1.5, bgcolor: '#fafafa', borderRadius: 1, borderLeft: '3px solid #ff9800' }}>
              <Typography variant="caption" sx={{ color: '#666', fontWeight: 600 }}>
                DESCRIPTION
              </Typography>
              <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>
                {selectedReport.description}
              </Typography>
            </Box>
          )}

          {(error || localError) && (
            <Alert severity="error">{error || localError}</Alert>
          )}

          <TextField
            label="Action Taken *"
            multiline
            rows={4}
            value={adminAction}
            onChange={(e) => {
              onAdminActionChange(e.target.value);
              setLocalError(null);
            }}
            placeholder="Describe the action you took (e.g., 'Video violated policy', 'User warned', etc.)"
            fullWidth
            variant="outlined"
            disabled={isResolving}
          />
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button
          onClick={onClose}
          disabled={isResolving}
        >
          Cancel
        </Button>
        <Button
          onClick={onResolveReportOnly}
          variant="contained"
          color="primary"
          disabled={isResolving || !hasText}
          startIcon={isResolving ? <CircularProgress size={20} /> : undefined}
        >
          {isResolving ? 'Resolving...' : 'Resolve Report'}
        </Button>
        <Button
          onClick={onEmailCreator}
          variant="contained"
          color="info"
          disabled={isResolving || !hasText || !creatorEmail}
          startIcon={isResolving ? <CircularProgress size={20} /> : undefined}
        >
          {isResolving ? 'Sending...' : 'Email Creator'}
        </Button>
        <Button
          onClick={onToggleVideoStatus}
          variant="contained"
          color={toggleButtonColor}
          disabled={isResolving || !hasText}
          startIcon={isResolving ? <CircularProgress size={20} /> : undefined}
        >
          {isResolving ? toggleLoadingLabel : toggleButtonLabel}
        </Button>
        <Button
          onClick={onDeleteVideo}
          variant="contained"
          color="error"
          disabled={isResolving || !hasText}
          startIcon={isResolving ? <CircularProgress size={20} /> : undefined}
        >
          {isResolving ? 'Deleting...' : 'Delete Video'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// Wrapper with auth guard
export default function AdminReportsPageGuarded() {
  return (
    <AuthGuard>
      <AdminReportsPage />
    </AuthGuard>
  );
}

// Mark as requiring admin abilities
AdminReportsPageGuarded.authGuard = true;
