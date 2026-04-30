import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
  Box,
  Typography
} from '@mui/material';
import { Icon } from '@iconify/react';

const PrivacyPolicyModal = ({ 
  open, 
  onClose, 
  title = "Privacy Policy & Terms",
  htmlFilePath = "/tandcs.html" 
}) => {
  const [htmlContent, setHtmlContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open && !htmlContent) {
      loadHtmlContent();
    }
  }, [open, htmlContent]);

  const loadHtmlContent = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(htmlFilePath);
      if (!response.ok) {
        throw new Error(`Failed to load content: ${response.status}`);
      }
      const content = await response.text();
      setHtmlContent(content);
    } catch (err) {
      console.error('Error loading privacy policy content:', err);
      setError('Unable to load privacy policy content. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { 
          borderRadius: 3,
          maxHeight: '80vh'
        }
      }}
    >
      <DialogTitle sx={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        pb: 1
      }}>
        <Typography variant="h6" component="h2">
          {title}
        </Typography>
        <IconButton
          onClick={onClose}
          size="small"
          sx={{ ml: 1 }}
        >
          <Icon icon="mdi:close" width={20} height={20} />
        </IconButton>
      </DialogTitle>
      
      <DialogContent dividers sx={{ p: 3 }}>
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
                marginTop: 2
              },
              '& p': {
                marginBottom: 1.5,
                lineHeight: 1.6
              },
              '& ul, & ol': {
                paddingLeft: 2,
                marginBottom: 1.5
              },
              '& li': {
                marginBottom: 0.5
              },
              '& a': {
                color: 'primary.main',
                textDecoration: 'none',
                '&:hover': {
                  textDecoration: 'underline'
                }
              }
            }}
            dangerouslySetInnerHTML={{ __html: htmlContent }}
          />
        )}
      </DialogContent>
      
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} variant="contained">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default PrivacyPolicyModal;