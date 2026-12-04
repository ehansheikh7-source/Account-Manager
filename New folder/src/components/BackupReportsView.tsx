import React, { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  CloudDownload,
  CloudUpload,
  DatabaseBackup,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  ImageDown,
  Lock,
  LogOut,
  Moon,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  WifiOff,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  AppLanguage,
  AppLockConfig,
  AppTheme,
  CloudSyncMeta,
  LanguageOption,
  LedgerSummary,
} from '../types/ledger';
import { isValidRecoveryPhone } from '../utils/appLock';
import { CountryLanguageEntry, isBengaliLanguage } from '../utils/countries';
import { formatDateTime, formatDigits, formatTaka, sanitizePhoneHref } from '../utils/formatters';
import { getT } from '../utils/i18n';
import { CountryLanguageModal } from './CountryLanguageModal';
import { PWAInstallButton } from './PWAInstallButton';

export interface LastDriveUploadInfo {
  fileName: string;
  uploadedAt: string;
  webViewLink?: string;
}

type SectionKey =
  | 'report'
  | 'drive'
  | 'business'
  | 'backup'
  | 'pwa'
  | 'language'
  | 'theme'
  | 'appLock';

interface BackupReportsViewProps {
  businessName: string;
  businessPhone: string;
  businessAddress: string;
  onUpdateBusinessInfo: (info: { name: string; phone: string; address: string }) => void;
  summary: LedgerSummary;
  totalTransactions: number;
  lang: AppLanguage;
  languageOptions: LanguageOption[];
  onChangeLanguage: (lang: AppLanguage) => void;
  onAddLanguageOption: (entry: CountryLanguageEntry) => void;
  onUpdateLanguageOption: (slotId: string, entry: CountryLanguageEntry) => void;
  onDeleteLanguageOption: (slotId: string) => void;
  theme: AppTheme;
  onChangeTheme: (theme: AppTheme) => void;
  onDownloadPdf: () => void;
  isGeneratingPdf: boolean;
  onDownloadJpg: () => void;
  isGeneratingJpg: boolean;
  onExportJson: () => void;
  onTriggerImportJson: () => void;
  onClearAllData: () => void;
  needsGoogleAuth: boolean;
  googleUser: User | null;
  isGoogleSigningIn: boolean;
  isUploadingDrive: boolean;
  lastDriveUpload: LastDriveUploadInfo | null;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onUploadReportToDrive: () => void;
  isOnline: boolean;
  cloudSyncMeta: CloudSyncMeta;
  isAutoSyncing: boolean;
  isRestoringFromDrive: boolean;
  onToggleAutoBackup: (enabled: boolean) => void;
  onManualSyncToDrive: () => void;
  onManualRestoreFromDrive: () => void;
  appLock: AppLockConfig;
  onEnableAppLock: (username: string, password: string, recoveryPhone: string) => Promise<void>;
  onDisableAppLock: () => void;
  onLockApp?: () => void;
}

