/**
 * ReportVideoModal Component
 * Modal dialog for users to report videos
 * Reports are anonymous to uploader but tracked with full user info for admins
 */

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Box,
  Typography,
  CircularProgress,
  Alert
} from '@mui/material';
import { Icon } from '@iconify/react';
import { getReportReasons } from 'src/services/videoReportService';

export default function ReportVideoModal({
  open,
  onClose,
  videoStep,
  currentUser,
  onReportSubmitted = () => {}
}) {
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const reportReasons = getReportReasons();

  // Debug: Log videoStep whenever it changes
  useEffect(() => {
    if (videoStep) {
      console.log('🎬 ReportVideoModal received videoStep:', {
        obId: videoStep?.obId,
        objName: videoStep?.objName,
        // name: videoStep?.name,
        title: videoStep?.title,
        allKeys: Object.keys(videoStep || {}).slice(0, 20),
        fullObject: videoStep
      });
    }
  }, [videoStep]);

  // Reset state when modal closes
  useEffect(() => {
    if (!open) {
      setIsSubmitting(false);
      setReason('');
      setDescription('');
      setError(null);
      setSuccess(false);
    }
  }, [open]);

  const handleReset = () => {
    setReason('');
    setDescription('');
    setError(null);
    setSuccess(false);
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!reason) {
      setError('Please select a report reason');
      return;
    }

    if (reason === 'other' && !description.trim()) {
      setError('Please provide a description for "Other" reports');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      // Validate prerequisites
      if (!videoStep?.obId) {
        throw new Error('Video step ID is missing');
      }

      if (!currentUser?.id) {
        throw new Error('User not authenticated');
      }

      // Import objectFunctions from store (you'll need to pass this or use a hook)
      // For now, we'll dispatch this to a handler passed from parent
      const reportData = {
        videoStepId: videoStep.obId,
        reason,
        description: description.trim(),
        reporterId: currentUser.id,
        reporterEmail: currentUser.email,
        reporterName: currentUser.name || currentUser.email
      };

      // Call parent handler to create report
      await onReportSubmitted(reportData);

      setSuccess(true);
      setIsSubmitting(false); // Reset submitting state after success
      
      // Close after success message shows
      setTimeout(() => {
        handleClose();
      }, 1500);
    } catch (err) {
      console.error('Error submitting report:', err);
      setError(err.message || 'Failed to submit report. Please try again.');
      setIsSubmitting(false);
    }
  };

  const reasonLabel = reportReasons.find(r => r.value === reason)?.label || '';

  return (
    <Dialog 
      open={open} 
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '12px'
        }
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          pb: 1
        }}
      >
        <Icon icon="mdi:alert-circle" fontSize={24} color="#ef4444" />
        <Box sx={{ flexGrow: 1 }}>
          Report Video
        </Box>
      </DialogTitle>

      <DialogContent sx={{ pt: 2 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {/* Video Title Info */}
          <Box
            sx={{
              p: 2,
              bgcolor: '#f3f4f6',
              borderRadius: '8px',
              borderLeft: '4px solid #ef4444'
            }}
          >
            <Typography variant="caption" sx={{ color: '#666' }}>
              Reporting
            </Typography>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mt: 0.5 }}>
              {videoStep?.objName || 'Untitled Video'}
            </Typography>
          </Box>

          {/* Privacy Notice */}
          <Alert severity="info" icon={<Icon icon="mdi:information" />}>
            <Typography variant="caption">
              Your report is confidential. The video uploader will not see your identity.
            </Typography>
          </Alert>

          {/* Report Reason */}
          <FormControl fullWidth>
            <InputLabel>Report Reason *</InputLabel>
            <Select
              value={reason}
              label="Report Reason *"
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
              disabled={isSubmitting}
            >
              {reportReasons.map((r) => (
                <MenuItem key={r.value} value={r.value}>
                  {r.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Description */}
          <TextField
            label="Additional Details"
            placeholder={
              reason === 'other'
                ? 'Please describe the issue... (required for "Other" reports)'
                : 'Provide any additional context (optional)'
            }
            multiline
            rows={4}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setError(null);
            }}
            disabled={isSubmitting}
            fullWidth
            variant="outlined"
          />

          {/* Reporter Info (Anonymous Display) */}
          {currentUser && (
            <Box sx={{ pt: 1 }}>
              <Typography variant="caption" sx={{ color: '#999' }}>
                Report submitted by: {currentUser.email}
              </Typography>
            </Box>
          )}

          {/* Error Message */}
          {error && (
            <Alert severity="error" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          {/* Success Message */}
          {success && (
            <Alert severity="success">
              <Typography variant="body2">
                ✓ Report submitted successfully. Thank you for helping keep our community safe.
              </Typography>
            </Alert>
          )}
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button
          onClick={handleClose}
          disabled={isSubmitting}
          variant="outlined"
        >
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={isSubmitting || success || !reason}
          variant="contained"
          color="error"
          startIcon={isSubmitting ? <CircularProgress size={20} /> : <Icon icon="mdi:flag" />}
        >
          {isSubmitting ? 'Submitting...' : 'Submit Report'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
