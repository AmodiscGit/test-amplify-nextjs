'use client';

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { useTheme } from "@mui/material/styles";

import LoadingButton from "@mui/lab/LoadingButton";
import {
  Box,
  Stack,
  TextField,
  Typography,
  LinearProgress,
  Button,
  IconButton,
  InputAdornment,
  useMediaQuery,
} from "@mui/material";
import { Icon } from "@iconify/react";

import { resetPassword, confirmResetPassword } from "aws-amplify/auth";
import { useAuth } from "src/s48/Hooks/useAuth";

// Combined request + confirm reset password flow in a single control
const DEFAULT_STRINGS = {
  requestTitle: "Forgot your password?",
  confirmTitle: "Enter the code to reset",
  emailLabel: "Email",
  codeLabel: "Verification Code",
  passwordLabel: "New password",
  confirmPasswordLabel: "Confirm new password",
  requestButton: "Send reset code",
  confirmButton: "Reset password",
  codeSent: "We’ve sent a code to your email — check your inbox or spam.",
  resendCode: "Resend code",
  resendCooldownLabel: (s) => `You can resend in ${s}s`,
  missingEmail: "Please enter your email to continue.",
  missingConfirmFields:
    "Please enter the 6-digit code and a new password (8+ characters).",
  passwordsDontMatch: "Passwords do not match.",
  successMessage: "Password has been reset. You can now sign in.",
  genericRequestError: "We couldn’t send a reset code. Please try again.",
  invalidCode: "Invalid or expired code.",
};

