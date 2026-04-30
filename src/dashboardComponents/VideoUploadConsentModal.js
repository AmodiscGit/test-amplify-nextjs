import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Checkbox,
  FormControlLabel,
  Box,
  Typography,
  Alert,
} from '@mui/material';
import { Icon } from '@iconify/react';
import { VIDEO_UPLOAD_CHECKLIST, validateVideoUploadChecklist } from '../../config/videoUploadChecklist';

/**
 * VideoUploadConsentModal
 * 
 * Modal dialog that presents a checklist of consent items and privacy requirements
 * that users must agree to before uploading videos. All items must be checked to proceed.
 */
export default function VideoUploadConsentModal({ open, onConfirm, onCancel }) {
  const [checkedItems, setCheckedItems] = useState(
    VIDEO_UPLOAD_CHECKLIST.reduce((acc, item) => {
      acc[item.id] = false;
      return acc;
    }, {})
  );

  const isComplete = validateVideoUploadChecklist(checkedItems);
  const checkedCount = Object.values(checkedItems).filter(Boolean).length;

  const handleCheckChange = (itemId) => {
    setCheckedItems(prev => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  const handleConfirm = () => {
    if (isComplete) {
      // Reset checked items for next use
      setCheckedItems(
        VIDEO_UPLOAD_CHECKLIST.reduce((acc, item) => {
          acc[item.id] = false;
          return acc;
        }, {})
      );
      onConfirm();
    }
  };

  const handleCancel = () => {
    // Reset checked items when closing
    setCheckedItems(
      VIDEO_UPLOAD_CHECKLIST.reduce((acc, item) => {
        acc[item.id] = false;
        return acc;
      }, {})
    );
    onCancel();
  };

  return (
    <Dialog
      open={open}
      onClose={handleCancel}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '0.75rem',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
        },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          backgroundColor: '#f8fafc',
          borderBottom: '1px solid #e2e8f0',
          fontWeight: '700',
          color: '#1e293b',
          padding: '1.5rem',
        }}
      >
        <Icon icon="mdi:checkbox-multiple-marked" style={{ fontSize: '1.5rem', color: '#7c3aed' }} />
        Video Upload Consent
      </DialogTitle>

      <DialogContent sx={{ padding: '1.5rem' }}>
        <Alert
          severity="info"
          icon={<Icon icon="mdi:information" />}
          sx={{
            marginBottom: '1.5rem',
            backgroundColor: '#e0f2fe',
            color: '#0369a1',
            border: '1px solid #0ea5e9',
            borderRadius: '0.5rem',
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: '500' }}>
            Please confirm all items below before uploading your video.
          </Typography>
        </Alert>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {VIDEO_UPLOAD_CHECKLIST.map((item, index) => (
            <FormControlLabel
              key={item.id}
              control={
                <Checkbox
                  checked={checkedItems[item.id] || false}
                  onChange={() => handleCheckChange(item.id)}
                  sx={{
                    color: '#cbd5e1',
                    '&.Mui-checked': {
                      color: '#7c3aed',
                    },
                  }}
                />
              }
              label={
                <Typography
                  variant="body2"
                  sx={{
                    color: checkedItems[item.id] ? '#0f172a' : '#64748b',
                    fontWeight: checkedItems[item.id] ? '500' : '400',
                    transition: 'color 0.2s ease',
                    lineHeight: '1.5',
                  }}
                >
                  <span style={{ fontWeight: '600', marginRight: '0.25rem' }}>
                    {index + 1}.
                  </span>
                  {item.label}
                </Typography>
              }
              sx={{
                alignItems: 'flex-start',
                marginLeft: 0,
                paddingTop: '0.25rem',
              }}
            />
          ))}
        </Box>

        {/* <Box
          sx={{
            marginTop: '1.5rem',
            padding: '1rem',
            backgroundColor: '#fafaf9',
            borderRadius: '0.5rem',
            borderLeft: '4px solid #7c3aed',
          }}
        >
          <Typography variant="caption" sx={{ color: '#64748b', lineHeight: '1.6' }}>
            <strong>Progress:</strong> {checkedCount} of {VIDEO_UPLOAD_CHECKLIST.length} items confirmed
          </Typography>
        </Box> */}
      </DialogContent>

      <DialogActions
        sx={{
          padding: '1.5rem',
          borderTop: '1px solid #e2e8f0',
          display: 'flex',
          gap: '0.75rem',
          justifyContent: 'flex-end',
        }}
      >
        <Button
          onClick={handleCancel}
          sx={{
            textTransform: 'none',
            color: '#64748b',
            '&:hover': {
              backgroundColor: '#f1f5f9',
            },
          }}
        >
          Cancel
        </Button>
        <Button
          onClick={handleConfirm}
          disabled={!isComplete}
          variant="contained"
          sx={{
            textTransform: 'none',
            backgroundColor: isComplete ? '#7c3aed' : '#cbd5e1',
            color: isComplete ? '#fff' : '#94a3b8',
            fontWeight: '600',
            '&:hover': isComplete ? {
              backgroundColor: '#6d28d9',
            } : {},
            '&:disabled': {
              cursor: 'not-allowed',
            },
          }}
        >
          Proceed with Upload
        </Button>
      </DialogActions>
    </Dialog>
  );
}
