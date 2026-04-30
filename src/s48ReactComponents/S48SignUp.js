'use client';

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import event from 'events';
import { useTheme } from "@mui/material/styles";

import LoadingButton from "@mui/lab/LoadingButton";
import {
  Box,
  Stack,
  TextField,
  Typography,
  LinearProgress,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  InputAdornment,
  useMediaQuery,
} from "@mui/material";

import { Icon } from "@iconify/react";
import useSecurity from "src/s48/Hooks/useSecurity";
import { useAuth } from "src/s48/Hooks/useAuth";
import { gqlAPIGetAbilities } from "src/s48/Core/s48GQL/gqlAPI";
import PrivacyPolicyModal from "src/s48ReactComponents/PrivacyPolicyModal";
import S48TermsAndConditionsModal from "src/s48ReactComponents/S48TermsAndConditionsModal";

// Clean, minimal sign up + email verification component using Amplify v6
// Props:
// - sx, strings, header, logo, fieldVariant
// - successRedirect: path to redirect on success
// - loginPath/loginText: link to go to login
// - renderRegisterFields / renderVerifyFields: optional render props to customize fields

const DEFAULT_STRINGS = {
  registerTitle: "Register for an account",
  verifyTitle: "Verify your email",
  emailLabel: "Email",
  passwordLabel: "Password",
  fullNameLabel: "Full Name",
  codeLabel: "Verification Code",
  signUpButton: "Sign up",
  confirmButton: "Confirm Email",
  alreadyHaveAccount: "Already have an account?",
  alreadyVerified: "Already verified?",
  verificationHelp:
    "We’ve sent a code to your email — check your inbox or spam folder.",
  privacyPrefix: "I agree to",
  privacyLinkText: "privacy policy & terms",
  contentPolicyLinkText: "content policy & terms",
  resendCode: "Resend verification code",
  resendCooldownLabel: (s) => `You can resend in ${s}s`,
  determiningAccessLabel: "Checking your access...",
  missingRegisterFields: "Please enter your email and a password to continue.",
  accountCreated:
    "Account created. We sent a verification code to your email. Enter it below.",
  duplicateAccount: (email) => `Your Amodisc account with email ${email} already exists. Please try SIGN IN, FORGOT YOUR PASSWORD,  or use a different email to register.`,
  genericSignupError: "Unable to create account. Please try again.",
  missingVerifyFields: "Please enter your full name and the 6-digit code.",
  invalidCode: "Invalid or expired code.",
  emailVerified: "Email verified. Signing you in...",
  enterPasswordToSignIn:
    "Email verified. Please enter your password to sign in.",
  incorrectPassword: "Password is incorrect. Please try again.",
};

