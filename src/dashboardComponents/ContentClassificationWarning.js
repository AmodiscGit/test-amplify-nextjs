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
import { getContentLevelById } from '../config/contentLevelConfig';

/**
 * ContentClassificationWarning Modal
 * 
 * Displays a warning modal for Level 2 & 3 content before allowing video playback.
 * Users must check "I understand" and click "Acknowledge" to proceed.
 * No auto-play - explicit user opt-in required.
 * 
 * Per Amodisc policy 3.2:
 * - All content rated Level 2 or 3 displays content warning before viewing
 * - Users must actively acknowledge the warning to proceed
 * - Warning screens clearly describe the nature of the content
 * - Content will not auto-play; users must opt-in to view
 * 
 * @param {boolean} open - Whether modal is open
 * @param {number} contentLevel - Content level (1, 2, or 3)
 * @param {string} videoTitle - Title of the video being played
 * @param {function} onAcknowledge - Callback when user confirms and clicks Acknowledge
 * @param {function} onCancel - Callback when user clicks Cancel
 */
export default function ContentClassificationWarning({
  open,
  contentLevel,
  videoTitle = 'This video',
  onAcknowledge,
  onCancel,
}) {
  const [understood, setUnderstood] = useState(false);
  
  const levelData = getContentLevelById(contentLevel);
  if (!levelData || !levelData.requiresWarning) {
    return null;
  }

  const handleAcknowledge = () => {
    if (understood) {
      setUnderstood(false);
      onAcknowledge();
    }
  };

  const handleCancel = () => {
    setUnderstood(false);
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
          gap: 1.5,
          pb: 1,
          borderBottom: '1px solid #e0e0e0',
        }}
      >
        <Icon
          icon="mdi:alert-circle"
          style={{
            fontSize: '28px',
            color: levelData.badgeColor,
          }}
        />
        <Typography variant="h6" sx={{ fontWeight: 600, m: 0 }}>
          Content Warning
        </Typography>
      </DialogTitle>

      <DialogContent sx={{ pt: 3 }}>
        <Alert 
          severity={levelData.id === 2 ? 'warning' : 'error'}
          icon={<Icon icon={levelData.id === 2 ? 'mdi:alert' : 'mdi:alert-circle'} />}
          sx={{ mb: 2 }}
        >
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {levelData.name}
          </Typography>
        </Alert>

        <Box sx={{ mb: 2.5 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
            Video Content:
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            "{videoTitle}" contains the following:
          </Typography>
          <Typography 
            variant="body2" 
            sx={{ 
              color: levelData.badgeColor, 
              fontWeight: 500,
              p: 1.5,
              backgroundColor: levelData.id === 2 ? 'rgba(234, 179, 8, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              borderRadius: 1,
              borderLeft: `4px solid ${levelData.badgeColor}`,
            }}
          >
            {levelData.description}
          </Typography>
        </Box>

        <Box sx={{ mb: 2.5 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
            Explicit Content Notice:
          </Typography>
          <Typography variant="body2" color="text.secondary">
            This video contains graphic surgical footage including:
          </Typography>
          <Box component="ul" sx={{ mt: 1, ml: 2, color: 'text.secondary' }}>
            <li><Typography variant="body2">Blood and bodily fluids</Typography></li>
            <li><Typography variant="body2">Internal organs and anatomical structures</Typography></li>
            <li><Typography variant="body2">Invasive surgical procedures</Typography></li>
            <li><Typography variant="body2">Potentially traumatic imagery</Typography></li>
          </Box>
        </Box>

        <Box sx={{ mb: 1 }}>
          <FormControlLabel
            control={
              <Checkbox
                checked={understood}
                onChange={(e) => setUnderstood(e.target.checked)}
                sx={{ mr: 1 }}
              />
            }
            label={
              <Typography variant="body2">
                I understand and acknowledge the content warning above
              </Typography>
            }
          />
        </Box>
      </DialogContent>

      <DialogActions
        sx={{
          borderTop: '1px solid #e0e0e0',
          pt: 2,
          pb: 2,
          px: 3,
        }}
      >
        <Button
          onClick={handleCancel}
          variant="outlined"
          sx={{ textTransform: 'none' }}
        >
          Cancel
        </Button>
        <Button
          onClick={handleAcknowledge}
          disabled={!understood}
          variant="contained"
          sx={{
            textTransform: 'none',
            backgroundColor: levelData.id === 2 ? '#f59e0b' : '#ef4444',
            '&:hover': {
              backgroundColor: levelData.id === 2 ? '#d97706' : '#dc2626',
            },
          }}
        >
          Acknowledge
        </Button>
      </DialogActions>
    </Dialog>
  );
}
