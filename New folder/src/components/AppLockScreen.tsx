import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Globe, KeyRound, Lock, Phone, User, X } from 'lucide-react';
import { AppLanguage, AppLockConfig, LanguageOption } from '../types/ledger';
import { verifyAppLockCredentials } from '../utils/appLock';
import { DEFAULT_LANGUAGE_OPTIONS } from '../utils/countries';
import { getDisplayBusinessName, getT } from '../utils/i18n';

interface AppLockScreenProps {
  businessName: string;
  lang: AppLanguage;
  languageOptions?: LanguageOption[];
  lockConfig: AppLockConfig;
  onChangeLanguage: (lang: AppLanguage) => void;
  onClearRememberedUsername: () => void;
  onResetPasswordWithPhone: (phone: string, newPassword: string) => Promise<boolean>;
  onUnlockSuccess: () => void;
}

export function AppLockScreen({
  businessName,
  lang,
  languageOptions = DEFAULT_LANGUAGE_OPTIONS,
  lockConfig,
  onChangeLanguage,
  onClearRememberedUsername,
  onResetPasswordWithPhone,
  onUnlockSuccess,
}: AppLockScreenProps) {
  const t = getT(lang).appLock;
  const displayBiz = getDisplayBusinessName(businessName, lang);

  const isRemembered = Boolean(
    lockConfig.enabled && lockConfig.remembered && lockConfig.username.trim()
  );
  const hasRecoveryPhone = Boolean(
    lockConfig.recoveryPhoneHash && lockConfig.recoveryPhoneSalt
  );

  const [mode, setMode] = useState<'login' | 'forgot'>('login');

  // Login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  // Forgot password state
  const [recoveryPhone, setRecoveryPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const usernameInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const recoveryPhoneInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (mode === 'forgot') {
      recoveryPhoneInputRef.current?.focus();
      return;
    }
    if (isRemembered) {
      passwordInputRef.current?.focus();
    } else {
      usernameInputRef.current?.focus();
    }
  }, [isRemembered, mode]);

  const handleClearRemembered = () => {
    setUsername('');
    setPassword('');
    setError('');
    onClearRememberedUsername();
  };

  const handleOpenForgot = () => {
    setError('');
    setForgotError('');
    setRecoveryPhone('');
    setNewPassword('');
    setConfirmPassword('');
    setShowNewPassword(false);
    setMode('forgot');
  };

  const handleBackToLogin = () => {
    setForgotError('');
    setRecoveryPhone('');
    setNewPassword('');
    setConfirmPassword('');
    setPassword('');
    setMode('login');
  };

  const handleSubmitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveUsername = isRemembered ? lockConfig.username : username;

    if (!effectiveUsername.trim() || !password) {
      setError(isRemembered ? t.wrongPasswordOnly : t.wrongCredentials);
      return;
    }

    setError('');
    setIsVerifying(true);
    try {
      const ok = await verifyAppLockCredentials(lockConfig, effectiveUsername, password);
      if (!ok) {
        setError(isRemembered ? t.wrongPasswordOnly : t.wrongCredentials);
        return;
      }
      onUnlockSuccess();
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSubmitForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryPhone.trim() || !newPassword || !confirmPassword) {
      setForgotError(t.forgotFieldsRequired);
      return;
    }
    if (newPassword !== confirmPassword) {
      setForgotError(t.forgotPasswordMismatch);
      return;
    }

    setForgotError('');
    setIsResetting(true);
    try {
      const ok = await onResetPasswordWithPhone(recoveryPhone, newPassword);
      if (!ok) {
        setForgotError(t.forgotWrongPhone);
        return;
      }
      setRecoveryPhone('');
      setNewPassword('');
      setConfirmPassword('');
      setPassword('');
      setMode('login');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-slate-50 dark:bg-slate-950 px-4 py-8 transition-colors">
      <div className="w-full max-w-md space-y-4">
        {/* Language Toggle Header */}
        <div className="flex items-center justify-between">
          <span className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            {displayBiz}
          </span>
          <div className="inline-flex flex-wrap items-center justify-end gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-[65%]">
            <Globe className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 ml-1.5 mr-0.5 shrink-0" aria-hidden="true" />
            {languageOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeLanguage(opt.id)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  lang === opt.id
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.nativeName}
              </button>
            ))}
          </div>
        </div>

        {/* Lock / Forgot Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 pt-6 pb-5 border-b border-slate-100 dark:border-slate-800 text-center">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 border border-teal-100 dark:border-teal-800 flex items-center justify-center mx-auto mb-3">
              {mode === 'forgot' ? (
                <KeyRound className="w-6 h-6" aria-hidden="true" />
              ) : (
                <Lock className="w-6 h-6" aria-hidden="true" />
              )}
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {mode === 'forgot' ? t.forgotTitle : t.screenTitle}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
              {mode === 'forgot'
                ? t.forgotSubtitle
                : isRemembered
                  ? t.screenSubtitlePasswordOnly
                  : t.screenSubtitle}
            </p>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleSubmitLogin} className="p-6 space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
                  {error}
                </div>
              )}

              {isRemembered ? (
                <div>
                  <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.usernameLabel}
                  </span>
                  <div className="min-h-[46px] px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <User className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {lockConfig.username}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearRemembered}
                      aria-label={t.clearUsernameAria}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/60 border border-slate-200 dark:border-slate-600 hover:border-red-200 dark:hover:border-red-800 rounded-lg transition-colors shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.clearUsernameBtn}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="unlock-username"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    {t.usernameLabel}
                  </label>
                  <div className="relative">
                    <User
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      ref={usernameInputRef}
                      id="unlock-username"
                      type="text"
                      autoFocus
                      autoComplete="username"
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder={t.usernamePlaceholder}
                      className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                    />
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="unlock-password"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    {t.passwordLabel}
                  </label>
                  <button
                    type="button"
                    onClick={handleOpenForgot}
                    className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 hover:underline cursor-pointer"
                  >
                    {t.forgotPasswordLink}
                  </button>
                </div>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={passwordInputRef}
                    id="unlock-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder={t.passwordPlaceholder}
                    className="w-full min-h-[46px] pl-10 pr-11 py-2.5 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isVerifying}
                className="w-full min-h-[46px] px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 dark:bg-teal-700 hover:bg-slate-800 dark:hover:bg-teal-600 disabled:bg-slate-400 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {isVerifying ? t.verifyingBtn : t.loginBtn}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmitForgot} className="p-6 space-y-4">
              {!hasRecoveryPhone ? (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
                    {t.forgotNoPhoneConfigured}
                  </div>
                  <button
                    type="button"
                    onClick={handleBackToLogin}
                    className="w-full min-h-[46px] px-5 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.backToLoginBtn}</span>
                  </button>
                </div>
              ) : (
                <>
                  {lockConfig.recoveryPhoneHint && (
                    <div className="px-3.5 py-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-100 dark:border-teal-800 text-xs font-medium text-teal-900 dark:text-teal-200">
                      {t.forgotHintLabel(lockConfig.recoveryPhoneHint)}
                    </div>
                  )}

                  {forgotError && (
                    <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
                      {forgotError}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="forgot-phone"
                      className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      {t.forgotPhoneLabel}
                    </label>
                    <div className="relative">
                      <Phone
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        ref={recoveryPhoneInputRef}
                        id="forgot-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={recoveryPhone}
                        onChange={(e) => {
                          setRecoveryPhone(e.target.value);
                          if (forgotError) setForgotError('');
                        }}
                        placeholder={t.forgotPhonePlaceholder}
                        className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="forgot-new-password"
                      className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      {t.newPasswordLabel}
                    </label>
                    <div className="relative">
                      <Lock
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="forgot-new-password"
                        type={showNewPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          if (forgotError) setForgotError('');
                        }}
                        placeholder={t.newPasswordPlaceholder}
                        className="w-full min-h-[46px] pl-10 pr-11 py-2.5 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="forgot-confirm-password"
                      className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      {t.confirmPasswordLabel}
                    </label>
                    <div className="relative">
                      <Lock
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="forgot-confirm-password"
                        type={showNewPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          if (forgotError) setForgotError('');
                        }}
                        placeholder={t.confirmPasswordPlaceholder}
                        className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <button
                      type="submit"
                      disabled={isResetting}
                      className="w-full min-h-[46px] px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-teal-400 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      {isResetting ? t.resettingBtn : t.resetBtn}
                    </button>

                    <button
                      type="button"
                      onClick={handleBackToLogin}
                      disabled={isResetting}
                      className="w-full min-h-[44px] px-5 py-2 inline-flex items-center justify-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.backToLoginBtn}</span>
                    </button>
                  </div>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
