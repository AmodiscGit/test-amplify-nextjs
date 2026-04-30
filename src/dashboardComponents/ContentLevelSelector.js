import React from 'react';
import {
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  Box,
  Typography,
  Paper,
} from '@mui/material';
import { Icon } from '@iconify/react';
import { CONTENT_LEVELS, getAllContentLevels } from '../config/contentLevelConfig';

/**
 * ContentLevelSelector Component
 * 
 * MUI component for selecting surgical content classification level.
 * Users choose Level 1, 2, or 3 when uploading videos.
 * 
 * @param {number} value - Currently selected content level (1, 2, or 3)
 * @param {function} onChange - Callback when selection changes, receives level ID
 * @param {boolean} required - Whether field is required (default: true)
 * @param {string} error - Error message to display (default: null)
 */
export default function ContentLevelSelector({ 
  value, 
  onChange, 
  required = true,
  error = null 
}) {
  const levels = getAllContentLevels();
  const getIconForLevel = (levelId) => {
    switch (levelId) {
      case 1:
        return 'mdi:information-slab-circle';
      case 2:
        return 'mdi:alert';
      case 3:
        return 'mdi:alert-circle';
      default:
        return 'mdi:help-circle';
    }
  };

  return (
    <FormControl 
      fullWidth 
      required={required}
      error={!!error}
      sx={{ my: 2 }}
    >
      <FormLabel 
        sx={{ 
          fontWeight: 600, 
          color: 'text.primary',
          mb: 2 
        }}
      >
        Content Classification Level {required && ' *'}
      </FormLabel>
      <Typography 
        variant="body2" 
        sx={{ mb: 2, color: 'text.secondary' }}
      >
        Please classify the surgical content in your video according to graphic content level.
      </Typography>

      <RadioGroup
        value={value || 3}
        onChange={(e) => onChange(parseInt(e.target.value))}
      >
        {levels.map((level) => (
          <Paper
            key={level.id}
            elevation={0}
            sx={{
              border: value === level.id ? `2px solid #1976d2` : `1px solid #e0e0e0`,
              borderRadius: 1,
              p: 2,
              mb: 1.5,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              backgroundColor: value === level.id ? 'rgba(25, 118, 210, 0.05)' : '#fafafa',
              '&:hover': {
                backgroundColor: value === level.id ? 'rgba(25, 118, 210, 0.05)' : '#f5f5f5',
                borderColor: value === level.id ? '#1976d2' : '#d0d0d0',
              },
            }}
          >
            <FormControlLabel
              value={level.id}
              control={<Radio />}
              label={
                <Box sx={{ ml: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                    <Icon 
                      icon={getIconForLevel(level.id)} 
                      style={{
                        fontSize: '20px',
                        color: level.badgeColor,
                      }}
                    />
                    <Typography 
                      variant="subtitle2" 
                      sx={{ fontWeight: 600, color: 'text.primary' }}
                    >
                      {level.name}
                    </Typography>
                  </Box>
                  <Typography 
                    variant="body2" 
                    sx={{ color: 'text.secondary', ml: 3 }}
                  >
                    {level.description}
                  </Typography>
                </Box>
              }
              sx={{ width: '100%', m: 0 }}
            />
          </Paper>
        ))}
      </RadioGroup>

      {error && (
        <Typography 
          variant="caption" 
          sx={{ color: 'error.main', mt: 1, display: 'block' }}
        >
          {error}
        </Typography>
      )}
    </FormControl>
  );
}
