'use client';

import { useState, useRef, useEffect } from 'react';
import { Box, IconButton, Slider, Typography } from '@mui/material';
import { Icon } from '@iconify/react';

export default function VideoPlayer({ 
  src = null, 
  title = "Video Player",
  autoplay = false,
  controls = true 
}) {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const updateTime = () => setCurrentTime(video.currentTime);
    const updateDuration = () => setDuration(video.duration);

    video.addEventListener('timeupdate', updateTime);
    video.addEventListener('loadedmetadata', updateDuration);

    return () => {
      video.removeEventListener('timeupdate', updateTime);
      video.removeEventListener('loadedmetadata', updateDuration);
    };
  }, []);

  const togglePlayPause = () => {
    const video = videoRef.current;
    if (video.paused) {
      video.play();
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (event, newValue) => {
    const video = videoRef.current;
    video.currentTime = newValue;
    setCurrentTime(newValue);
  };

  const handleVolumeChange = (event, newValue) => {
    const video = videoRef.current;
    video.volume = newValue;
    setVolume(newValue);
    setIsMuted(newValue === 0);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (isMuted) {
      video.volume = volume || 0.5;
      setIsMuted(false);
    } else {
      video.volume = 0;
      setIsMuted(true);
    }
  };

  const formatTime = (time) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (!src) {
    return (
      <Box className="s48-fade-in" sx={{ 
        height: '100%', 
        display: 'flex', 
        flexDirection: 'column',
        alignItems: 'center', 
        justifyContent: 'center',
        color: 'text.secondary',
        textAlign: 'center'
      }}>
        <Icon icon="mdi:video-outline" style={{ fontSize: '4rem', marginBottom: '1rem', opacity: 0.5 }} />
        <Typography variant="h6" sx={{ mb: 1 }}>No Video Selected</Typography>
        <Typography variant="body2">
          Select a video step from the sidebar or upload a new one
        </Typography>
      </Box>
    );
  }

  return (
    <Box className="s48-fade-in" sx={{ 
      height: '100%', 
      display: 'flex', 
      flexDirection: 'column',
      bgcolor: '#000',
      position: 'relative'
    }}>
      {/* Video Element */}
      <Box sx={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        <video
          ref={videoRef}
          src={src}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain'
          }}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          autoPlay={autoplay}
        />
        
        {/* Play/Pause Overlay */}
        <Box
          onClick={togglePlayPause}
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: controls ? '80px' : 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            bgcolor: 'rgba(0,0,0,0.3)',
            opacity: 0,
            transition: 'opacity 0.3s ease',
            '&:hover': {
              opacity: 1
            }
          }}
        >
          <IconButton
            sx={{
              bgcolor: 'rgba(255,255,255,0.9)',
              color: '#000',
              fontSize: '3rem',
              '&:hover': {
                bgcolor: 'rgba(255,255,255,1)',
              }
            }}
          >
            <Icon icon={isPlaying ? "mdi:pause" : "mdi:play"} />
          </IconButton>
        </Box>
      </Box>

      {/* Controls */}
      {controls && (
        <Box sx={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          bgcolor: 'rgba(0,0,0,0.8)',
          color: 'white',
          p: 2,
          display: 'flex',
          alignItems: 'center',
          gap: 2
        }}>
          {/* Play/Pause Button */}
          <IconButton onClick={togglePlayPause} sx={{ color: 'white' }}>
            <Icon icon={isPlaying ? "mdi:pause" : "mdi:play"} />
          </IconButton>

          {/* Progress Bar */}
          <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="caption">
              {formatTime(currentTime)}
            </Typography>
            <Slider
              value={currentTime}
              max={duration}
              onChange={handleSeek}
              sx={{
                color: 'white',
                '& .MuiSlider-thumb': {
                  bgcolor: 'white'
                },
                '& .MuiSlider-track': {
                  bgcolor: 'white'
                },
                '& .MuiSlider-rail': {
                  bgcolor: 'rgba(255,255,255,0.3)'
                }
              }}
            />
            <Typography variant="caption">
              {formatTime(duration)}
            </Typography>
          </Box>

          {/* Volume Control */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: '120px' }}>
            <IconButton onClick={toggleMute} sx={{ color: 'white' }}>
              <Icon icon={isMuted ? "mdi:volume-off" : "mdi:volume-high"} />
            </IconButton>
            <Slider
              value={isMuted ? 0 : volume}
              max={1}
              step={0.1}
              onChange={handleVolumeChange}
              sx={{
                width: 60,
                color: 'white',
                '& .MuiSlider-thumb': {
                  bgcolor: 'white'
                },
                '& .MuiSlider-track': {
                  bgcolor: 'white'
                },
                '& .MuiSlider-rail': {
                  bgcolor: 'rgba(255,255,255,0.3)'
                }
              }}
            />
          </Box>
        </Box>
      )}
    </Box>
  );
}