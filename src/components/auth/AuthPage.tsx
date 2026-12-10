import React, { useEffect, useRef, useState } from 'react';
import {
  ConfirmationResult,
  RecaptchaVerifier,
  createUserWithEmailAndPassword,
  isSignInWithEmailLink,
  sendEmailVerification,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPhoneNumber,
  signInWithPopup,
} from 'firebase/auth';
import { ArrowLeft, CheckCircle2, Mail, Phone, RefreshCw, ShieldCheck } from 'lucide-react';
import { auth, googleProvider } from '../../firebase';
import { useBrainlyst } from '../../context/BrainlystContext';
import { BrandLogo } from '../ui/BrandLogo';

interface AuthPageProps {
  initialMode: 'login' | 'signup';
  onBackToLanding: () => void;
}

const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)' },
  { code: '+1', label: 'US / Canada (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+65', label: 'Singapore (+65)' },
  { code: '+61', label: 'Australia (+61)' },
];

const EMAIL_STORAGE_KEY = 'brainlyst_pending_email_link';

function formatFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  const message = err instanceof Error ? err.message : String(err);

  if (code === 'auth/popup-closed-by-user') return 'Google sign-in popup was closed before finishing.';
  if (code === 'auth/popup-blocked') return 'Popup was blocked by your browser. Please allow popups and retry.';
  if (code === 'auth/operation-not-allowed') {
    return 'This sign-in provider is not enabled yet in Firebase Console. Use Google Sign-In or enable Email/Phone auth in Firebase Console → Authentication → Sign-in method.';
  }
  if (code === 'auth/billing-not-enabled') {
    return 'Firebase Phone SMS requires billing enabled in Firebase Console. Use Google Sign-In or Email authentication instead.';
  }
  if (code === 'auth/invalid-email') return 'Please enter a valid email address.';
  if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
    return 'Incorrect email or password. Please check your credentials or reset your password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account already exists with this email. Please switch to Login.';
  }
  if (code === 'auth/weak-password') {
    return 'Password should be at least 6 characters long.';
  }
  if (code === 'auth/invalid-verification-code') {
    return 'Invalid OTP code. Please check the SMS code and try again.';
  }
  if (code === 'auth/code-expired') {
    return 'This OTP code has expired. Please request a new code.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a moment before trying again.';
  }
  return message;
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode, onBackToLanding }) => {
  const { showToast, needsEmailVerification, firebaseUser, refreshAuthUser, logout } = useBrainlyst();
  const [mode, setMode] = useState<'login' | 'signup' | 'recovery'>(initialMode);
  const [method, setMethod] = useState<'google' | 'email' | 'phone'>('google');

  // Email states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailOtpMode, setEmailOtpMode] = useState<'link' | 'password'>('link');
  const [emailLinkSent, setEmailLinkSent] = useState(false);

  // Phone OTP states
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // Complete Email Sign-In Link if redirected back from email
  useEffect(() => {
    if (typeof window !== 'undefined' && isSignInWithEmailLink(auth, window.location.href)) {
      const savedEmail = window.localStorage.getItem(EMAIL_STORAGE_KEY) || '';
      if (savedEmail) {
        setSubmitting(true);
        signInWithEmailLink(auth, savedEmail, window.location.href)
          .then(() => {
            window.localStorage.removeItem(EMAIL_STORAGE_KEY);
            window.history.replaceState({}, '', window.location.pathname);
            showToast('success', 'Signed in via verified email link.');
          })
          .catch((err) => {
            setErrorMsg(formatFirebaseAuthError(err));
          })
          .finally(() => setSubmitting(false));
      } else {
        setMethod('email');
        setInfoMsg('Enter your email address below to complete your email verification sign-in.');
      }
    }
  }, [showToast]);

  // Cooldown timer for resend
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleGoogleAuth = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('success', 'Welcome to Brainlyst.');
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'recovery') {
        await sendPasswordResetEmail(auth, cleanEmail);
        setInfoMsg('Password reset link sent to your email address.');
        return;
      }

      if (emailOtpMode === 'link') {
        if (isSignInWithEmailLink(auth, window.location.href)) {
          await signInWithEmailLink(auth, cleanEmail, window.location.href);
          window.localStorage.removeItem(EMAIL_STORAGE_KEY);
          window.history.replaceState({}, '', window.location.pathname);
          showToast('success', 'Email verified and signed in.');
          return;
        }
        await sendSignInLinkToEmail(auth, cleanEmail, {
          url: window.location.origin,
          handleCodeInApp: true,
        });
        window.localStorage.setItem(EMAIL_STORAGE_KEY, cleanEmail);
        setEmailLinkSent(true);
        setCooldown(60);
        setInfoMsg(`Verification sign-in link sent to ${cleanEmail}. Check your inbox and open the link on this device.`);
      } else {
        if (password.length < 6) {
          setErrorMsg('Password must be at least 6 characters.');
          return;
        }
        if (mode === 'signup') {
          const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
          await sendEmailVerification(cred.user);
          showToast('info', 'Account created. Please verify your email address to continue.');
        } else {
          await signInWithEmailAndPassword(auth, cleanEmail, password);
        }
      }
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const digits = phoneDigits.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      setErrorMsg('Please enter a valid phone number (7–15 digits).');
      return;
    }
    const fullPhone = `${countryCode}${digits}`;

    setSubmitting(true);
    try {
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(auth, 'brainlyst-recaptcha-container', {
          size: 'invisible',
        });
      }
      const result = await signInWithPhoneNumber(auth, fullPhone, recaptchaRef.current);
      setConfirmationResult(result);
      setCooldown(60);
      setInfoMsg(`OTP sent to ${fullPhone}.`);
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
      if (recaptchaRef.current) {
        recaptchaRef.current.clear();
        recaptchaRef.current = null;
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult) return;
    setErrorMsg('');

    const code = otpCode.trim();
    if (!/^\d{6}$/.test(code)) {
      setErrorMsg('Please enter the 6-digit OTP code.');
      return;
    }

    setSubmitting(true);
    try {
      await confirmationResult.confirm(code);
      showToast('success', 'Phone number verified.');
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!firebaseUser) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      await sendEmailVerification(firebaseUser);
      setCooldown(60);
      setInfoMsg('Verification email re-sent. Please check your inbox.');
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Email verification holding gate for Email+Password signups
  if (needsEmailVerification && firebaseUser) {
    return (
      <div className="min-h-screen bg-[#0B0B10] text-[#F4F4F5] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#111119] border border-[#292936] rounded-xl p-6 sm:p-8 space-y-5">
          <BrandLogo size="md" />
          <div className="w-11 h-11 rounded-lg bg-[#A78BFA]/15 border border-[#A78BFA]/30 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-[#A78BFA]" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold">Verify your email</h1>
            <p className="text-sm text-[#92929F]">
              We sent a verification link to <span className="text-[#F4F4F5] font-medium">{firebaseUser.email}</span>. Click the link in your inbox before continuing to onboarding.
            </p>
          </div>
          {errorMsg && (
            <div className="p-3 rounded-lg bg-[#F87171]/10 border border-[#F87171]/30 text-xs text-[#F87171]">
              {errorMsg}
            </div>
          )}
          {infoMsg && (
            <div className="p-3 rounded-lg bg-[#34D399]/10 border border-[#34D399]/30 text-xs text-[#34D399]">
              {infoMsg}
            </div>
          )}
          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={refreshAuthUser}
              className="w-full py-2.5 px-4 rounded-lg bg-[#A78BFA] text-[#0B0B10] font-semibold text-sm hover:bg-[#9575f8] transition-colors inline-flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              I have verified my email
            </button>
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={cooldown > 0 || submitting}
              className="w-full py-2.5 px-4 rounded-lg border border-[#292936] text-sm font-medium text-[#F4F4F5] hover:bg-[#181823] transition-colors disabled:opacity-50"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend verification email'}
            </button>
            <button
              type="button"
              onClick={logout}
              className="w-full py-2 text-xs text-[#92929F] hover:text-[#F4F4F5]"
            >
              Use a different account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B10] text-[#F4F4F5] flex flex-col justify-center p-4 sm:p-6">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 text-sm text-[#92929F] hover:text-[#F4F4F5] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to home
          </button>
          <BrandLogo size="sm" />
        </div>

        <div className="bg-[#111119] border border-[#292936] rounded-xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#F4F4F5]">
              {mode === 'login'
                ? 'Welcome back'
                : mode === 'signup'
                  ? 'Create your Brainlyst account'
                  : 'Recover your account'}
            </h1>
            <p className="text-sm text-[#92929F] mt-1">
              {mode === 'login'
                ? 'Sign in to access your NEET UG preparation workspace.'
                : mode === 'signup'
                  ? 'Organise your syllabus, mock tests, and daily study plan.'
                  : 'Enter your email address to receive a password reset link.'}
            </p>
          </div>

          {mode !== 'recovery' && (
            <>
              {/* Google OAuth */}
              <button
                type="button"
                onClick={handleGoogleAuth}
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#F4F4F5] text-[#0B0B10] font-semibold text-sm hover:bg-white transition-colors flex items-center justify-center gap-2.5 disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                Continue with Google
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[#292936]" />
                <span className="shrink mx-3 text-xs text-[#92929F]">or continue with</span>
                <div className="flex-grow border-t border-[#292936]" />
              </div>

              {/* Method switcher */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#181823] border border-[#292936]">
                <button
                  type="button"
                  onClick={() => { setMethod('email'); setErrorMsg(''); setInfoMsg(''); }}
                  className={`py-2 px-3 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                    method === 'email' || method === 'google'
                      ? 'bg-[#20202B] text-[#F4F4F5]'
                      : 'text-[#92929F] hover:text-[#F4F4F5]'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  Email
                </button>
                <button
                  type="button"
                  onClick={() => { setMethod('phone'); setErrorMsg(''); setInfoMsg(''); }}
                  className={`py-2 px-3 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                    method === 'phone'
                      ? 'bg-[#20202B] text-[#F4F4F5]'
                      : 'text-[#92929F] hover:text-[#F4F4F5]'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" />
                  Phone + OTP
                </button>
              </div>
            </>
          )}

          {errorMsg && (
            <div className="p-3 rounded-lg bg-[#F87171]/10 border border-[#F87171]/30 text-xs text-[#F87171] leading-relaxed">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-lg bg-[#34D399]/10 border border-[#34D399]/30 text-xs text-[#34D399] leading-relaxed flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* Email / Recovery Form */}
          {(method !== 'phone' || mode === 'recovery') && (
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              {mode !== 'recovery' && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#92929F]">Verification method</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => { setEmailOtpMode('link'); setEmailLinkSent(false); setErrorMsg(''); }}
                      className={`px-2 py-1 rounded ${
                        emailOtpMode === 'link' ? 'bg-[#A78BFA]/20 text-[#A78BFA]' : 'text-[#92929F]'
                      }`}
                    >
                      Email Link OTP
                    </button>
                    <button
                      type="button"
                      onClick={() => { setEmailOtpMode('password'); setEmailLinkSent(false); setErrorMsg(''); }}
                      className={`px-2 py-1 rounded ${
                        emailOtpMode === 'password' ? 'bg-[#A78BFA]/20 text-[#A78BFA]' : 'text-[#92929F]'
                      }`}
                    >
                      Password
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[#92929F] mb-1.5">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] placeholder-[#92929F]/60 focus:outline-none focus:border-[#A78BFA]"
                />
              </div>

              {mode !== 'recovery' && emailOtpMode === 'password' && (
                <div>
                  <label htmlFor="auth-password" className="block text-xs font-medium text-[#92929F] mb-1.5">
                    Password
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] placeholder-[#92929F]/60 focus:outline-none focus:border-[#A78BFA]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || (emailLinkSent && cooldown > 0)}
                className="w-full py-2.5 px-4 rounded-lg bg-[#A78BFA] text-[#0B0B10] font-semibold text-sm hover:bg-[#9575f8] transition-colors disabled:opacity-50"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'recovery'
                    ? 'Send reset link'
                    : emailOtpMode === 'link'
                      ? emailLinkSent
                        ? cooldown > 0
                          ? `Resend link in ${cooldown}s`
                          : 'Resend verification link'
                        : 'Send verification link'
                      : mode === 'login'
                        ? 'Login with Email'
                        : 'Sign Up with Email'}
              </button>
            </form>
          )}

          {/* Phone + OTP Form */}
          {method === 'phone' && mode !== 'recovery' && (
            <div className="space-y-4">
              {!confirmationResult ? (
                <form onSubmit={handleSendPhoneOtp} className="space-y-4">
                  <div>
                    <label htmlFor="auth-phone" className="block text-xs font-medium text-[#92929F] mb-1.5">
                      Phone number
                    </label>
                    <div className="flex gap-2">
                      <select
                        aria-label="Country code"
                        value={countryCode}
                        onChange={(e) => setCountryCode(e.target.value)}
                        className="px-2.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code}
                          </option>
                        ))}
                      </select>
                      <input
                        id="auth-phone"
                        type="tel"
                        required
                        value={phoneDigits}
                        onChange={(e) => setPhoneDigits(e.target.value)}
                        placeholder="9876543210"
                        className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] placeholder-[#92929F]/60 focus:outline-none focus:border-[#A78BFA]"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#A78BFA] text-[#0B0B10] font-semibold text-sm hover:bg-[#9575f8] transition-colors disabled:opacity-50"
                  >
                    {submitting ? 'Sending OTP...' : 'Send OTP'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyPhoneOtp} className="space-y-4">
                  <div>
                    <label htmlFor="auth-otp" className="block text-xs font-medium text-[#92929F] mb-1.5">
                      Enter 6-digit OTP
                    </label>
                    <input
                      id="auth-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num tracking-widest text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#A78BFA] text-[#0B0B10] font-semibold text-sm hover:bg-[#9575f8] transition-colors disabled:opacity-50"
                  >
                    {submitting ? 'Verifying...' : 'Verify OTP'}
                  </button>
                  <div className="flex items-center justify-between text-xs text-[#92929F]">
                    <button
                      type="button"
                      onClick={() => { setConfirmationResult(null); setOtpCode(''); }}
                      className="hover:text-[#F4F4F5]"
                    >
                      Change phone number
                    </button>
                    <button
                      type="button"
                      disabled={cooldown > 0 || submitting}
                      onClick={(e) => handleSendPhoneOtp(e as unknown as React.FormEvent)}
                      className="hover:text-[#A78BFA] disabled:opacity-50"
                    >
                      {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                    </button>
                  </div>
                </form>
              )}
              <div id="brainlyst-recaptcha-container" />
            </div>
          )}

          {/* Footer links */}
          <div className="pt-2 border-t border-[#292936] flex flex-wrap items-center justify-between gap-2 text-xs text-[#92929F]">
            {mode === 'login' ? (
              <>
                <button
                  type="button"
                  onClick={() => { setMode('signup'); setErrorMsg(''); setInfoMsg(''); }}
                  className="hover:text-[#A78BFA] transition-colors"
                >
                  New to Brainlyst? <span className="text-[#F4F4F5] font-medium">Sign Up</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('recovery'); setErrorMsg(''); setInfoMsg(''); }}
                  className="hover:text-[#F4F4F5] transition-colors"
                >
                  Forgot password?
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => { setMode('login'); setErrorMsg(''); setInfoMsg(''); }}
                className="hover:text-[#A78BFA] transition-colors"
              >
                Already have an account? <span className="text-[#F4F4F5] font-medium">Login</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
