'use client';

import { useRouter } from 'next/router';
import { Box, Button, Typography, Container } from '@mui/material';
import { Icon } from '@iconify/react';
import { brandColours } from 'amostyles/brandColours';
import AuthGuard from 'src/s48/Security/guards/AuthGuard';

export default function WelcomeToVFP() {
  const router = useRouter();

  const handleStartClick = () => {
    // Navigate to PromptMaker - the redirect/refresh effect allows data to sync
    router.push('/app/PromptMaker');
  };

  return (
    <AuthGuard>
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: `linear-gradient(135deg, ${brandColours.lightColour}15 0%, ${brandColours.alertColour}15 100%)`,
          padding: 2,
        }}
      >
        <Container maxWidth="sm">
          <Box
            sx={{
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: 3,
              backgroundColor: 'background.paper',
              padding: 4,
              borderRadius: 2,
              boxShadow: 3,
            }}
          >
            {/* Celebration Icon */}
            <Icon
              icon="mdi:star-outline"
              sx={{
                fontSize: '80px',
                color: brandColours.alertColour,
              }}
            />

            {/* Main Title */}
            <Typography
              variant="h3"
              component="h1"
              sx={{
                fontWeight: 'bold',
                color: brandColours.lightColour,
                mb: 1,
              }}
            >
              Welcome!
            </Typography>

            {/* Subtitle */}
            <Typography
              variant="h6"
              sx={{
                color: 'text.secondary',
                fontWeight: 500,
                mb: 2,
              }}
            >
              You've successfully joined the
            </Typography>

            {/* Program Name */}
            <Typography
              variant="h5"
              sx={{
                color: brandColours.alertColour,
                fontWeight: 'bold',
                mb: 3,
              }}
            >
              Amodisc Virtual Fellowship Programme
            </Typography>

            {/* Description */}
            <Typography
              variant="body1"
              sx={{
                color: 'text.secondary',
                mb: 4,
                lineHeight: 1.8,
              }}
            >
              Your account has been created and you're all set to begin your learning journey. 
              Click the button below to access the platform and start exploring.
            </Typography>

            {/* Start Button */}
            <Button
              variant="contained"
              size="large"
              onClick={handleStartClick}
              sx={{
                backgroundColor: brandColours.lightColour,
                color: '#fff',
                padding: '12px 40px',
                fontSize: '16px',
                fontWeight: 'bold',
                textTransform: 'none',
                borderRadius: 1,
                '&:hover': {
                  backgroundColor: brandColours.alertColour,
                  transform: 'scale(1.02)',
                },
                transition: 'all 0.3s ease',
              }}
            >
              Start Here
            </Button>

            {/* Optional: Additional info */}
            <Typography
              variant="caption"
              sx={{
                color: 'text.disabled',
                mt: 2,
              }}
            >
              Setting up your profile...
            </Typography>
          </Box>
        </Container>
      </Box>
    </AuthGuard>
  );
}

WelcomeToVFP.authGuard = true;
WelcomeToVFP.guestGuard = false;
