'use client';

import React, { useRef, useState } from "react";
import { useTheme } from "@mui/material/styles";
import event from 'events';
import {
  Box,
  Stack,
  TextField,
  Typography,
  LinearProgress,
  Button,
  InputAdornment,
  IconButton,
  useMediaQuery,
} from "@mui/material";
import LoadingButton from "@mui/lab/LoadingButton";
import { Icon } from "@iconify/react";
import { useAuth } from "src/s48/Hooks/useAuth";
import { useRouter } from "next/router";

// Simple, reusable login component using Amplify via AuthContext
// Props:
// - sx: MUI sx styles for the root container
// - strings: optional overrides for UI text
// - renderFields: optional render-prop to customize form controls
//   renderFields({ email, setEmail, password, setPassword, submitting, emailRef, fieldVariant }) => ReactNode
// - actions: optional ReactNode rendered under the submit button (e.g., links)
// - header / logo: optional ReactNodes rendered above the title
// - fieldVariant: MUI TextField variant for built-in fields; defaults to 'standard'
// - signupPath / signupText: if provided, renders a clickable option to navigate to signup
// - forgotPath / forgotText: if provided, renders a clickable option to navigate to password reset
const defaultStrings = {
  title: "Login",
  emailLabel: "Email",
  passwordLabel: "Password",
  submitLabel: "Sign in",
};

