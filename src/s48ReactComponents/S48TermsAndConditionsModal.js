'use client';

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  Box,
  Typography,
  Checkbox,
  FormControlLabel,
  Button,
  Stack,
} from '@mui/material';

const S48TermsAndConditionsModal = ({ 
  open, 
  onConfirm,
  onCancel,
  htmlFilePath = "/tandcs.html",
  title = "Terms & Conditions"
}) => {
  const [htmlContent, setHtmlContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [scrollableContentRef, setScrollableContentRef] = useState(null);

  useEffect(() => {
    if (open && !htmlContent) {
      loadHtmlContent();
    }
  }, [open, htmlContent]);

  const loadHtmlContent = async () => {
    setLoading(true);
    setError(null);
    setIsConfirmed(false);
    setHasScrolledToBottom(false);
    try {
      const response = await fetch(htmlFilePath);
      if (!response.ok) {
        throw new Error(`Failed to load content: ${response.status}`);
      }
      const content = await response.text();
      setHtmlContent(content);
    } catch (err) {
      console.error('Error loading terms and conditions:', err);
      setError('Unable to load terms and conditions. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const handleScroll = (e) => {
    const element = e.target;
    // Check if scrolled to bottom (with 10px tolerance)
    const isAtBottom = element.scrollHeight - element.scrollTop <= element.clientHeight + 10;
    setHasScrolledToBottom(isAtBottom);
  };

  const handleConfirm = () => {
    if (isConfirmed) {
      onConfirm();
      setIsConfirmed(false);
    }
  };

  const handleCancel = () => {
    setIsConfirmed(false);
    onCancel();
  };

  return (
    <Dialog
      open={open}
      onClose={handleCancel}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { 
          borderRadius: 2,
          maxHeight: '90vh',
          backdropFilter: 'blur(4px)',
        }
      }}
      BackdropProps={{
        sx: {
          backdropFilter: 'blur(3px)',
          backgroundColor: 'rgba(0, 0, 0, 0.3)',
        }
      }}
    >
      <DialogContent 
        sx={{ 
          p: 0,
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '90vh'
        }}
      >
        {/* Header */}
        <Box sx={{ 
          p: 3, 
          borderBottom: '1px solid',
          borderColor: 'divider',
          backgroundColor: 'background.paper'
        }}>
          <Typography variant="h6" component="h2">
            {title}
          </Typography>
        </Box>

        {/* Scrollable Content */}
        <Box
          ref={setScrollableContentRef}
          onScroll={handleScroll}
          sx={{
            flex: 1,
            overflow: 'auto',
            p: 3,
            backgroundColor: 'background.paper',
            '&::-webkit-scrollbar': {
              width: '8px',
            },
            '&::-webkit-scrollbar-track': {
              background: 'transparent',
            },
            '&::-webkit-scrollbar-thumb': {
              background: '#ccc',
              borderRadius: '4px',
              '&:hover': {
                background: '#999',
              },
            },
          }}
        >
          {loading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <Typography variant="body2" color="text.secondary">
                Loading...
              </Typography>
            </Box>
          )}

          {error && (
            <Box sx={{ py: 2 }}>
              <Typography variant="body2" color="error">
                {error}
              </Typography>
            </Box>
          )}

          {htmlContent && !loading && (
            <Box
              sx={{
                '& h1, & h2, & h3, & h4, & h5, & h6': {
                  color: 'text.primary',
                  marginBottom: 2,
                  marginTop: 2,
                  '&:first-of-type': {
                    marginTop: 0,
                  }
                },
                '& p': {
                  marginBottom: 1.5,
                  lineHeight: 1.6,
                  color: 'text.primary',
                },
                '& ul, & ol': {
                  paddingLeft: 2,
                  marginBottom: 1.5,
                },
                '& li': {
                  marginBottom: 0.5,
                  color: 'text.primary',
                },
                '& a': {
                  color: 'primary.main',
                  textDecoration: 'none',
                  '&:hover': {
                    textDecoration: 'underline'
                  }
                },
                '& hr': {
                  borderColor: 'divider',
                  margin: '2rem 0',
                },
                '& strong': {
                  fontWeight: 600,
                },
                '& section': {
                  marginBottom: 2,
                }
              }}
              dangerouslySetInnerHTML={{ __html: htmlContent }}
            />
          )}
        </Box>

        {/* Footer with Confirm Checkbox and Buttons */}
        <Box sx={{ 
          p: 3, 
          borderTop: '1px solid',
          borderColor: 'divider',
          backgroundColor: 'background.paper'
        }}>
          <Stack spacing={2}>
            {/* Scroll Reminder */}
            {!hasScrolledToBottom && htmlContent && !loading && (
              <Typography 
                variant="caption" 
                color="text.secondary"
                sx={{ fontStyle: 'italic' }}
              >
                Please scroll to the bottom to confirm
              </Typography>
            )}

            {/* Confirm Checkbox */}
            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={isConfirmed}
                    onChange={(e) => setIsConfirmed(e.target.checked)}
                    disabled={!hasScrolledToBottom || loading || error}
                  />
                }
                label={
                  <Typography variant="body2">
                    I have read and agree to the Terms &amp; Conditions
                  </Typography>
                }
              />
            </Box>

            {/* Action Buttons */}
            <Stack direction="row" spacing={2} justifyContent="center">
              <Button 
                onClick={handleCancel}
                variant="outlined"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleConfirm}
                variant="contained"
                disabled={!isConfirmed}
              >
                Confirm
              </Button>
            </Stack>
          </Stack>
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default S48TermsAndConditionsModal;