interface CollapsibleCardProps {
  title: string;
  icon: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

function CollapsibleCard({ title, icon, isOpen, onToggle, children }: CollapsibleCardProps) {
  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden transition-colors">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600"
      >
        <span className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
            {icon}
          </span>
          <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
            {title}
          </span>
        </span>
        <ChevronDown
          className={`w-5 h-5 text-slate-400 dark:text-slate-500 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-teal-700 dark:text-teal-400' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div className="px-4 sm:px-5 pb-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
          {children}
        </div>
      )}
    </section>
  );
}

export function BackupReportsView({
  businessName,
  businessPhone,
  businessAddress,
  onUpdateBusinessInfo,
  summary,
  totalTransactions,
  lang,
  languageOptions,
  onChangeLanguage,
  onAddLanguageOption,
  onUpdateLanguageOption,
  onDeleteLanguageOption,
  theme,
  onChangeTheme,
  onDownloadPdf,
  isGeneratingPdf,
  onDownloadJpg,
  isGeneratingJpg,
  onExportJson,
  onTriggerImportJson,
  onClearAllData,
  needsGoogleAuth,
  googleUser,
  isGoogleSigningIn,
  isUploadingDrive,
  lastDriveUpload,
  onGoogleSignIn,
  onGoogleSignOut,
  onUploadReportToDrive,
  isOnline,
  cloudSyncMeta,
  isAutoSyncing,
  isRestoringFromDrive,
  onToggleAutoBackup,
  onManualSyncToDrive,
  onManualRestoreFromDrive,
  appLock,
  onEnableAppLock,
  onDisableAppLock,
  onLockApp,
}: BackupReportsViewProps) {
  const allT = getT(lang);
  const t = allT.reports;
  const tLock = allT.appLock;
  const tCloud = allT.pwaCloud;
  const connectedEmail = googleUser?.email || cloudSyncMeta.linkedEmail;

  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    report: false,
    drive: false,
    business: false,
    backup: false,
    pwa: false,
    language: false,
    theme: false,
    appLock: false,
  });

  const [nameInput, setNameInput] = useState(businessName);
  const [phoneInput, setPhoneInput] = useState(businessPhone);
  const [addressInput, setAddressInput] = useState(businessAddress);
  const [lockUsername, setLockUsername] = useState('');
  const [lockPassword, setLockPassword] = useState('');
  const [lockRecoveryPhone, setLockRecoveryPhone] = useState('');
  const [showLockPassword, setShowLockPassword] = useState(false);
  const [lockError, setLockError] = useState('');
  const [isSavingLock, setIsSavingLock] = useState(false);
  const [countryModalState, setCountryModalState] = useState<{
    open: boolean;
    mode: 'add' | 'edit';
    editingOption: LanguageOption | null;
  }>({
    open: false,
    mode: 'add',
    editingOption: null,
  });

  const isBn = isBengaliLanguage(lang);

  const toggleSection = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    setNameInput(businessName);
  }, [businessName]);

  useEffect(() => {
    setPhoneInput(businessPhone);
  }, [businessPhone]);

  useEffect(() => {
    setAddressInput(businessAddress);
  }, [businessAddress]);

  const handleSaveBusinessInfo = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateBusinessInfo({
      name: nameInput,
      phone: phoneInput,
      address: addressInput,
    });
  };

  const handleEnableLock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lockUsername.trim() || !lockPassword || !lockRecoveryPhone.trim()) {
      setLockError(tLock.validationRequired);
      return;
    }
    if (!isValidRecoveryPhone(lockRecoveryPhone)) {
      setLockError(tLock.validationPhoneInvalid);
      return;
    }

    setLockError('');
    setIsSavingLock(true);
    try {
      await onEnableAppLock(lockUsername, lockPassword, lockRecoveryPhone);
      setLockUsername('');
      setLockPassword('');
      setLockRecoveryPhone('');
      setShowLockPassword(false);
    } finally {
      setIsSavingLock(false);
    }
  };

  const handleDisableLock = () => {
    setLockError('');
    setLockUsername('');
    setLockPassword('');
    setLockRecoveryPhone('');
    setShowLockPassword(false);
    if (appLock.enabled) {
      onDisableAppLock();
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
      <div className="lg:col-span-7 space-y-3">
        {/* 1. PDF & JPG Export Card */}
        <CollapsibleCard
          title={t.reportTitle}
          icon={<FileText className="w-4 h-4" aria-hidden="true" />}
          isOpen={openSections.report}
          onToggle={() => toggleSection('report')}
        >
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.reportDesc}</p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-2 border-y border-slate-100 dark:border-slate-800 text-xs">
            <div>
              <div className="text-slate-500 dark:text-slate-400">{t.statCustomers}</div>
              <div className="font-bold text-slate-900 dark:text-slate-100 text-sm mt-0.5 tabular-nums">
                {t.statCustomersUnit(formatDigits(summary.customerCount, lang))}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">{t.statTransactions}</div>
              <div className="font-bold text-slate-900 dark:text-slate-100 text-sm mt-0.5 tabular-nums">
                {t.statTransactionsUnit(formatDigits(totalTransactions, lang))}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">{t.statTotalDue}</div>
              <div className="font-bold text-red-600 dark:text-red-400 text-sm mt-0.5 tabular-nums">
                {formatTaka(summary.totalDue, { lang })}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">{t.statTotalPaid}</div>
              <div className="font-bold text-emerald-700 dark:text-emerald-400 text-sm mt-0.5 tabular-nums">
                {formatTaka(summary.totalPaid, { lang })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onDownloadPdf}
              disabled={isGeneratingPdf || isGeneratingJpg || summary.customerCount === 0}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 dark:disabled:text-slate-500 rounded-xl transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isGeneratingPdf ? t.generatingPdf : t.downloadFullPdf}</span>
            </button>

            <button
              type="button"
              onClick={onDownloadJpg}
              disabled={isGeneratingPdf || isGeneratingJpg || summary.customerCount === 0}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 text-sm font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 disabled:border-slate-200 dark:disabled:border-slate-700 rounded-xl transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
            >
              <ImageDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isGeneratingJpg ? t.generatingJpg : t.downloadJpg}</span>
            </button>
          </div>
        </CollapsibleCard>

        {/* 2. Gmail Auto Cloud Backup & Google Drive Card */}
        <CollapsibleCard
          title={tCloud.autoBackupTitle}
          icon={<CloudUpload className="w-4 h-4" aria-hidden="true" />}
          isOpen={openSections.drive}
          onToggle={() => toggleSection('drive')}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {tCloud.autoBackupDesc}
            </p>
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 whitespace-nowrap shrink-0">
                <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.offlineBadge}</span>
              </span>
            )}
          </div>

          {connectedEmail && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {t.driveConnectedAs}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {googleUser?.displayName ? `${googleUser.displayName} · ` : ''}
                    <span className="text-slate-600 dark:text-slate-300 font-normal">
                      {connectedEmail}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onGoogleSignOut}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.driveSignOut}</span>
                </button>
              </div>

              <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {tCloud.autoBackupToggleTitle}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {tCloud.autoBackupToggleDesc}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={cloudSyncMeta.autoBackupEnabled}
                  onClick={() => onToggleAutoBackup(!cloudSyncMeta.autoBackupEnabled)}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600 ${
                    cloudSyncMeta.autoBackupEnabled
                      ? 'bg-teal-700 dark:bg-teal-600'
                      : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                      cloudSyncMeta.autoBackupEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="text-xs flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-slate-600 dark:text-slate-300">
                  <span className="font-medium">{tCloud.lastSyncedLabel} </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {cloudSyncMeta.lastCloudBackupAt
                      ? formatDateTime(cloudSyncMeta.lastCloudBackupAt, lang)
                      : tCloud.neverSynced}
                  </span>
                </span>
                {cloudSyncMeta.hasPendingCloudSync && (
                  <span className="font-medium text-amber-700 dark:text-amber-300">
                    {tCloud.pendingLocalNotice}
                  </span>
                )}
              </div>
            </div>
          )}

          {needsGoogleAuth ? (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {connectedEmail
                  ? tCloud.reconnectBannerTitle(connectedEmail)
                  : t.driveSignInHint}
              </p>
              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={isGoogleSigningIn || !isOnline}
                className="gsi-material-button"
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
                    {isGoogleSigningIn ? t.driveSigningIn : t.driveSignInBtn}
                  </span>
                </div>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onManualSyncToDrive}
                  disabled={!isOnline || isAutoSyncing || isRestoringFromDrive}
                  className="min-h-[46px] px-4 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <RefreshCw
                    className={`w-4 h-4 shrink-0 ${isAutoSyncing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isAutoSyncing ? tCloud.syncingNowBtn : tCloud.syncNowBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={onManualRestoreFromDrive}
                  disabled={!isOnline || isAutoSyncing || isRestoringFromDrive}
                  className="min-h-[46px] px-4 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 disabled:opacity-50 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <CloudDownload className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isRestoringFromDrive ? tCloud.restoringNowBtn : tCloud.restoreNowBtn}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onUploadReportToDrive}
                disabled={
                  !isOnline ||
                  isUploadingDrive ||
                  isGeneratingPdf ||
                  isGeneratingJpg ||
                  summary.customerCount === 0
                }
                className="w-full min-h-[46px] px-5 py-2.5 inline-flex items-center justify-center gap-2.5 text-sm font-semibold text-white bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 dark:disabled:text-slate-500 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <CloudUpload className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isUploadingDrive ? t.driveUploadingBtn : t.driveUploadBtn}</span>
              </button>

              {summary.customerCount === 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.driveEmptyHint}</p>
              )}

              {lastDriveUpload && (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="text-emerald-800 dark:text-emerald-300 font-semibold">
                      {t.driveUploadedLabel}
                    </div>
                    <div className="text-slate-900 dark:text-slate-100 font-medium truncate mt-0.5">
                      {lastDriveUpload.fileName}
                    </div>
                    <div className="font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                      {formatDateTime(lastDriveUpload.uploadedAt, lang)}
                    </div>
                  </div>
                  {lastDriveUpload.webViewLink && (
                    <a
                      href={lastDriveUpload.webViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 font-semibold text-emerald-800 dark:text-emerald-200 bg-white dark:bg-slate-900 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-emerald-300 dark:border-emerald-700 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <span>{t.driveOpenLink}</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </CollapsibleCard>

        {/* 3. Business Info Settings */}
        <CollapsibleCard
          title={t.businessTitle}
          icon={<Building2 className="w-4 h-4" aria-hidden="true" />}
          isOpen={openSections.business}
          onToggle={() => toggleSection('business')}
        >
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.businessDesc}</p>

          <form onSubmit={handleSaveBusinessInfo} className="space-y-3.5">
            <div>
              <label
                htmlFor="business-name-input"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {t.businessNameLabel}
              </label>
              <input
                id="business-name-input"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder={t.businessPlaceholder}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
              />
            </div>

            <div>
              <label
                htmlFor="business-phone-input"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {t.businessPhoneLabel}
              </label>
              <input
                id="business-phone-input"
                type="tel"
                inputMode="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder={t.businessPhonePlaceholder}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-mono focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
              />
            </div>

            <div>
              <label
                htmlFor="business-address-input"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {t.businessAddressLabel}
              </label>
              <input
                id="business-address-input"
                type="text"
                value={addressInput}
                onChange={(e) => setAddressInput(e.target.value)}
                placeholder={t.businessAddressPlaceholder}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-slate-900 dark:bg-teal-700 hover:bg-slate-800 dark:hover:bg-teal-600 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.saveName}</span>
            </button>
          </form>
        </CollapsibleCard>

        {/* 4. Data Backup, Restore & Reset Card */}
        <CollapsibleCard
          title={t.backupTitle}
          icon={<DatabaseBackup className="w-4 h-4" aria-hidden="true" />}
          isOpen={openSections.backup}
          onToggle={() => toggleSection('backup')}
        >
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{t.backupDesc}</p>

          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={onExportJson}
              disabled={summary.customerCount === 0}
              className="w-full min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.exportJson}</span>
            </button>

            <button
              type="button"
              onClick={onTriggerImportJson}
              className="w-full min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 rounded-xl transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.importJson}</span>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClearAllData}
              disabled={summary.customerCount === 0}
              className="w-full min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 border border-red-200 dark:border-red-900/80 disabled:opacity-40 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.clearAll}</span>
            </button>
          </div>
        </CollapsibleCard>
      </div>

      <div className="lg:col-span-5 space-y-3">
        {/* 5. PWA Install & Offline Card */}
        <CollapsibleCard
          title={tCloud.pwaCardTitle}
          icon={<Smartphone className="w-4 h-4" aria-hidden="true" />}
          isOpen={openSections.pwa}
          onToggle={() => toggleSection('pwa')}
        >
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {tCloud.pwaCardDesc}
          </p>
          <PWAInstallButton lang={lang} variant="full" showInstalledBadge />
        </CollapsibleCard>

        {/* 6. Language Switcher Card (English pinned first, non-English editable/deletable + Add New Country Language) */}
        <CollapsibleCard
          title={t.languageTitle}
          icon={<Globe className="w-4 h-4" aria-hidden="true" />}
          isOpen={openSections.language}
          onToggle={() => toggleSection('language')}
        >
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{t.languageDesc}</p>

          <div className="space-y-2.5">
            {languageOptions.map((opt) => {
              const isSelected = lang === opt.id;
              const isLocked = Boolean(opt.locked || opt.id === 'en');
              const subtitleText = isLocked
                ? t.langEnSub
                : `${
                    isBn && opt.countryNameBn ? opt.countryNameBn : opt.countryName
                  } · ${opt.englishLangName}`;

              return (
                <div
                  key={opt.id}
                  className={`rounded-xl border transition-all flex items-center justify-between gap-2 p-2.5 sm:p-3 ${
                    isSelected
                      ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-600 dark:border-teal-500 ring-1 ring-teal-600 dark:ring-teal-500'
                      : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onChangeLanguage(opt.id)}
                    aria-pressed={isSelected}
                    className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer py-1 px-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    <span className="text-xl leading-none shrink-0" aria-hidden="true">
                      {opt.flag}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`text-sm font-bold truncate ${
                            isSelected
                              ? 'text-teal-900 dark:text-teal-200'
                              : 'text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {opt.nativeName}
                        </span>
                        {isSelected && (
                          <Check
                            className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {subtitleText}
                      </div>
                    </div>
                  </button>

                  {isLocked ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 whitespace-nowrap shrink-0">
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      <span>{t.defaultLockedBadge}</span>
                    </span>
                  ) : (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setCountryModalState({
                            open: true,
                            mode: 'edit',
                            editingOption: opt,
                          })
                        }
                        className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-white dark:bg-slate-900 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 rounded-lg transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{t.editLanguageBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteLanguageOption(opt.id)}
                        className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 text-xs font-semibold text-red-700 dark:text-red-300 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-red-950/60 border border-red-200 dark:border-red-900 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{t.deleteLanguageBtn}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() =>
              setCountryModalState({
                open: true,
                mode: 'add',
                editingOption: null,
              })
            }
            className="w-full min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-dashed border-teal-300 dark:border-teal-700 rounded-xl transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.addLanguageBtn}</span>
          </button>
        </CollapsibleCard>

        {/* 7. Theme Switcher Card (Light / Dark) directly under Language */}
        <CollapsibleCard
          title={t.themeTitle}
          icon={
            theme === 'dark' ? (
              <Moon className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Sun className="w-4 h-4" aria-hidden="true" />
            )
          }
          isOpen={openSections.theme}
          onToggle={() => toggleSection('theme')}
        >
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{t.themeDesc}</p>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              aria-pressed={theme === 'light'}
              className={`min-h-[56px] p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                theme === 'light'
                  ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-600 dark:border-teal-500 text-teal-900 dark:text-teal-200 ring-1 ring-teal-600 dark:ring-teal-500'
                  : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Sun
                  className={`w-4 h-4 shrink-0 ${
                    theme === 'light' ? 'text-amber-500' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{t.themeLightLabel}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {t.themeLightSub}
                  </div>
                </div>
              </div>
              {theme === 'light' && (
                <Check className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              aria-pressed={theme === 'dark'}
              className={`min-h-[56px] p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                theme === 'dark'
                  ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-600 dark:border-teal-500 text-teal-900 dark:text-teal-200 ring-1 ring-teal-600 dark:ring-teal-500'
                  : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Moon
                  className={`w-4 h-4 shrink-0 ${
                    theme === 'dark' ? 'text-teal-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{t.themeDarkLabel}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {t.themeDarkSub}
                  </div>
                </div>
              </div>
              {theme === 'dark' && (
                <Check className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
              )}
            </button>
          </div>
        </CollapsibleCard>

        {/* 8. App Lock Card */}
        <CollapsibleCard
          title={tLock.sectionTitle}
          icon={<Lock className="w-4 h-4" aria-hidden="true" />}
          isOpen={openSections.appLock}
          onToggle={() => toggleSection('appLock')}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{tLock.sectionDesc}</p>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border ${
                appLock.enabled
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {appLock.enabled && <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{appLock.enabled ? tLock.statusEnabled : tLock.statusDisabled}</span>
            </span>
          </div>

          {appLock.enabled && appLock.username && (
            <div className="px-3.5 py-2.5 rounded-lg bg-teal-50/70 dark:bg-teal-950/50 border border-teal-100 dark:border-teal-800 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-teal-900 dark:text-teal-200">
                  {tLock.activeUsername(appLock.username)}
                </span>
                {onLockApp && (
                  <button
                    type="button"
                    onClick={onLockApp}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-teal-800 dark:text-teal-200 bg-white dark:bg-slate-800 hover:bg-teal-100 dark:hover:bg-slate-700 border border-teal-200 dark:border-teal-700 rounded-md transition-colors cursor-pointer"
                  >
                    <Lock className="w-3 h-3" aria-hidden="true" />
                    <span>{tLock.previewLockBtn}</span>
                  </button>
                )}
              </div>
              {appLock.recoveryPhoneHint ? (
                <div className="text-xs text-teal-800 dark:text-teal-300">
                  {tLock.activeRecoveryPhone(appLock.recoveryPhoneHint)}
                </div>
              ) : (
                <div className="text-xs text-amber-800 dark:text-amber-300">{tLock.missingRecoveryPhone}</div>
              )}
            </div>
          )}

          <form onSubmit={handleEnableLock} className="space-y-3.5">
            {lockError && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs sm:text-sm text-red-700 dark:text-red-300">
                {lockError}
              </div>
            )}

            <div>
              <label
                htmlFor="app-lock-username"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {tLock.usernameLabel}
              </label>
              <input
                id="app-lock-username"
                type="text"
                autoComplete="off"
                value={lockUsername}
                onChange={(e) => {
                  setLockUsername(e.target.value);
                  if (lockError) setLockError('');
                }}
                placeholder={tLock.usernamePlaceholder}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
              />
            </div>

            <div>
              <label
                htmlFor="app-lock-password"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {tLock.passwordLabel}
              </label>
              <div className="relative">
                <input
                  id="app-lock-password"
                  type={showLockPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={lockPassword}
                  onChange={(e) => {
                    setLockPassword(e.target.value);
                    if (lockError) setLockError('');
                  }}
                  placeholder={tLock.passwordPlaceholder}
                  className="w-full min-h-[44px] pl-3.5 pr-11 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
                <button
                  type="button"
                  onClick={() => setShowLockPassword((prev) => !prev)}
                  aria-label={showLockPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                >
                  {showLockPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="app-lock-recovery-phone"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {tLock.recoveryPhoneLabel}
              </label>
              <input
                id="app-lock-recovery-phone"
                type="tel"
                inputMode="tel"
                autoComplete="off"
                value={lockRecoveryPhone}
                onChange={(e) => {
                  setLockRecoveryPhone(e.target.value);
                  if (lockError) setLockError('');
                }}
                placeholder={tLock.recoveryPhonePlaceholder}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="submit"
                disabled={isSavingLock}
                className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-teal-400 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isSavingLock ? tLock.enablingBtn : tLock.enableBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleDisableLock}
                disabled={
                  isSavingLock ||
                  (!appLock.enabled && !lockUsername && !lockPassword && !lockRecoveryPhone)
                }
                className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/60 hover:text-red-700 dark:hover:text-red-300 hover:border-red-200 dark:hover:border-red-800 border border-slate-200 dark:border-slate-700 disabled:opacity-45 disabled:hover:bg-slate-100 dark:disabled:hover:bg-slate-800 disabled:hover:text-slate-700 dark:disabled:hover:text-slate-200 disabled:hover:border-slate-200 dark:disabled:hover:border-slate-700 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <span>{tLock.disableBtn}</span>
              </button>
            </div>
          </form>
        </CollapsibleCard>

        {/* Contact / Support Card */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">{t.supportTitle}</p>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5 truncate">
              {t.supportName}
            </h2>
          </div>
          <a
            href={sanitizePhoneHref(t.supportPhone)}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 text-sm font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.supportPhone}</span>
          </a>
        </section>
      </div>
      <CountryLanguageModal
        isOpen={countryModalState.open}
        mode={countryModalState.mode}
        editingOption={countryModalState.editingOption}
        existingOptions={languageOptions}
        activeLang={lang}
        onClose={() =>
          setCountryModalState({
            open: false,
            mode: 'add',
            editingOption: null,
          })
        }
        onSelectCountry={(entry) => {
          if (countryModalState.mode === 'edit' && countryModalState.editingOption) {
            onUpdateLanguageOption(countryModalState.editingOption.id, entry);
          } else {
            onAddLanguageOption(entry);
          }
          setCountryModalState({
            open: false,
            mode: 'add',
            editingOption: null,
          });
        }}
      />
    </div>
  );
}
