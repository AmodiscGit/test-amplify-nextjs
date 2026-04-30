'use client';

import React, { useState } from 'react';
import { Box, Typography, Card, CardContent, Button } from '@mui/material';
import { Icon } from '@iconify/react';
import EyeTrackingDashboard from './EyeTrackingDashboard';
import HandTrackingDashboard from './HandTrackingDashboard';

const AnalyticsComponent = () => {
  const [currentView, setCurrentView] = useState('main'); // 'main', 'eyeTracking', 'handTracking'

  const handleEyeTrackingClick = () => {
    setCurrentView('eyeTracking');
  };

  const handleHandTrackingClick = () => {
    setCurrentView('handTracking');
  };

  const handleBackToMain = () => {
    setCurrentView('main');
  };

  // Show Eye Tracking Dashboard
  if (currentView === 'eyeTracking') {
    return (
      <Box>
        <Box sx={{ p: 2, borderBottom: '1px solid #e2e8f0' }}>
          <Button 
            onClick={handleBackToMain}
            startIcon={<Icon icon="mdi:arrow-left" />}
            sx={{ mb: 1 }}
          >
            Back to Analytics
          </Button>
        </Box>
        <EyeTrackingDashboard />
      </Box>
    );
  }

  // Show Hand Tracking Dashboard
  if (currentView === 'handTracking') {
    return (
      <Box>
        <Box sx={{ p: 2, borderBottom: '1px solid #e2e8f0' }}>
          <Button 
            onClick={handleBackToMain}
            startIcon={<Icon icon="mdi:arrow-left" />}
            sx={{ mb: 1 }}
          >
            Back to Analytics
          </Button>
        </Box>
        <HandTrackingDashboard />
      </Box>
    );
  }

  // Main Analytics View
  return (
    <Box className="s48-fade-in" sx={{ 
      padding: { xs: '2rem', md: '3rem' },
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '60vh'
    }}>
      <Box sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
        gap: 4,
        maxWidth: '800px',
        width: '100%'
      }}>
        {/* Eye Tracking Metrics Button */}
        <Card 
          elevation={3}
          sx={{
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            aspectRatio: '1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#f8fafc',
            border: '2px solid transparent',
            '&:hover': {
              transform: 'translateY(-4px)',
              boxShadow: '0 12px 24px rgba(37, 99, 235, 0.15)',
              borderColor: '#2563eb',
              backgroundColor: '#f1f5f9'
            }
          }}
          onClick={handleEyeTrackingClick}
        >
          <CardContent sx={{
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            padding: '2rem'
          }}>
            <Icon 
              icon="mdi:eye-outline" 
              style={{ 
                fontSize: '4rem', 
                color: '#2563eb', 
                marginBottom: '1rem' 
              }} 
            />
            <Typography 
              variant="h5" 
              sx={{ 
                color: '#1e293b', 
                fontWeight: 'bold',
                textAlign: 'center'
              }}
            >
              Eye Tracking Metrics
            </Typography>
            <Typography 
              variant="body2" 
              sx={{ 
                color: '#64748b', 
                mt: 1,
                textAlign: 'center'
              }}
            >
              View gaze patterns and focus areas
            </Typography>
          </CardContent>
        </Card>

        {/* Hand Tracking Metrics Button */}
        <Card 
          elevation={3}
          sx={{
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            aspectRatio: '1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#f8fafc',
            border: '2px solid transparent',
            '&:hover': {
              transform: 'translateY(-4px)',
              boxShadow: '0 12px 24px rgba(16, 185, 129, 0.15)',
              borderColor: '#10b981',
              backgroundColor: '#f0fdf4'
            }
          }}
          onClick={handleHandTrackingClick}
        >
          <CardContent sx={{
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            padding: '2rem'
          }}>
            <Icon 
              icon="mdi:hand-back-right-outline" 
              style={{ 
                fontSize: '4rem', 
                color: '#10b981', 
                marginBottom: '1rem' 
              }} 
            />
            <Typography 
              variant="h5" 
              sx={{ 
                color: '#1e293b', 
                fontWeight: 'bold',
                textAlign: 'center'
              }}
            >
              Hand Tracking Metrics
            </Typography>
            <Typography 
              variant="body2" 
              sx={{ 
                color: '#64748b', 
                mt: 1,
                textAlign: 'center'
              }}
            >
              Analyze hand movements and gestures
            </Typography>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
};

export default AnalyticsComponent;