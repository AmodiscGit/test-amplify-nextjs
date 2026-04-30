'use client';

import { color } from "@mui/system";
import { brandColours } from "amostyles/brandColours";
import React from "react";
import { Box } from "@mui/material";
import { useTheme } from "@mui/material/styles";


import { S48Login } from "src/s48ReactComponents";

export default function LoginPage() {
    const theme = useTheme();

  return (
    <Box
      sx={{
        width: "100vw",
        minHeight: "100vh",
        maxWidth: "90vw",
        boxSizing: "border-box",
        overflowX: "hidden",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        px: 2,
        mt: 8,
      }}
    >
      <Box
        sx={{
          width: "90%",
          maxWidth: 400,
          mx: "auto",
        }}
      >
    <S48Login
      sx={{ mt: 8 }}
      strings={{ title: "Sign In", submitLabel: "Login" }}
      successRedirect="/app/PromptMaker"
      signupPath="/signup"
      signupText="sign up"
      forgotPath="/forgotpassword"
      forgotText="Forgotten password?"
      loginButtonStyle={{ backgroundColor: brandColours.lightColour, color: "#fff" }}
      minorButtonStyle={{ color: brandColours.alertColour }}
    />
    </Box>
  </Box>
  );
}

// Mark this page as guest-only to avoid AuthGuard redirect loops
// and allow unauthenticated users to access it.
LoginPage.guestGuard = true;
LoginPage.authGuard = false;