'use client';

import { color } from "@mui/system";
import React from "react";
import { S48ForgotPassword } from "src/s48ReactComponents";
import { brandColours } from "amostyles/brandColours";

export default function alreadyRegistered() {
  return (
   <>
   <div style={{textAlign: 'center', marginTop: '50px'}}>
    <h1>Great to see you again! You are already registered with Amodisc on another app</h1>
    <p>The great news is that you can use the same login credentials across all Amodisc apps, including this one.</p>
    <p>If you have forgotten your password, you can reset it using the link below.</p>
    <S48ForgotPassword
      sx={{ mt: 2 }}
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
    <p>Please proceed to the login page.</p>
    <a href="/login" style={{color: brandColours.lightColour, textDecoration: 'none', fontWeight: 'bold'}}>Go to Login</a>
   </div> 
   </> 
  );
}

// Mark this page as guest-only to avoid AuthGuard redirect loops
// and allow unauthenticated users to access it.
alreadyRegistered.guestGuard = true;
alreadyRegistered.authGuard = false;