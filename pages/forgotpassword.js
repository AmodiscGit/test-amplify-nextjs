'use client';

import { color } from "@mui/system";
import React from "react";
import { S48ForgotPassword } from "src/s48ReactComponents";
import { brandColours } from "amostyles/brandColours";

export default function ForgotPassword() {
  return (
    <S48ForgotPassword
      sx={{ mt: 8 }}
      strings={{
        requestTitle: "Forgot your password?",
        requestButton: "Send reset code",
        confirmTitle: "Enter the code to reset",
        confirmButton: "Reset password",
      }}
      // Keep user on this page; do not auto-redirect
      autoRedirectOnSuccess={false}
      // Provide a back-to-login button
      loginPath="/login"
      loginText="Back to login"
      verificationSuccessRedirectPath="/app/home"
      minorButtonStyle={{ color: brandColours.alertColour }}
      loginButtonStyle={{
        backgroundColor: brandColours.lightColour,
        color: "#fff",
      }}
    />
  );
}

// Mark this page as guest-only to avoid AuthGuard redirect loops
// and allow unauthenticated users to access it.
ForgotPassword.guestGuard = true;
ForgotPassword.authGuard = false;