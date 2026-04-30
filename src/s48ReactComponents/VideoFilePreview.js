import { Box, Typography, CircularProgress } from '@mui/material';
import { Icon } from '@iconify/react';
import { useSignedFileUrl } from 'src/s48/Hooks';

/**
 * VideoFilePreview Component
 * 
 * Displays a single video file with:
 * - File metadata (name, size, key)
 * - Video player with HTML5 controls
 * - Loading state while generating signed URL
 * - Error handling with user feedback
 * 
 * Uses useSignedFileUrl hook to generate presigned URLs for S3 access
 * Each component instance has its own hook call at top level (React compliance)
 */
export default function VideoFilePreview({ file, index, stepObjectId }) {
  const { url: signedUrl, ensuring: urlLoading } = useSignedFileUrl({
    obId: stepObjectId,
    fileGroup: 'VIDEO',
    index: index,
    expiresIn: 3600 // 1 hour
  });

  const videoUrl = signedUrl || null;

  // Log for debugging
  console.log('🎬 Video URL Debug:', {
    fileName: file?.fileName,
    fileKey: file?.fileKey,
    signedUrl: videoUrl,
    isLoading: urlLoading,
    fileSize: file?.fileSize,
    fullFileObject: file
  });

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        padding: '1.5rem',
        backgroundColor: '#f8fafc',
        border: '1px solid #e2e8f0',
        borderRadius: '0.5rem'
      }}
    >
      {/* File metadata */}
      <Box>
        <Typography variant="body2" sx={{ fontWeight: '600', color: '#1e293b', marginBottom: '0.25rem' }}>
          <Icon icon="mdi:file-video" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
          {file?.fileName || 'Unnamed file'}
        </Typography>
        <Typography variant="caption" sx={{ color: '#64748b', display: 'block', marginBottom: '0.5rem' }}>
          Size: {file?.fileSize ? (parseInt(file.fileSize) / (1024 * 1024)).toFixed(2) + ' MB' : 'Unknown'}
        </Typography>
        <Typography variant="caption" sx={{ color: '#94a3b8', fontFamily: 'monospace', wordBreak: 'break-all' }}>
          {file?.fileKey?.slice(0, 40)}...
        </Typography>
      </Box>

      {/* Video Player */}
      {urlLoading ? (
        <Box
          sx={{
            position: 'relative',
            paddingTop: '56.25%',
            backgroundColor: '#000',
            borderRadius: '0.375rem',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)'
          }}
        >
          <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}>
            <CircularProgress sx={{ color: '#7c3aed' }} />
            <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', textAlign: 'center', mt: 1 }}>
              Generating signed URL...
            </Typography>
          </Box>
        </Box>
      ) : videoUrl ? (
        <Box
          sx={{
            position: 'relative',
            paddingTop: '56.25%', // 16:9 aspect ratio
            backgroundColor: '#000',
            borderRadius: '0.375rem',
            overflow: 'hidden',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)'
          }}
        >
          <video
            controls
            crossOrigin="anonymous"
            preload="metadata"
            onError={(e) => {
              console.error('🎬 Video playback error:', {
                error: e,
                videoUrl: videoUrl,
                message: e.target?.error?.message
              });
            }}
            onLoadStart={() => console.log('🎬 Video loading started:', videoUrl)}
            onCanPlay={() => console.log('🎬 Video can play:', videoUrl)}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              backgroundColor: '#000'
            }}
          >
            <source src={videoUrl} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        </Box>
      ) : (
        <Box
          sx={{
            padding: '2rem',
            textAlign: 'center',
            backgroundColor: '#f1f5f9',
            borderRadius: '0.375rem',
            border: '1px dashed #cbd5e1'
          }}
        >
          <Icon icon="mdi:alert-circle" style={{ fontSize: '1.5rem', color: '#f59e0b', marginBottom: '0.5rem' }} />
          <Typography variant="body2" sx={{ color: '#92400e' }}>
            Unable to generate video URL
          </Typography>
        </Box>
      )}
    </Box>
  );
}