export default function S48SignUp({
  sx,
  strings = {},
  header,
  logo,
  fieldVariant = "standard",
  successRedirect = "/app/home",
  loginPath = "/login",
  loginText = "Sign in",
  forgotPath,
  forgotText = "Forgot your password?",
  renderRegisterFields,
  renderVerifyFields,
  loginButtonStyle,
  minorButtonStyle,
  // Optional icon overrides for password visibility
  passwordIconShow = "mdi:eye",
  passwordIconHide = "mdi:eye-off",
}) {
  const ui = { ...DEFAULT_STRINGS, ...strings };
  const theme = useTheme();
  const prefersDarkMode = useMediaQuery("(prefers-color-scheme: dark)");
  const isDark = theme.palette.mode === "dark" || prefersDarkMode;
  const router = useRouter();
  const { signUp, confirmSignUp, resendSignUpCode, completeRegistration } =
    useSecurity();
  const { login } = useAuth();

  const [step, setStep] = useState("REGISTER");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [verified, setVerified] = useState(false);
  const [needsPassword, setNeedsPassword] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [contentPolicyAccepted, setContentPolicyAccepted] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showConPolicyModal, setShowConPolicyModal] = useState(false);

  const emailRef = useRef(null);
  const codeRef = useRef(null);
  const passwordRef = useRef(null);

  // Handle cooldown timer for resend
  useEffect(() => {
    if (!resendCooldown) return;
    const t = setInterval(() => {
      setResendCooldown((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  const isEmailValid = /.+@.+/.test(email);
  const isRegisterValid = isEmailValid && password.length >= 8 && termsAccepted && contentPolicyAccepted;
  const isVerifyValid =
    fullName.trim().length > 1 &&
    (!verified ? code.trim().length === 6 : password.length >= 8);

  const handleRegister = async (e) => {
    e?.preventDefault?.();
    if (!isRegisterValid) {
      setError(ui.missingRegisterFields);
      return;
    }
    setSubmitting(true);
    setError(null);
    setMessage(null);
    try {
      await signUp({ username: email, password, attributes: { email } });
      setStep("VERIFY");
      setMessage(ui.accountCreated);
      setTimeout(() => codeRef.current?.focus?.(), 0);
    } catch (err) {
      const name = err?.name || err?.code || "";
      const message = err?.message || "";
      console.log('Sign up error details:', { 
        name, 
        code: err?.code, 
        message,
        fullError: err,
        keys: Object.keys(err || {})
      });
      if (name.includes("UsernameExists") || name.includes("UserExists") || name === "UsernameExistsException" || message.includes("already exists")) {
        setError(ui.duplicateAccount(email));
        
      } else {
        setError(ui.genericSignupError);
      }
      setTimeout(() => emailRef.current?.focus?.(), 0);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async (e) => {
    e?.preventDefault?.();
    if (!isVerifyValid) {
      setError(ui.missingVerifyFields);
      return;
    }
    setSubmitting(true);
    setError(null);
    setMessage(null);
    try {
      // 1) Confirm email if not already verified
      if (!verified) {
        await confirmSignUp({ username: email, code });
        setVerified(true);
      }

      // 2) If we don't have a password, ask the user to enter it
      if (password.length < 8) {
        setNeedsPassword(true);
        setMessage(ui.enterPasswordToSignIn);
        setTimeout(() => passwordRef.current?.focus?.(), 0);
        return; // Stop here; user will submit again with password
      }

      // 3) Sign the user in
      setMessage(ui.emailVerified);
      let loggedIn = false;
      try {
        await login({ email, password });
        loggedIn = true;
      } catch (err) {
        // If login fails, prompt for password again
        setNeedsPassword(true);
        setMessage(null);
        setError(ui.incorrectPassword);
        setTimeout(() => passwordRef.current?.focus?.(), 0);
        return;
      }

      // 4) After login, complete registration (best-effort)
      if (loggedIn) {
        try {
          await completeRegistration({ fullName });
        } catch (e){
console.log("S48SignUp: Error completing registration:", e.message);
         }
        // Regardless of completeRegistration outcome, refresh abilities with resetCache
        try {
          console.log("S48SignUp: Attempting to fetch abilities after signup...");
          const rules = await gqlAPIGetAbilities({ resetCache: true });
          console.log("S48SignUp: Fetched abilities after sign-up:", rules);
          if (
            typeof window !== "undefined" &&
            typeof window.dispatchEvent === "function"
          ) {
            console.log("S48SignUp: Dispatching abilitiesUpdated event with rules:", rules);
            window.dispatchEvent(
              new CustomEvent("s48:abilitiesUpdated", { detail: { rules } })
            );
          }
        } catch (e) { 
          console.error("S48SignUp: Error fetching abilities after signup:", e);
        }
      }

      // 5) Redirect
      const returnUrl = router.query?.returnUrl;
      await router.replace(returnUrl || successRedirect || "/");
    } catch (err) {
      setMessage(null);
      setError(ui.invalidCode);
      setTimeout(() => codeRef.current?.focus?.(), 0);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!isEmailValid || resendCooldown > 0) return;
    try {
      await resendSignUpCode(email);
      setResendCooldown(30);
    } catch (err) {
      // Silent — don't leak account existence
    }
  };

  const onSubmit = step === "REGISTER" ? handleRegister : handleConfirm;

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
          {step === "REGISTER" ? ui.registerTitle : ui.verifyTitle}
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

      <Box component="form" noValidate autoComplete="off" onSubmit={onSubmit}>
        <Stack spacing={2}>
          {step === "REGISTER" ? (
            typeof renderRegisterFields === "function" ? (
              renderRegisterFields({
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
                  fullWidth
                  type="email"
                  label={ui.emailLabel}
                  variant={fieldVariant}
                  value={email}
                  autoComplete="email"
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  inputRef={emailRef}
                  disabled={submitting}
                />
                <TextField
                  fullWidth
                  type={showPassword ? "text" : "password"}
                  label={ui.passwordLabel}
                  variant={fieldVariant}
                  value={password}
                  autoComplete="new-password"
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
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
                {password.length >= 8 ? null : (
                  <Typography variant="body2" color="error">
                    Password not valid (min 8 characters)
                  </Typography>
                )}
                <FormControlLabel
                  control={
                    <Checkbox 
                      checked={termsAccepted}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setShowTermsModal(true);
                        } else {
                          setTermsAccepted(false);
                        }
                      }}
                      required 
                      disabled={submitting} 
                    />
                  }
                  label={
                    <Typography variant="body2" component="span">
                      {ui.privacyPrefix}{" "}
                      <Typography 
                        variant="body2" 
                        component="span" 
                        sx={{ 
                          color: 'primary.main', 
                          cursor: 'pointer', 
                          textDecoration: 'underline',
                          '&:hover': {
                            color: 'primary.dark'
                          }
                        }}
                        onClick={() => setShowTermsModal(true)}
                      >
                        {ui.privacyLinkText}
                      </Typography>
                    </Typography>
                  }
                />
              
               <FormControlLabel
                  control={
                    <Checkbox 
                      checked={contentPolicyAccepted}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setShowConPolicyModal(true);
                        } else {
                          setContentPolicyAccepted(false);
                        }
                      }}
                      required 
                      disabled={submitting} 
                    />
                  }
                  label={
                    <Typography variant="body2" component="span">
                      {ui.contentPolicyPrefix}{" "}
                      <Typography 
                        variant="body2" 
                        component="span" 
                        sx={{ 
                          color: 'primary.main', 
                          cursor: 'pointer', 
                          textDecoration: 'underline',
                          '&:hover': {
                            color: 'primary.dark'
                          }
                        }}
                        onClick={() => setShowConPolicyModal(true)}
                      >
                        {ui.contentPolicyLinkText}
                      </Typography>
                    </Typography>
                  }
                />
              </>
            )
          ) : typeof renderVerifyFields === "function" ? (
            renderVerifyFields({
              email,
              fullName,
              setFullName,
              code,
              setCode,
              submitting,
              codeRef,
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
                label={ui.fullNameLabel}
                variant={fieldVariant}
                value={fullName}
                autoComplete="name"
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                required
                disabled={submitting}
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
                required={!verified}
                disabled={submitting || verified}
                inputRef={codeRef}
              />
              {!verified ? (
                <Typography
                  variant="caption"
                  sx={{ color: isDark ? 'rgba(255,255,255,0.82)' : 'text.secondary' }}
                >
                  {ui.verificationHelp}
                </Typography>
              ) : null}

              {needsPassword ? (
                <TextField
                  fullWidth
                  type={showPassword ? "text" : "password"}
                  label={ui.passwordLabel}
                  variant={fieldVariant}
                  value={password}
                  autoComplete="current-password"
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
              ) : null}

              <Button
                type="button"
                variant="text"
                onClick={handleResend}
                disabled={!isEmailValid || submitting || resendCooldown > 0}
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
            // style={loginButtonStyle}
            variant="contained"
            loading={submitting}
            style={loginButtonStyle}
            disabled={
              submitting ||
              (step === "REGISTER" ? !isRegisterValid : !isVerifyValid)
            }
          >
            {step === "REGISTER"
              ? ui.signUpButton
              : verified || needsPassword
                ? "Sign in"
                : ui.confirmButton}
          </LoadingButton>

          <Stack spacing={0.5} alignItems="flex-start">
            <Typography
              variant="body2"
              sx={{ color: isDark ? 'rgba(255,255,255,0.82)' : 'text.secondary' }}
            >
              {step === "REGISTER" ? ui.alreadyHaveAccount : ui.alreadyVerified}
            </Typography>
            <Button
              type="button"
              variant="text"
              onClick={() => {
                const returnUrl = router.query?.returnUrl;
                const href =
                  returnUrl && !loginPath.includes("returnUrl=")
                    ? `${loginPath}${loginPath.includes("?") ? "&" : "?"
                    }returnUrl=${encodeURIComponent(returnUrl)}`
                    : loginPath;
                router.push(href);
              }}
              disabled={submitting}
              sx={{ ...minorButtonStyle, alignSelf: "flex-start" }}
            >
              {loginText}
            </Button>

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
            
          </Stack>

          {submitting ? <LinearProgress /> : null}
        </Stack>
      </Box>

      <PrivacyPolicyModal
        open={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
      />

      <S48TermsAndConditionsModal
        open={showTermsModal}
        onConfirm={() => {
          setTermsAccepted(true);
          setShowTermsModal(false);
        }}
        onCancel={() => {
          setTermsAccepted(false);
          setShowTermsModal(false);
        }}
        htmlFilePath="/tandcs.html"
      />

      <PrivacyPolicyModal
        open={showPrivacyModal}
        onClose={() => setShowConPolicyModal(false)}
      />

      <S48TermsAndConditionsModal
        open={showConPolicyModal}
        onConfirm={() => {
          setContentPolicyAccepted(true);
          setShowConPolicyModal(false);
        }}
        onCancel={() => {
          setContentPolicyAccepted(false);
          setShowConPolicyModal(false);
        }}
        htmlFilePath="/AmodiscContentPolicy.html"
      />
    </Box>
  );
}
