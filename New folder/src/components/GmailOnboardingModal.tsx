import React, { useState } from 'react';
import { CloudUpload, RefreshCw, ShieldCheck, WifiOff, X } from 'lucide-react';
import { AppLanguage } from '../types/ledger';
import { getT } from '../utils/i18n';
import { PWAInstallButton } from './PWAInstallButton';

interface GmailOnboardingModalProps {
  isOpen: boolean;
  lang: AppLanguage;
  isSigningIn: boolean;
  isOnline: boolean;
  onConnectGmail: (enableAutoBackup: boolean) => void;
  onSkipOffline: () => void;
}

export const GmailOnboardingModal: React.FC<GmailOnboardingModalProps> = ({
  isOpen,
  lang,
  isSigningIn,
  isOnline,
  onConnectGmail,
  onSkipOffline,
}) => {
  const [enableAutoBackup, setEnableAutoBackup] = useState(true);
  const t = getT(lang).pwaCloud;
  const driveBtnLabel = getT(lang).reports.driveSignInBtn;

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gmail-onboarding-title"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-auto">
        <div className="px-5 py-4 bg-teal-700 text-white flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <CloudUpload className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="gmail-onboarding-title" className="text-base sm:text-lg font-bold leading-snug">
                {t.onboardingTitle}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onSkipOffline}
            aria-label={t.closeBtn}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {t.onboardingSubtitle}
          </p>

          <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            <li className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80">
              <WifiOff className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.onboardingPointOffline}</span>
            </li>
            <li className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80">
              <RefreshCw className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.onboardingPointAutoBackup}</span>
            </li>
            <li className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80">
              <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.onboardingPointRestore}</span>
            </li>
          </ul>

          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={enableAutoBackup}
              onChange={(e) => setEnableAutoBackup(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span className="text-xs sm:text-sm font-medium text-teal-950 dark:text-teal-200">
              {t.onboardingConsentLabel}
            </span>
          </label>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => onConnectGmail(enableAutoBackup)}
              disabled={isSigningIn || !isOnline}
              className="gsi-material-button !w-full !max-w-none"
            >
              <div className="gsi-material-button-state" />
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    style={{ display: 'block' }}
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                    <path fill="none" d="M0 0h48v48H0z" />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">
                  {isSigningIn ? t.onboardingConnecting : driveBtnLabel}
                </span>
              </div>
            </button>

            <PWAInstallButton lang={lang} variant="full" />

            <button
              type="button"
              onClick={onSkipOffline}
              className="w-full min-h-[42px] px-4 py-2 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              {t.onboardingSkipBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
