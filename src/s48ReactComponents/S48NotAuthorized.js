'use client';

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Box, Stack, Typography, LinearProgress, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useAuth } from "src/s48/Hooks/useAuth";
import { useRouter } from "next/router";

// Minimal, styled "Not Authorized" screen that auto-redirects to signin
// Props:
// - sx: MUI sx override for the root container
// - strings: { title, subtitle, redirecting }
// - header, logo: optional ReactNodes to render above the title
// - delaySeconds: number (default 3) before redirect to signin
export default function S48NotAuthorized({
  sx,
  strings = {},
  header,
  logo,
  delaySeconds = 3,
}) {
  const { logout } = useAuth();
  const theme = useTheme();
  const prefersDarkMode = useMediaQuery("(prefers-color-scheme: dark)");
  const isDark = theme.palette.mode === "dark" || prefersDarkMode;
  const router = useRouter();
  const [elapsedMs, setElapsedMs] = useState(0);
  const totalMs = Math.max(0, Number(delaySeconds || 0)) * 1000;
  const startedRef = useRef(false);

  console.log('S48NotAuthorized: Component mounted, starting redirect timer');

  const ui = useMemo(
    () => ({
      title: "Not authorized",
      subtitle: "You don't have permission to access this application.",
      redirecting: (s) => `Redirecting to sign in page in ${s}s...`,
      ...strings,
    }),
    [strings]
  );

  useEffect(() => {
    console.log('S48NotAuthorized: useEffect triggered, starting timer');
    if (startedRef.current) return;
    startedRef.current = true;

    const start = Date.now();
    const tickMs = 100; // smooth progress updates
    const timer = setInterval(() => {
      const now = Date.now();
      const elapsed = now - start;
      setElapsedMs(elapsed);
      if (elapsed >= totalMs) {
        console.log('S48NotAuthorized: Timer complete, logging out and redirecting');
        clearInterval(timer);
        
        // Perform immediate cleanup and redirect to break any potential loops
        try {
          // Clear any local storage immediately
          localStorage.clear();
          sessionStorage.clear();
          console.log('S48NotAuthorized: Cleared local storage');
        } catch (storageError) {
          console.warn('Error clearing storage:', storageError);
        }
        
        // Call logout but don't wait for it - do immediate redirect
        logout().catch((e) => {
          console.warn('Error during logout (continuing with redirect):', e);
        });
        
        // Force immediate navigation to login with replace to prevent back navigation
        console.log('S48NotAuthorized: Forcing redirect to login');
        if (typeof window !== 'undefined') {
          // Use location.replace to prevent going back to this page
          window.location.replace('/login');
        } else {
          router.replace('/login');
        }
      }
    }, tickMs);

    return () => {
      console.log('S48NotAuthorized: Cleanup timer');
      clearInterval(timer);
    };
  }, [totalMs, logout, router]);

  const remainingSeconds = Math.max(0, Math.ceil((totalMs - elapsedMs) / 1000));
  const progress =
    totalMs > 0 ? Math.min(100, (elapsedMs / totalMs) * 100) : 100;

  return (
    <Box
      component="section"
      sx={{
        width: "100%",
        maxWidth: 520,
        mx: "auto",
        px: 3,
        py: 4,
        display: "flex",
        flexDirection: "column",
        gap: 2,
        textAlign: "center",
        ...(isDark
          ? {
              color: theme.palette.common.white,
              '& .MuiTypography-root': {
                color: theme.palette.common.white,
              },
            }
          : {}),
        ...sx,
      }}
    >
      {logo ? <Box sx={{ alignSelf: "center" }}>{logo}</Box> : null}
      {header ? (
        <Box>{header}</Box>
      ) : (
        <Typography
          variant="h4"
          component="h1"
          sx={{ color: isDark ? theme.palette.common.white : "#FF8042" }}
        >
          {ui.title}
        </Typography>
      )}

      <Stack spacing={1} alignItems="center">
        {ui.subtitle ? (
          <Typography
            variant="body1"
            sx={{ color: isDark ? theme.palette.common.white : "#94a3b8" }}
          >
            {ui.subtitle}
          </Typography>
        ) : null}

        <Typography
          variant="body2"
          sx={{ color: isDark ? theme.palette.common.white : "#94a3b8" }}
        >
          {typeof ui.redirecting === "function"
            ? ui.redirecting(remainingSeconds)
            : ui.redirecting}
        </Typography>

        <LinearProgress
          variant="determinate"
          value={progress}
          sx={{ width: "100%", mt: 1 }}
        />
      </Stack>
    </Box>
  );
}