export default function S48ForgotPassword({
  sx,
  strings = {},
  header,
  logo,
  fieldVariant = "standard",
  // Optional icon overrides for password visibility
  passwordIconShow = "mdi:eye",
  passwordIconHide = "mdi:eye-off",
  // Optional navigation back to login
  loginPath = "/login",
  loginText = "Back to login",
  // Optional redirect + login control after success
  autoRedirectOnSuccess = false,
  autoLoginOnSuccess = true,
  successRedirect = "/app/home",
  // New: preferred path to navigate to after successful verification & auto-login
  verificationSuccessRedirectPath,
  // Customization hooks
  renderRequestFields,
  renderConfirmFields,
  renderFields, // back-compat single render prop for confirm step
  actions,
  loginButtonStyle,
  minorButtonStyle,
}) {
  // Back-compat for old props: title/submitLabel map to requestTitle/requestButton if provided
  const backCompat =
    strings?.title || strings?.submitLabel
      ? {
          requestTitle: strings.title,
          requestButton: strings.submitLabel,
        }
      : {};
  const ui = { ...DEFAULT_STRINGS, ...backCompat, ...strings };
  const theme = useTheme();
  const prefersDarkMode = useMediaQuery("(prefers-color-scheme: dark)");
  const isDark = theme.palette.mode === "dark" || prefersDarkMode;

  const router = useRouter();
  const auth = useAuth();

  const [step, setStep] = useState("REQUEST");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [requestingCode, setRequestingCode] = useState(false);
  const [pendingHref, setPendingHref] = useState(null);
  // After login, wait until AuthContext sets user, then navigate
  useEffect(() => {
    if (pendingHref && auth?.user) {
      if (typeof window !== "undefined") {
        window.location.assign(pendingHref);
      } else {
        router.replace(pendingHref);
      }
      setPendingHref(null);
    }
  }, [pendingHref, auth?.user, router]);

  const emailRef = useRef(null);
  const codeRef = useRef(null);
  const passwordRef = useRef(null);

  // Preload email from query if present
  useEffect(() => {
    const qemail = router.query?.email;
    if (typeof qemail === "string" && qemail) setEmail(qemail);
  }, [router.query?.email]);

  // Cooldown timer for resend
  useEffect(() => {
    if (!resendCooldown) return;
    const t = setInterval(() => {
      setResendCooldown((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  const isEmailValid = /.+@.+/.test(email);
  const isRequestValid = isEmailValid;
  const isConfirmValid =
    code.trim().length === 6 &&
    password.length >= 8 &&
    password === confirmPassword;

  const handleRequest = async (e) => {
    e?.preventDefault?.();
    if (!isRequestValid) {
      setError(ui.missingEmail);
      return;
    }
    // Switch immediately to confirm step
    setStep("CONFIRM");
    setError(null);
    setMessage(ui.codeSent);
    setRequestingCode(true);
    setTimeout(() => codeRef.current?.focus?.(), 0);
    setResendCooldown((s) => (s > 0 ? s : 30));
    try {
      const res = await resetPassword({ username: email });
      // If Amplify returns delivery details, show a more helpful message
      const dest = res?.nextStep?.codeDeliveryDetails?.destination;
      if (dest) setMessage(`${ui.codeSent} (${dest})`);
    } catch (err) {
      // keep UX generic to avoid enumeration
      if (err?.name === "LimitExceededException") {
        setError("Too many attempts. Please wait a minute and try again.");
      }
      if (process?.env?.NODE_ENV !== "production") {
        // Useful for local debugging without leaking to users
        // eslint-disable-next-line no-console
        console.warn("resetPassword request failed", err);
      }
    } finally {
      setRequestingCode(false);
    }
  };

  const handleConfirm = async (e) => {
    e?.preventDefault?.();
    if (password !== confirmPassword) {
      setError(ui.passwordsDontMatch);
      return;
    }
    if (!isConfirmValid) {
      setError(ui.missingConfirmFields);
      return;
    }
    setSubmitting(true);
    setError(null);
    setMessage(null);
    try {
      await confirmResetPassword({
        username: email,
        confirmationCode: code,
        newPassword: password,
      });
      // Attempt auto login
      if (autoLoginOnSuccess) {
        try {
          await auth.login({ email, password });
          const returnUrl = router.query?.returnUrl;
          const href =
            returnUrl ||
            verificationSuccessRedirectPath ||
            successRedirect ||
            "/";
          setPendingHref(href);
          return; // stop; navigation will occur once auth.user is populated
        } catch (e) {
          // if login fails, fall back to showing success message
        }
      }
      setMessage(ui.successMessage);
      if (autoRedirectOnSuccess) {
        const returnUrl = router.query?.returnUrl;
        const href =
          returnUrl ||
          verificationSuccessRedirectPath ||
          successRedirect ||
          "/";
        setTimeout(() => router.replace(href), 750);
      }
    } catch (err) {
      setMessage(null);
      setError(ui.invalidCode);
      setTimeout(() => codeRef.current?.focus?.(), 0);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!isEmailValid || submitting || requestingCode || resendCooldown > 0)
      return;
    try {
      const res = await resetPassword({ username: email });
      const dest = res?.nextStep?.codeDeliveryDetails?.destination;
      setMessage(dest ? `${ui.codeSent} (${dest})` : ui.codeSent);
      setResendCooldown(30);
    } catch (err) {
      // silent
      if (err?.name === "LimitExceededException") {
        setError("Too many attempts. Please wait a minute and try again.");
      }
      if (process?.env?.NODE_ENV !== "production") {
        // eslint-disable-next-line no-console
        console.warn("resetPassword resend failed", err);
      }
    }
  };

  const onSubmit = step === "REQUEST" ? handleRequest : handleConfirm;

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
        ...(isDark
          ? {
              color: theme.palette.common.white,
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
          {step === "REQUEST" ? ui.requestTitle : ui.confirmTitle}
        </Typography>
      )}

      {message ? (
        <Typography variant="body2" color="success.main">
          {message}
        </Typography>
      ) : null}
      {error ? (
        <Typography variant="body2" color="error">
          {error}
        </Typography>
      ) : null}

      <Box component="form" onSubmit={onSubmit} noValidate>
        <Stack spacing={2}>
          {step === "REQUEST" ? (
            typeof renderRequestFields === "function" ? (
              renderRequestFields({
                email,
                setEmail,
                submitting,
                emailRef,
                fieldVariant,
              })
            ) : (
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
            )
          ) : typeof renderConfirmFields === "function" ? (
            renderConfirmFields({
              email,
              code,
              setCode,
              password,
              setPassword,
              confirmPassword,
              setConfirmPassword,
              submitting,
              codeRef,
              fieldVariant,
            })
          ) : typeof renderFields === "function" ? (
            renderFields({
              email,
              setEmail,
              code,
              setCode,
              password,
              setPassword,
              confirmPassword,
              setConfirmPassword,
              submitting,
              fieldVariant,
            })
          ) : (
            <>
              <TextField
                fullWidth
                label={ui.emailLabel}
                variant={fieldVariant}
                type="email"
                value={email}
                disabled
              />
              <TextField
                fullWidth
                label={ui.codeLabel}
                value={code}
                variant={fieldVariant}
                type="tel"
                inputMode="numeric"
                inputProps={{ maxLength: 6, pattern: "[0-9]*" }}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Enter 6-digit code"
                required
                disabled={submitting}
                inputRef={codeRef}
              />
              <TextField
                fullWidth
                type={showPassword ? "text" : "password"}
                label={ui.passwordLabel}
                variant={fieldVariant}
                value={password}
                autoComplete="new-password"
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                inputRef={passwordRef}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        edge="end"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setShowPassword((s) => !s)}
                        sx={{ color: isDark ? theme.palette.common.white : 'inherit' }}
                      >
                        <Icon
                          icon={
                            showPassword ? passwordIconHide : passwordIconShow
                          }
                          width={20}
                          height={20}
                        />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
               {password.length >= 8 ? null : ( 
                <Typography variant="body2" color="error">
                  Password not valid (min 8 characters)
                </Typography>
              )}
              <TextField
                fullWidth
                type={showPassword ? "text" : "password"}
                label={ui.confirmPasswordLabel}
                variant={fieldVariant}
                value={confirmPassword}
                autoComplete="new-password"
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={submitting}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        edge="end"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setShowPassword((s) => !s)}
                        sx={{ color: isDark ? theme.palette.common.white : 'inherit' }}
                      >
                        <Icon
                          icon={
                            showPassword ? passwordIconHide : passwordIconShow
                          }
                          width={20}
                          height={20}
                        />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              {confirmPassword === password ? null : (
                <Typography variant="body2" color="error">
                  Passwords do not match
                </Typography>
              )}
              <Button
                type="button"
                variant="text"
                onClick={handleResend}
                disabled={
                  !isEmailValid ||
                  submitting ||
                  requestingCode ||
                  resendCooldown > 0
                }
                sx={{ alignSelf: "flex-start" }}
              >
                {resendCooldown > 0
                  ? typeof ui.resendCooldownLabel === "function"
                    ? ui.resendCooldownLabel(resendCooldown)
                    : ui.resendCooldownLabel || ui.resendCode
                  : ui.resendCode}
              </Button>
            </>
          )}

          <LoadingButton
            type="submit"
            variant="contained"
            loading={submitting}
            style={loginButtonStyle}
            disabled={
              submitting ||
              (step === "REQUEST" ? !isRequestValid : !isConfirmValid)
            }
          >
            {step === "REQUEST" ? ui.requestButton : ui.confirmButton}
          </LoadingButton>

          {actions ? <Box>{actions}</Box> : null}

          {loginPath ? (
            <Button
              type="button"
              variant="text"
              onClick={() => {
                const returnUrl = router.query?.returnUrl;
                const href =
                  returnUrl && !loginPath.includes("returnUrl=")
                    ? `${loginPath}${
                        loginPath.includes("?") ? "&" : "?"
                      }returnUrl=${encodeURIComponent(returnUrl)}`
                    : loginPath;
                router.push(href);
              }}
              disabled={submitting}
              sx={{ ...minorButtonStyle, alignSelf: "flex-start" }}
            >
              {loginText}
            </Button>
          ) : null}

          {submitting ? <LinearProgress sx={{ mb: 1 }} /> : null}
        </Stack>
      </Box>
    </Box>
  );
}