export default function S48Login({
  sx,
  strings = {},
  renderFields,
  actions,
  header,
  logo,
  successRedirect,
  fieldVariant = "standard",
  signupPath,
  signupText,
  forgotPath,
  forgotText,
  loginButtonStyle,
  minorButtonStyle,
  // Optional icon overrides for password visibility toggle
  passwordIconShow = "mdi:eye",
  passwordIconHide = "mdi:eye-off",
}) {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const emailRef = useRef(null);
  const [showPassword, setShowPassword] = useState(false);
  const theme = useTheme();
  const prefersDarkMode = useMediaQuery("(prefers-color-scheme: dark)");
  const isDark = theme.palette.mode === "dark" || prefersDarkMode;
  const ui = { ...defaultStrings, ...strings };

console.log("Theme mode:", theme.palette.mode, "prefersDarkMode:", prefersDarkMode);

  const onSubmit = async (e) => {
    e?.preventDefault?.();
    setSubmitting(true);
    setError(null);
    console.log('S48Login: Attempting login with:', { email, hasPassword: !!password });
    console.log(`user with email : ${email} logging on... need to check if they have role set for this app :`, event);
    try {
      const ok = await login({ email, password });
      console.log('S48Login: Login result:', ok);
      if (ok) {
        console.log('S48Login: Login successful, redirecting...');
        // Prefer a returnUrl in the query if present; otherwise use successRedirect if provided.
        const returnUrl = router.query.returnUrl;
        if (!returnUrl && successRedirect) {
          router.replace(successRedirect);
        }
      } else {
        console.log('S48Login: Login failed - setting error message');
        setError("Email or password is incorrect.");
        setTimeout(() => emailRef.current?.focus?.(), 0);
      }
    } catch (err) {
      console.log('S48Login: Login exception:', err);
      setError("Email or password is incorrect.");
      setTimeout(() => emailRef.current?.focus?.(), 0);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box
      component="section"
      sx={{
        width: "100%",
        maxWidth: 480,
        mx: "auto",
        px: 3,
        py: 4,
        display: "flex",
        flexDirection: "column",
        gap: 2,
        ...(isDark
          ? {
              color: theme.palette.common.white,
              '& .MuiTypography-root': {
                color: theme.palette.common.white,
              },
              '& .MuiFormLabel-root': {
                color: 'rgba(255,255,255,0.8)',
              },
              '& .MuiInputLabel-root': {
                color: 'rgba(255,255,255,0.85) !important',
              },
              '& .MuiInputLabel-root.Mui-focused': {
                color: theme.palette.common.white + ' !important',
              },
              '& .MuiInputBase-input': {
                color: theme.palette.common.white,
              },
              '& .MuiSvgIcon-root': {
                color: theme.palette.common.white,
              },
              '& .MuiInputBase-root::before': {
                borderBottomColor: 'rgba(255,255,255,0.45)',
              },
              '& .MuiInputBase-root::after': {
                borderBottomColor: theme.palette.common.white,
              },
              '& .MuiInputBase-root:hover:not(.Mui-disabled)::before': {
                borderBottomColor: 'rgba(255,255,255,0.7)',
              },
              '& .MuiFormHelperText-root': {
                color: 'rgba(255,255,255,0.8)',
              },
              '& .MuiButton-text': {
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
        <Typography variant="h4" component="h1">
          {ui.title}
        </Typography>
      )}

      <Box component="form" onSubmit={onSubmit} noValidate>
        <Stack spacing={2}>
          {typeof renderFields === "function" ? (
            renderFields({
              email,
              setEmail,
              password,
              setPassword,
              submitting,
              emailRef,
              fieldVariant,
            })
          ) : (
            <>
              <TextField
               
                type="email"
                label={ui.emailLabel}
                fullWidth
                variant={fieldVariant}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                autoComplete="email"
                inputRef={emailRef}
                disabled={submitting}
              />
              <TextField
                
                type={showPassword ? "text" : "password"}
                label={ui.passwordLabel}
                fullWidth
                variant={fieldVariant}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                autoComplete="current-password"
                disabled={submitting}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        onClick={() => setShowPassword((v) => !v)}
                        onMouseDown={(e) => e.preventDefault()}
                        edge="end"
                        disabled={submitting}
                        sx={{ color: isDark ? theme.palette.common.white : 'inherit' }}
                      >
                        <Icon
                          icon={
                            showPassword ? passwordIconHide : passwordIconShow
                          }
                          width={20}
                          height={20}
                          color={
                            theme.palette.mode === "dark"
                              ? theme.palette.common.white
                              : undefined
                          }
                        />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </>
          )}

          <LoadingButton
            type="submit"
            variant="contained"
            loading={submitting}
            style={loginButtonStyle}
          >
            {ui.submitLabel}
          </LoadingButton>

          {error ? (
            <Typography color="error" variant="body2">
              {error}
            </Typography>
          ) : null}

          {actions ? <Box>{actions}</Box> : null}

          {forgotPath ? (
            <Button
              type="button"
              variant="text"
              onClick={() => {
                const returnUrl = router.query.returnUrl;
                const href =
                  returnUrl && !forgotPath.includes("returnUrl=")
                    ? `${forgotPath}${
                        forgotPath.includes("?") ? "&" : "?"
                      }returnUrl=${encodeURIComponent(returnUrl)}`
                    : forgotPath;
                router.push(href);
              }}
              disabled={submitting}
              sx={{ ...minorButtonStyle, alignSelf: "flex-start" }}
            >
              {forgotText || "Forgot your password?"}
            </Button>
          ) : null}

          {signupPath ? (
            <>
            <br></br>If you don't already have an account with AMODISC, please sign up here: 
            <Button
              type="button"
              variant="text"
              onClick={() => {
                const returnUrl = router.query.returnUrl;
                const href =
                  returnUrl && !signupPath.includes("returnUrl=")
                    ? `${signupPath}${
                        signupPath.includes("?") ? "&" : "?"
                      }returnUrl=${encodeURIComponent(returnUrl)}`
                    : signupPath;
                router.push(href);
              }}
              disabled={submitting}
              sx={{ ...loginButtonStyle, alignSelf: "flex-start" }}
            >
              
              {signupText || "Create an account"}
            </Button></>
          ) : null}
          {submitting ? <LinearProgress sx={{ mb: 1 }} /> : null}
        </Stack>
      </Box>
    </Box>
  );
}
