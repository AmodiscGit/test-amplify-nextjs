'use client';

import React from 'react';
import { Typography } from '@mui/material';
import { Icon } from '@iconify/react';

const WelcomeComponent = ({ user }) => {
  return (
    <div className="s48-fade-in" style={{ textAlign: 'center', padding: '2rem' }}>
      <Icon icon="mdi:school" style={{ fontSize: '4rem', color: '#2563eb', marginBottom: '1rem' }} />
      <Typography variant="h4" sx={{ mb: 2, color: '#1e293b' }}>
        Welcome to the AMODISC Virtual Fellowship Programme
      </Typography>
      <Typography variant="body1" sx={{ mb: 2, color: '#64748b' }}>
        Hello {user?.name || user?.email || 'User'}!
      </Typography>
      <Typography variant="body2" sx={{ color: '#64748b' }}>
        Select a component from the sidebar to get started or use the chat interface below.
      </Typography>
      
      {/* Large AMODisc Logo */}
      <div style={{ marginTop: '3rem', display: 'flex', justifyContent: 'center' }}>
        <img 
          src="/amodisc_logo.png" 
          alt="AMODisc Logo" 
          style={{ 
            maxWidth: '400px', 
            width: '100%', 
            height: 'auto',
            filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.1))'
          }}
          onError={(e) => {
            // Fallback if logo file not found - show text logo
            e.target.style.display = 'none';
            e.target.nextElementSibling.style.display = 'block';
          }}
        />
        <div style={{ 
          display: 'none', 
          fontSize: '3rem', 
          fontWeight: 'bold', 
          color: '#2563eb',
          textAlign: 'center',
          marginTop: '2rem'
        }}>
          AMODISC
        </div>
      </div>
    </div>
  );
};

export default WelcomeComponent;