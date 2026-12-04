import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, RefreshCw, WifiOff } from 'lucide-react';
import { User } from 'firebase/auth';
import { AllTransactionsView } from './components/AllTransactionsView';
import { AppLockScreen } from './components/AppLockScreen';
import { BackupReportsView, LastDriveUploadInfo } from './components/BackupReportsView';
import { CustomerDetail } from './components/CustomerDetail';
import { CustomerList } from './components/CustomerList';
import { GmailOnboardingModal } from './components/GmailOnboardingModal';
import { ConfirmModal, CustomerModal, TransactionModal } from './components/Modals';
import { MobileViewTabs, TopNav } from './components/TopNav';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  AppLanguage,
  AppLockConfig,
  AppTheme,
  AppView,
  CloudSyncMeta,
  Customer,
  LanguageOption,
  LedgerBackup,
  Transaction,
  TransactionType,
} from './types/ledger';
import {
  createAppLockConfig,
  loadAppLock,
  resetAppLockPassword,
  saveAppLock,
} from './utils/appLock';
import {
  CountryLanguageEntry,
  countryEntryToLanguageOption,
  extractLangCode,
  resolveLocale,
  resolveTextDir,
} from './utils/countries';
import { formatDateTime, formatDigits, generateId, normalizeDigits } from './utils/formatters';
import {
  downloadBackupFromDrive,
  DriveApiError,
  DriveAuthError,
  DriveSignInError,
  findLatestBackupFileInDrive,
  getAccessToken,
  getDriveApiEnableUrl,
  googleSignIn,
  initAuth,
  logoutGoogle,
  reconnectDriveAccess,
  trySilentRefreshAccessToken,
  uploadFileToGoogleDrive,
  upsertAutoBackupToDrive,
} from './utils/googleDrive';
import { getDisplayBusinessName, getT } from './utils/i18n';
import {
  exportAllCustomersJpg,
  exportAllCustomersPdf,
  exportCustomerStatementJpg,
  exportCustomerStatementPdf,
  exportTransactionReceiptJpg,
  generateAllCustomersPdfBlob,
} from './utils/pdfReport';
import {
  buildBackupPayload,
  computeCustomersWithStats,
  computeLedgerSummary,
  createSampleDataset,
  DEFAULT_BUSINESS_NAME,
  downloadJsonBackup,
  loadBusinessAddress,
  loadBusinessName,
  loadBusinessPhone,
  loadCloudSyncMeta,
  loadCustomers,
  loadLanguage,
  loadLanguageOptions,
  loadTheme,
  loadTransactions,
  saveBusinessAddress,
  saveBusinessName,
  saveBusinessPhone,
  saveCloudSyncMeta,
  saveCustomers,
  saveLanguage,
  saveLanguageOptions,
  saveTheme,
  saveTransactions,
  validateBackupJson,
} from './utils/storage';

type ConfirmState = {
  title: string;
  message: string;
  confirmLabel: string;
  danger: boolean;
  onConfirm: () => void;
} | null;

type ToastState = {
  message: string;
  tone: 'success' | 'error';
} | null;

export default function App() {
  const [customers, setCustomers] = useState<Customer[]>(() => loadCustomers());
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadTransactions());
  const [businessName, setBusinessName] = useState<string>(() => loadBusinessName());
  const [businessPhone, setBusinessPhone] = useState<string>(() => loadBusinessPhone());
  const [businessAddress, setBusinessAddress] = useState<string>(() => loadBusinessAddress());
  const [languageOptions, setLanguageOptions] = useState<LanguageOption[]>(() =>
    loadLanguageOptions()
  );
  const [lang, setLang] = useState<AppLanguage>(() => loadLanguage());
  const [theme, setTheme] = useState<AppTheme>(() => loadTheme());
  const [appLock, setAppLock] = useState<AppLockConfig>(() => loadAppLock());
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => !loadAppLock().enabled);

  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');

  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const [txModalState, setTxModalState] = useState<{
    open: boolean;
    type: TransactionType;
  }>({ open: false, type: 'due' });

  const [confirmState, setConfirmState] = useState<ConfirmState>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isGeneratingJpg, setIsGeneratingJpg] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  // Google Drive Auth, Auto-Backup & Offline State
  const isOnline = useOnlineStatus();
  const [cloudSyncMeta, setCloudSyncMeta] = useState<CloudSyncMeta>(() => loadCloudSyncMeta());
  const [needsGoogleAuth, setNeedsGoogleAuth] = useState(true);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [isUploadingDrive, setIsUploadingDrive] = useState(false);
  const [isAutoSyncing, setIsAutoSyncing] = useState(false);
  const [silentAuthAttempted, setSilentAuthAttempted] = useState(false);
  const [autoSyncError, setAutoSyncError] = useState<string | null>(null);
  const [autoSyncErrorUrl, setAutoSyncErrorUrl] = useState<string | null>(null);
  const [recentSyncSuccess, setRecentSyncSuccess] = useState(false);
  const [isRestoringFromDrive, setIsRestoringFromDrive] = useState(false);
  const [lastDriveUpload, setLastDriveUpload] = useState<LastDriveUploadInfo | null>(null);
  const [gmailOnboardingOpen, setGmailOnboardingOpen] = useState<boolean>(() => {
    const meta = loadCloudSyncMeta();
    return !meta.onboardingDismissed && !meta.linkedEmail;
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const syncSuccessTimerRef = useRef<number | null>(null);
  const isAutoSyncInFlightRef = useRef(false);
  const hasMountedDataRef = useRef(false);
  const suppressDirtyOnceRef = useRef(false);
  const wasOnlineRef = useRef(isOnline);
  const latestLedgerRef = useRef({
    customers,
    transactions,
    businessName,
    businessPhone,
    businessAddress,
  });
  latestLedgerRef.current = {
    customers,
    transactions,
    businessName,
    businessPhone,
    businessAddress,
  };

  const t = useMemo(() => getT(lang), [lang]);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3400);
  }, []);

  useEffect(() => {
    saveCustomers(customers);
  }, [customers]);

  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    saveBusinessName(businessName);
  }, [businessName]);

  useEffect(() => {
    saveBusinessPhone(businessPhone);
  }, [businessPhone]);

  useEffect(() => {
    saveBusinessAddress(businessAddress);
  }, [businessAddress]);

  useEffect(() => {
    saveCloudSyncMeta(cloudSyncMeta);
  }, [cloudSyncMeta]);

  useEffect(() => {
    if (!hasMountedDataRef.current) {
      hasMountedDataRef.current = true;
      return;
    }
    if (suppressDirtyOnceRef.current) {
      suppressDirtyOnceRef.current = false;
      return;
    }
    setAutoSyncError(null);
    setAutoSyncErrorUrl(null);
    setRecentSyncSuccess(false);
    setCloudSyncMeta((prev) =>
      prev.hasPendingCloudSync ? prev : { ...prev, hasPendingCloudSync: true }
    );
  }, [customers, transactions, businessName, businessPhone, businessAddress]);

  useEffect(() => {
    saveLanguageOptions(languageOptions);
  }, [languageOptions]);

  useEffect(() => {
    saveLanguage(lang);
    document.documentElement.lang = extractLangCode(lang);
    document.documentElement.dir = resolveTextDir(lang);
    const displayBiz = getDisplayBusinessName(businessName, lang);
    document.title = `${displayBiz} — ${getT(lang).appPageTitleSuffix}`;
  }, [lang, businessName]);

  useLayoutEffect(() => {
    saveTheme(theme);
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    saveAppLock(appLock);
  }, [appLock]);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user) => {
        setGoogleUser(user);
        setNeedsGoogleAuth(false);
        if (user.email) {
          setCloudSyncMeta((prev) =>
            prev.linkedEmail === user.email && prev.onboardingDismissed
              ? prev
              : { ...prev, linkedEmail: user.email || prev.linkedEmail, onboardingDismissed: true }
          );
          setGmailOnboardingOpen(false);
        }
      },
      (user) => {
        setGoogleUser(user);
        setNeedsGoogleAuth(true);
        if (user?.email) {
          setCloudSyncMeta((prev) =>
            prev.linkedEmail === user.email && prev.onboardingDismissed
              ? prev
              : { ...prev, linkedEmail: user.email || prev.linkedEmail, onboardingDismissed: true }
          );
          setGmailOnboardingOpen(false);
        }
      }
    );
    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (syncSuccessTimerRef.current) {
        window.clearTimeout(syncSuccessTimerRef.current);
      }
    };
  }, []);

  const customersWithStats = useMemo(
    () => computeCustomersWithStats(customers, transactions),
    [customers, transactions]
  );

  const summary = useMemo(
    () => computeLedgerSummary(customersWithStats),
    [customersWithStats]
  );

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = normalizeDigits(searchQuery.trim());

    const list = customersWithStats.filter((c) => {
      if (!q) return true;
      const nameMatch = c.name.toLowerCase().includes(q);
      const phoneMatch = qDigits
        ? normalizeDigits(c.phone).includes(qDigits)
        : c.phone.includes(q);
      const addressMatch = (c.address ?? '').toLowerCase().includes(q);
      return nameMatch || phoneMatch || addressMatch;
    });

    list.sort((a, b) => {
      const aTime = new Date(a.lastTransactionAt || a.createdAt).getTime();
      const bTime = new Date(b.lastTransactionAt || b.createdAt).getTime();
      if (bTime !== aTime) return bTime - aTime;
      return a.name.localeCompare(b.name, resolveLocale(lang));
    });

    return list;
  }, [customersWithStats, searchQuery, lang]);

  const selectedCustomer = useMemo(
    () => customersWithStats.find((c) => c.id === selectedCustomerId) ?? null,
    [customersWithStats, selectedCustomerId]
  );

  const selectedCustomerTransactions = useMemo(() => {
    if (!selectedCustomerId) return [];
    return transactions
      .filter((tItem) => tItem.customerId === selectedCustomerId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [transactions, selectedCustomerId]);

  const handleSelectView = (view: AppView) => {
    setActiveView(view);
    setSelectedCustomerId(null);
  };

  const handleChangeLanguage = (nextLang: AppLanguage) => {
    if (nextLang === lang) return;
    setLang(nextLang);
    const option = languageOptions.find((o) => o.id === nextLang);
    const nextT = getT(nextLang);
    if (nextLang === 'en' || nextLang === 'bn') {
      showToast(nextT.toasts.languageChanged);
    } else {
      const label = option ? `${option.nativeName} (${option.countryName})` : nextLang;
      showToast(nextT.toasts.languageChangedTo(label));
    }
  };

  const handleAddLanguageOption = (entry: CountryLanguageEntry) => {
    const newOpt = countryEntryToLanguageOption(entry);
    const exists = languageOptions.some((o) => o.id === newOpt.id);
    if (!exists) {
      setLanguageOptions((prev) => [...prev, newOpt]);
    }
    setLang(newOpt.id);
    const nextT = getT(newOpt.id);
    const label = `${newOpt.nativeName} (${newOpt.countryName})`;
    showToast(exists ? nextT.toasts.languageChangedTo(label) : nextT.toasts.languageAdded(label));
  };

  const handleUpdateLanguageOption = (slotId: string, entry: CountryLanguageEntry) => {
    if (slotId === 'en') return; // English default cannot be edited
    const replacement = countryEntryToLanguageOption(entry);
    setLanguageOptions((prev) => {
      const withoutDuplicate = prev.filter(
        (o) => o.id === slotId || o.id !== replacement.id
      );
      return withoutDuplicate.map((o) => (o.id === slotId ? replacement : o));
    });
    setLang(replacement.id);
    const nextT = getT(replacement.id);
    const label = `${replacement.nativeName} (${replacement.countryName})`;
    showToast(nextT.toasts.languageUpdated(label));
  };

  const handleDeleteLanguageOption = (slotId: string) => {
    if (slotId === 'en') return; // English default cannot be deleted
    const removed = languageOptions.find((o) => o.id === slotId);
    setLanguageOptions((prev) => prev.filter((o) => o.id !== slotId));
    const nextLang = lang === slotId ? 'en' : lang;
    if (lang === slotId) {
      setLang('en');
    }
    const nextT = getT(nextLang);
    const label = removed ? `${removed.nativeName} (${removed.countryName})` : slotId;
    showToast(nextT.toasts.languageDeleted(label));
  };

  const handleChangeTheme = (nextTheme: AppTheme) => {
    if (nextTheme === theme) return;
    setTheme(nextTheme);
    showToast(nextTheme === 'dark' ? t.toasts.themeChangedDark : t.toasts.themeChangedLight);
  };

  const handleOpenNewCustomer = () => {
    setEditingCustomer(null);
    setCustomerModalOpen(true);
  };

  const handleSaveCustomer = (data: {
    name: string;
    phone: string;
    address: string;
    photo?: string;
  }) => {
    if (editingCustomer) {
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === editingCustomer.id
            ? {
                ...c,
                name: data.name,
                phone: data.phone,
                address: data.address,
                photo: data.photo,
              }
            : c
        )
      );
      showToast(t.toasts.customerUpdated);
    } else {
      const newCustomer: Customer = {
        id: generateId('cust'),
        name: data.name,
        phone: data.phone,
        address: data.address,
        photo: data.photo,
        createdAt: new Date().toISOString(),
      };
      setCustomers((prev) => [newCustomer, ...prev]);
      showToast(t.toasts.customerAdded(data.name));
    }
  };

  const handleSaveTransaction = (data: {
    type: TransactionType;
    amount: number;
    note: string;
  }) => {
    if (!selectedCustomer) return;
    const newTx: Transaction = {
      id: generateId('tx'),
      customerId: selectedCustomer.id,
      type: data.type,
      amount: data.amount,
      note: data.note,
      createdAt: new Date().toISOString(),
    };
    setTransactions((prev) => [newTx, ...prev]);
    showToast(data.type === 'due' ? t.toasts.txDueSaved : t.toasts.txPaymentSaved);
  };

  const handleRequestDeleteTransaction = (tx: Transaction) => {
    setConfirmState({
      title: t.confirmations.deleteTxTitle,
      message: t.confirmations.deleteTxMessage,
      confirmLabel: t.confirmations.deleteTxConfirm,
      danger: true,
      onConfirm: () => {
        setTransactions((prev) => prev.filter((item) => item.id !== tx.id));
        showToast(t.toasts.txDeleted);
      },
    });
  };

  const handleRequestDeleteCustomer = (customer: Customer) => {
    setConfirmState({
      title: t.confirmations.deleteCustomerTitle(customer.name),
      message: t.confirmations.deleteCustomerMessage,
      confirmLabel: t.confirmations.deleteCustomerConfirm,
      danger: true,
      onConfirm: () => {
        setCustomers((prev) => prev.filter((c) => c.id !== customer.id));
        setTransactions((prev) => prev.filter((tx) => tx.customerId !== customer.id));
        setSelectedCustomerId(null);
        showToast(t.toasts.customerDeleted);
      },
    });
  };

  const handleDownloadAllPdf = async () => {
    if (isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      const sortedForPdf = [...customersWithStats].sort((a, b) => b.balance - a.balance);
      await exportAllCustomersPdf({
        businessName,
        businessPhone,
        businessAddress,
        customers: sortedForPdf,
        summary,
        lang,
      });
      showToast(t.toasts.pdfDone);
    } catch (err) {
      console.error('PDF generation failed:', err);
      showToast(t.toasts.pdfError, 'error');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadCustomerPdf = async () => {
    if (!selectedCustomer || isGeneratingPdf || isGeneratingJpg) return;
    setIsGeneratingPdf(true);
    try {
      await exportCustomerStatementPdf({
        businessName,
        businessPhone,
        businessAddress,
        customer: selectedCustomer,
        transactions: selectedCustomerTransactions,
        lang,
      });
      showToast(t.toasts.customerPdfDone);
    } catch (err) {
      console.error('Customer PDF generation failed:', err);
      showToast(t.toasts.customerPdfError, 'error');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadAllJpg = async () => {
    if (isGeneratingPdf || isGeneratingJpg) return;
    setIsGeneratingJpg(true);
    try {
      const sortedForJpg = [...customersWithStats].sort((a, b) => b.balance - a.balance);
      await exportAllCustomersJpg({
        businessName,
        businessPhone,
        businessAddress,
        customers: sortedForJpg,
        summary,
        lang,
      });
      showToast(t.toasts.jpgDone);
    } catch (err) {
      console.error('JPG generation failed:', err);
      showToast(t.toasts.jpgError, 'error');
    } finally {
      setIsGeneratingJpg(false);
    }
  };

  const handleDownloadCustomerJpg = async () => {
    if (!selectedCustomer || isGeneratingPdf || isGeneratingJpg) return;
    setIsGeneratingJpg(true);
    try {
      await exportCustomerStatementJpg({
        businessName,
        businessPhone,
        businessAddress,
        customer: selectedCustomer,
        transactions: selectedCustomerTransactions,
        lang,
      });
      showToast(t.toasts.customerJpgDone);
    } catch (err) {
      console.error('Customer JPG generation failed:', err);
      showToast(t.toasts.shortJpgError, 'error');
    } finally {
      setIsGeneratingJpg(false);
    }
  };

  const handleDownloadTransactionReceiptJpg = async (data: {
    type: TransactionType;
    amount: number;
    note: string;
    newBalance: number;
  }) => {
    if (!selectedCustomer || isGeneratingPdf || isGeneratingJpg) return;
    setIsGeneratingJpg(true);
    try {
      await exportTransactionReceiptJpg({
        businessName,
        businessPhone,
        businessAddress,
        customerName: selectedCustomer.name,
        customerPhone: selectedCustomer.phone,
        customerAddress: selectedCustomer.address,
        customerPhoto: selectedCustomer.photo,
        previousBalance: selectedCustomer.balance,
        type: data.type,
        amount: data.amount,
        newBalance: data.newBalance,
        note: data.note,
        lang,
      });
      showToast(t.toasts.receiptJpgDone);
    } catch (err) {
      console.error('Receipt JPG generation failed:', err);
      showToast(t.toasts.shortJpgError, 'error');
    } finally {
      setIsGeneratingJpg(false);
    }
  };

  const applyBackup = useCallback(
    (
      backup: LedgerBackup,
      syncInfo?: { cloudFileId?: string; syncedAt?: string; toastMessage?: string }
    ) => {
      suppressDirtyOnceRef.current = true;
      setCustomers(backup.customers);
      setTransactions(backup.transactions);
      setBusinessName(backup.businessName || DEFAULT_BUSINESS_NAME);
      setBusinessPhone(backup.businessPhone || '');
      setBusinessAddress(backup.businessAddress || '');
      setSelectedCustomerId(null);
      setActiveView('dashboard');

      if (syncInfo) {
        setCloudSyncMeta((prev) => ({
          ...prev,
          cloudBackupFileId: syncInfo.cloudFileId ?? prev.cloudBackupFileId,
          lastCloudBackupAt: syncInfo.syncedAt ?? new Date().toISOString(),
          hasPendingCloudSync: false,
        }));
      } else {
        setCloudSyncMeta((prev) => ({ ...prev, hasPendingCloudSync: true }));
      }

      showToast(syncInfo?.toastMessage || t.toasts.backupImported);
    },
    [showToast, t.toasts.backupImported]
  );

  const getDriveUploadFailureReason = useCallback(
    (err: unknown): string => {
      if (err instanceof DriveApiError) {
        if (err.isNetworkError || err.reason === 'network_error') {
          return t.toasts.driveErrorNetwork;
        }
        if (err.reason === 'accessNotConfigured') {
          return t.toasts.driveErrorApiDisabled;
        }
        if (
          err.reason === 'storageQuotaExceeded' ||
          err.reason === 'quotaExceeded' ||
          err.reason === 'userRateLimitExceeded' ||
          err.reason === 'rateLimitExceeded'
        ) {
          return t.toasts.driveErrorQuota;
        }
        if (err.status > 0) {
          return t.toasts.driveErrorHttp(err.status);
        }
      }
      return t.toasts.driveUploadError;
    },
    [
      t.toasts.driveErrorApiDisabled,
      t.toasts.driveErrorHttp,
      t.toasts.driveErrorNetwork,
      t.toasts.driveErrorQuota,
      t.toasts.driveUploadError,
    ]
  );

  const performAutoSyncUpload = useCallback(
    async (showSuccessToast = false) => {
      if (!isOnline || isAutoSyncInFlightRef.current || isRestoringFromDrive) return;

      const ledger = latestLedgerRef.current;
      isAutoSyncInFlightRef.current = true;
      setIsAutoSyncing(true);
      setAutoSyncError(null);
      setAutoSyncErrorUrl(null);
      setRecentSyncSuccess(false);
      if (syncSuccessTimerRef.current) {
        window.clearTimeout(syncSuccessTimerRef.current);
        syncSuccessTimerRef.current = null;
      }

      try {
        let token = await getAccessToken();
        if (!token) {
          token = await trySilentRefreshAccessToken(
            cloudSyncMeta.linkedEmail || googleUser?.email || undefined
          );
        }

        if (!token) {
          setSilentAuthAttempted(true);
          setNeedsGoogleAuth(true);
          return;
        }

        setNeedsGoogleAuth(false);
        setSilentAuthAttempted(false);

        const payload = buildBackupPayload(
          ledger.businessName,
          ledger.customers,
          ledger.transactions,
          ledger.businessPhone,
          ledger.businessAddress
        );
        const uploaded = await upsertAutoBackupToDrive({
          payload,
          existingFileId: cloudSyncMeta.cloudBackupFileId,
          description: `${getDisplayBusinessName(ledger.businessName, lang)} - Auto Cloud Backup`,
        });

        setAutoSyncError(null);
        setAutoSyncErrorUrl(null);
        setCloudSyncMeta((prev) => ({
          ...prev,
          cloudBackupFileId: uploaded.id,
          lastCloudBackupAt: uploaded.modifiedTime || new Date().toISOString(),
          hasPendingCloudSync: false,
        }));
        setRecentSyncSuccess(true);
        syncSuccessTimerRef.current = window.setTimeout(() => {
          setRecentSyncSuccess(false);
        }, 6000);
        if (showSuccessToast) {
          showToast(t.pwaCloud.autoBackupSavedToast);
        }
      } catch (err) {
        console.error('Auto backup sync error:', err);
        if (err instanceof DriveAuthError) {
          setAutoSyncError(null);
          setAutoSyncErrorUrl(null);
          setSilentAuthAttempted(true);
          setNeedsGoogleAuth(true);
          if (showSuccessToast) {
            showToast(t.toasts.driveAuthExpired, 'error');
          }
        } else {
          const reasonText = getDriveUploadFailureReason(err);
          setAutoSyncError(reasonText);
          if (err instanceof DriveApiError && err.reason === 'accessNotConfigured') {
            setAutoSyncErrorUrl(getDriveApiEnableUrl(err.detail));
          } else {
            setAutoSyncErrorUrl(null);
          }
          if (showSuccessToast) {
            showToast(t.pwaCloud.uploadErrorBannerTitle(reasonText), 'error');
          }
        }
      } finally {
        isAutoSyncInFlightRef.current = false;
        setIsAutoSyncing(false);
      }
    },
    [
      cloudSyncMeta.cloudBackupFileId,
      cloudSyncMeta.linkedEmail,
      getDriveUploadFailureReason,
      googleUser?.email,
      isOnline,
      isRestoringFromDrive,
      lang,
      showToast,
      t.pwaCloud.autoBackupSavedToast,
      t.pwaCloud.uploadErrorBannerTitle,
      t.toasts.driveAuthExpired,
    ]
  );

  // Automatic background cloud backup whenever online and pending changes exist
  useEffect(() => {
    const justCameOnline = !wasOnlineRef.current && isOnline;
    wasOnlineRef.current = isOnline;

    if (!isOnline) {
      setSilentAuthAttempted(false);
      setAutoSyncError(null);
      setAutoSyncErrorUrl(null);
      return;
    }

    if (justCameOnline) {
      setAutoSyncError(null);
      setAutoSyncErrorUrl(null);
    }

    if (
      !cloudSyncMeta.autoBackupEnabled ||
      !cloudSyncMeta.linkedEmail ||
      !cloudSyncMeta.hasPendingCloudSync ||
      isAutoSyncing ||
      isRestoringFromDrive ||
      Boolean(autoSyncError && !justCameOnline) ||
      (needsGoogleAuth && silentAuthAttempted)
    ) {
      return;
    }

    const delay = justCameOnline ? 0 : 800;
    const timer = window.setTimeout(() => {
      void performAutoSyncUpload(justCameOnline);
    }, delay);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    isOnline,
    needsGoogleAuth,
    silentAuthAttempted,
    autoSyncError,
    cloudSyncMeta.autoBackupEnabled,
    cloudSyncMeta.linkedEmail,
    cloudSyncMeta.hasPendingCloudSync,
    isAutoSyncing,
    isRestoringFromDrive,
    customers,
    transactions,
    businessName,
    businessPhone,
    businessAddress,
    performAutoSyncUpload,
  ]);

  const checkAndRestoreFromDrive = async (options: {
    isSameDevicePendingSync: boolean;
    autoBackupActive: boolean;
    manualTrigger?: boolean;
  }) => {
    setIsRestoringFromDrive(true);
    try {
      const driveFile = await findLatestBackupFileInDrive();
      if (!driveFile) {
        if (options.manualTrigger) {
          showToast(t.pwaCloud.noDriveBackupToast);
        } else if (
          options.autoBackupActive &&
          (latestLedgerRef.current.customers.length > 0 ||
            latestLedgerRef.current.transactions.length > 0)
        ) {
          setCloudSyncMeta((prev) => ({ ...prev, hasPendingCloudSync: true }));
        }
        return;
      }

      setCloudSyncMeta((prev) => ({ ...prev, cloudBackupFileId: driveFile.id }));

      if (options.isSameDevicePendingSync && !options.manualTrigger) {
        // Local device has newer offline edits waiting to be pushed for the same Gmail
        return;
      }

      const rawJson = await downloadBackupFromDrive(driveFile.id);
      const validation = validateBackupJson(rawJson, lang);
      if (!validation.valid || !validation.backup) {
        if (options.manualTrigger) {
          showToast(validation.error || t.pwaCloud.restoreErrorToast, 'error');
        }
        return;
      }

      const backup = validation.backup;
      const ledger = latestLedgerRef.current;
      const localHasData = ledger.customers.length > 0 || ledger.transactions.length > 0;

      if (!localHasData) {
        // New/lost phone recovery: empty local ledger restores seamlessly
        applyBackup(backup, {
          cloudFileId: driveFile.id,
          syncedAt: driveFile.modifiedTime || new Date().toISOString(),
          toastMessage: t.pwaCloud.autoRestoredToast,
        });
      } else {
        const countStr = formatDigits(backup.customers.length, lang);
        const txCountStr = formatDigits(backup.transactions.length, lang);
        const dateStr = formatDateTime(driveFile.modifiedTime || backup.exportedAt, lang);
        setConfirmState({
          title: t.pwaCloud.restoreConflictTitle,
          message: t.pwaCloud.restoreConflictMessage(countStr, txCountStr, dateStr),
          confirmLabel: t.pwaCloud.restoreConflictConfirm,
          danger: false,
          onConfirm: () => {
            applyBackup(backup, {
              cloudFileId: driveFile.id,
              syncedAt: driveFile.modifiedTime || new Date().toISOString(),
              toastMessage: t.pwaCloud.autoRestoredToast,
            });
          },
        });
      }
    } catch (err) {
      console.error('Drive restore check failed:', err);
      if (err instanceof DriveAuthError) {
        setNeedsGoogleAuth(true);
        if (options.manualTrigger) {
          showToast(t.toasts.driveAuthExpired, 'error');
        }
      } else if (options.manualTrigger) {
        showToast(t.pwaCloud.restoreErrorToast, 'error');
      }
    } finally {
      setIsRestoringFromDrive(false);
    }
  };

  const showSignInFailureToast = useCallback(
    (err: unknown) => {
      if (err instanceof DriveSignInError) {
        if (err.reason === 'redirect_started') {
          return;
        }
        if (err.reason === 'popup_blocked') {
          showToast(t.toasts.googleSignInPopupBlocked, 'error');
          return;
        }
        if (err.reason === 'popup_closed') {
          showToast(t.toasts.googleSignInPopupClosed, 'error');
          return;
        }
        if (err.reason === 'unauthorized_domain') {
          showToast(t.toasts.googleSignInUnauthorizedDomain, 'error');
          return;
        }
        if (err.reason === 'network') {
          showToast(t.toasts.googleSignInNetworkError, 'error');
          return;
        }
        if (err.reason === 'offline') {
          showToast(t.toasts.googleSignInOffline, 'error');
          return;
        }
      }
      showToast(t.toasts.googleSignInFailed, 'error');
    },
    [
      showToast,
      t.toasts.googleSignInFailed,
      t.toasts.googleSignInNetworkError,
      t.toasts.googleSignInOffline,
      t.toasts.googleSignInPopupBlocked,
      t.toasts.googleSignInPopupClosed,
      t.toasts.googleSignInUnauthorizedDomain,
    ]
  );

  const handleGoogleSignIn = async (enableAutoBackupOverride?: boolean) => {
    if (isGoogleSigningIn) return;
    setIsGoogleSigningIn(true);
    try {
      const hint = cloudSyncMeta.linkedEmail || googleUser?.email || undefined;
      const result = hint
        ? await reconnectDriveAccess(hint)
        : await googleSignIn();
      const signedInEmail = result.email || result.user?.email || cloudSyncMeta.linkedEmail || '';
      const nextAutoBackup =
        typeof enableAutoBackupOverride === 'boolean'
          ? enableAutoBackupOverride
          : cloudSyncMeta.linkedEmail
            ? cloudSyncMeta.autoBackupEnabled
            : true;

      const isSameDevicePendingSync = Boolean(
        cloudSyncMeta.linkedEmail &&
          signedInEmail &&
          cloudSyncMeta.linkedEmail === signedInEmail &&
          cloudSyncMeta.hasPendingCloudSync &&
          (latestLedgerRef.current.customers.length > 0 ||
            latestLedgerRef.current.transactions.length > 0)
      );

      if (result.user) {
        setGoogleUser(result.user);
      }
      setNeedsGoogleAuth(false);
      setSilentAuthAttempted(false);
      setAutoSyncError(null);
      setGmailOnboardingOpen(false);
      setCloudSyncMeta((prev) => ({
        ...prev,
        linkedEmail: signedInEmail || prev.linkedEmail,
        autoBackupEnabled: nextAutoBackup,
        onboardingDismissed: true,
        cloudBackupFileId:
          prev.linkedEmail && signedInEmail && prev.linkedEmail !== signedInEmail
            ? null
            : prev.cloudBackupFileId,
      }));
      showToast(t.toasts.googleSignedIn);

      await checkAndRestoreFromDrive({
        isSameDevicePendingSync,
        autoBackupActive: nextAutoBackup,
        manualTrigger: false,
      });
    } catch (err) {
      console.error('Google Sign-In failed:', err);
      showSignInFailureToast(err);
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  const handleReconnectAndUpload = async () => {
    if (isGoogleSigningIn || isAutoSyncing) return;
    setAutoSyncError(null);
    setAutoSyncErrorUrl(null);
    setIsGoogleSigningIn(true);
    let authorized = false;
    try {
      const hint = cloudSyncMeta.linkedEmail || googleUser?.email || undefined;
      const result = await reconnectDriveAccess(hint);
      if (result.user) {
        setGoogleUser(result.user);
      }
      setNeedsGoogleAuth(false);
      setSilentAuthAttempted(false);
      if (result.email) {
        setCloudSyncMeta((prev) => ({
          ...prev,
          linkedEmail: result.email || prev.linkedEmail,
          onboardingDismissed: true,
        }));
      }
      authorized = true;
    } catch (err) {
      console.error('Google Drive reconnect failed:', err);
      showSignInFailureToast(err);
    } finally {
      setIsGoogleSigningIn(false);
    }

    if (authorized) {
      await performAutoSyncUpload(true);
    }
  };

  const handleRetryAutoUpload = async () => {
    if (isGoogleSigningIn || isAutoSyncing) return;
    setAutoSyncError(null);
    setAutoSyncErrorUrl(null);
    const existing = await getAccessToken();
    if (existing) {
      await performAutoSyncUpload(true);
    } else {
      await handleReconnectAndUpload();
    }
  };

  const handleGoogleSignOut = async () => {
    try {
      await logoutGoogle();
      setGoogleUser(null);
      setNeedsGoogleAuth(true);
      setSilentAuthAttempted(false);
      setAutoSyncError(null);
      setRecentSyncSuccess(false);
      setCloudSyncMeta((prev) => ({
        ...prev,
        linkedEmail: '',
        autoBackupEnabled: false,
        cloudBackupFileId: null,
      }));
      showToast(t.toasts.googleSignedOut);
    } catch (err) {
      console.error('Google Sign-Out failed:', err);
    }
  };

  const handleToggleAutoBackup = (enabled: boolean) => {
    setAutoSyncError(null);
    if (enabled && needsGoogleAuth) {
      void handleGoogleSignIn(true);
      return;
    }
    setCloudSyncMeta((prev) => ({
      ...prev,
      autoBackupEnabled: enabled,
      hasPendingCloudSync: enabled ? true : prev.hasPendingCloudSync,
    }));
  };

  const ensureInteractiveDriveToken = async (): Promise<boolean> => {
    const existing = await getAccessToken();
    if (existing) return true;
    try {
      const result = await reconnectDriveAccess(
        cloudSyncMeta.linkedEmail || googleUser?.email || undefined
      );
      if (result.user) {
        setGoogleUser(result.user);
      }
      setNeedsGoogleAuth(false);
      setSilentAuthAttempted(false);
      return true;
    } catch (err) {
      console.error('Drive token acquisition failed:', err);
      setNeedsGoogleAuth(true);
      showSignInFailureToast(err);
      return false;
    }
  };

  const handleRequestManualSyncToDrive = async () => {
    if (isAutoSyncing || isRestoringFromDrive) return;
    setAutoSyncError(null);
    const ready = await ensureInteractiveDriveToken();
    if (!ready) return;
    const email = googleUser?.email || cloudSyncMeta.linkedEmail || 'Google Drive';
    setConfirmState({
      title: t.pwaCloud.manualSyncConfirmTitle,
      message: t.pwaCloud.manualSyncConfirmMessage(email),
      confirmLabel: t.pwaCloud.manualSyncConfirmBtn,
      danger: false,
      onConfirm: () => {
        void performAutoSyncUpload(true);
      },
    });
  };

  const handleRequestManualRestoreFromDrive = async () => {
    if (isAutoSyncing || isRestoringFromDrive) return;
    const ready = await ensureInteractiveDriveToken();
    if (!ready) return;
    await checkAndRestoreFromDrive({
      isSameDevicePendingSync: false,
      autoBackupActive: cloudSyncMeta.autoBackupEnabled,
      manualTrigger: true,
    });
  };

  const executeUploadReportToDrive = async (targetFileName: string) => {
    if (isUploadingDrive) return;
    setIsUploadingDrive(true);
    try {
      const sortedForPdf = [...customersWithStats].sort((a, b) => b.balance - a.balance);
      const { blob } = await generateAllCustomersPdfBlob({
        businessName,
        businessPhone,
        businessAddress,
        customers: sortedForPdf,
        summary,
        lang,
      });

      const uploaded = await uploadFileToGoogleDrive({
        blob,
        fileName: targetFileName,
        mimeType: 'application/pdf',
        description: `${getDisplayBusinessName(businessName, lang)} - ${t.reports.reportTitle}`,
      });

      setLastDriveUpload({
        fileName: uploaded.name || targetFileName,
        uploadedAt: new Date().toISOString(),
        webViewLink: uploaded.webViewLink,
      });
      showToast(t.toasts.driveUploadSuccess);
    } catch (err) {
      console.error('Google Drive upload error:', err);
      if (err instanceof DriveAuthError) {
        setNeedsGoogleAuth(true);
        showToast(t.toasts.driveAuthExpired, 'error');
      } else {
        showToast(getDriveUploadFailureReason(err), 'error');
      }
    } finally {
      setIsUploadingDrive(false);
    }
  };

  const handleRequestUploadToDrive = async () => {
    if (isUploadingDrive || customers.length === 0) return;

    const ready = await ensureInteractiveDriveToken();
    if (!ready) return;

    const now = new Date();
    const datePart = now.toISOString().slice(0, 10);
    const timePart = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
    const fileName = `hisab-khata-report-${datePart}-${timePart}.pdf`;
    const accountEmail = googleUser?.email || cloudSyncMeta.linkedEmail || 'Google Account';

    setConfirmState({
      title: t.confirmations.driveUploadTitle,
      message: t.confirmations.driveUploadMessage(fileName, accountEmail),
      confirmLabel: t.confirmations.driveUploadConfirm,
      danger: false,
      onConfirm: () => {
        void executeUploadReportToDrive(fileName);
      },
    });
  };

  const handleExportJson = () => {
    const payload = buildBackupPayload(
      businessName,
      customers,
      transactions,
      businessPhone,
      businessAddress
    );
    downloadJsonBackup(payload);
    showToast(t.toasts.jsonExported);
  };

  const handleTriggerImportJson = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const validation = validateBackupJson(parsed, lang);
      if (!validation.valid || !validation.backup) {
        showToast(validation.error || t.toasts.invalidBackup, 'error');
        return;
      }

      const backup = validation.backup;
      if (customers.length === 0 && transactions.length === 0) {
        applyBackup(backup);
      } else {
        setConfirmState({
          title: t.confirmations.importTitle,
          message: t.confirmations.importMessage,
          confirmLabel: t.confirmations.importConfirm,
          danger: false,
          onConfirm: () => applyBackup(backup),
        });
      }
    } catch {
      showToast(t.toasts.jsonReadError, 'error');
    }
  };

  const handleLoadSampleData = () => {
    const sample = createSampleDataset();
    setCustomers(sample.customers);
    setTransactions(sample.transactions);
    showToast(t.toasts.sampleLoaded);
  };

  const handleClearAllData = () => {
    setConfirmState({
      title: t.confirmations.clearAllTitle,
      message: t.confirmations.clearAllMessage,
      confirmLabel: t.confirmations.clearAllConfirm,
      danger: true,
      onConfirm: () => {
        setCustomers([]);
        setTransactions([]);
        setSelectedCustomerId(null);
        showToast(t.toasts.allCleared);
      },
    });
  };

  const handleUpdateBusinessInfo = (info: { name: string; phone: string; address: string }) => {
    const cleanedName = info.name.trim() || DEFAULT_BUSINESS_NAME;
    setBusinessName(cleanedName);
    setBusinessPhone(normalizeDigits(info.phone.trim()));
    setBusinessAddress(info.address.trim());
    showToast(t.toasts.businessNameSaved);
  };

  const handleEnableAppLock = async (
    username: string,
    password: string,
    recoveryPhone: string
  ) => {
    const config = await createAppLockConfig(username, password, recoveryPhone);
    saveAppLock(config);
    setAppLock(config);
    setIsUnlocked(false);
    showToast(t.appLock.enabledToast);
  };

  const handleDisableAppLock = () => {
    const disabledConfig: AppLockConfig = {
      enabled: false,
      username: '',
      salt: '',
      passwordHash: '',
      remembered: false,
      recoveryPhoneSalt: '',
      recoveryPhoneHash: '',
      recoveryPhoneHint: '',
    };
    saveAppLock(disabledConfig);
    setAppLock(disabledConfig);
    setIsUnlocked(true);
    showToast(t.appLock.disabledToast);
  };

  const handleClearRememberedUsername = () => {
    setAppLock((prev) => {
      const updated: AppLockConfig = { ...prev, remembered: false };
      saveAppLock(updated);
      return updated;
    });
  };

  const handleResetPasswordWithPhone = async (
    phone: string,
    newPassword: string
  ): Promise<boolean> => {
    const updated = await resetAppLockPassword(appLock, phone, newPassword);
    if (!updated) {
      return false;
    }
    saveAppLock(updated);
    setAppLock(updated);
    showToast(t.appLock.passwordResetSuccessToast);
    return true;
  };

  const handleUnlockSuccess = () => {
    setAppLock((prev) => {
      if (prev.remembered) return prev;
      const updated: AppLockConfig = { ...prev, remembered: true };
      saveAppLock(updated);
      return updated;
    });
    setIsUnlocked(true);
    showToast(t.appLock.unlockedToast);
  };

  const displayBusinessName = getDisplayBusinessName(businessName, lang);

  const toastBanner = toast ? (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-sm z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
        toast.tone === 'error'
          ? 'bg-red-50 dark:bg-red-950/90 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
          : 'bg-slate-900 dark:bg-slate-800 border-slate-800 dark:border-slate-700 text-white'
      }`}
    >
      {toast.tone === 'error' ? (
        <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
      )}
      <span>{toast.message}</span>
    </div>
  ) : null;

  if (appLock.enabled && !isUnlocked) {
    return (
      <>
        <AppLockScreen
          businessName={businessName}
          lang={lang}
          languageOptions={languageOptions}
          lockConfig={appLock}
          onChangeLanguage={handleChangeLanguage}
          onClearRememberedUsername={handleClearRememberedUsername}
          onResetPasswordWithPhone={handleResetPasswordWithPhone}
          onUnlockSuccess={handleUnlockSuccess}
        />
        {toastBanner}
      </>
    );
  }

  const willAutoSyncSoon =
    isOnline &&
    cloudSyncMeta.autoBackupEnabled &&
    Boolean(cloudSyncMeta.linkedEmail) &&
    cloudSyncMeta.hasPendingCloudSync &&
    !autoSyncError &&
    (!needsGoogleAuth || !silentAuthAttempted);

  const showUploadErrorBanner =
    isOnline &&
    cloudSyncMeta.autoBackupEnabled &&
    Boolean(cloudSyncMeta.linkedEmail) &&
    cloudSyncMeta.hasPendingCloudSync &&
    Boolean(autoSyncError) &&
    !isAutoSyncing;

  const showReconnectSyncBanner =
    isOnline &&
    cloudSyncMeta.autoBackupEnabled &&
    Boolean(cloudSyncMeta.linkedEmail) &&
    cloudSyncMeta.hasPendingCloudSync &&
    !autoSyncError &&
    needsGoogleAuth &&
    silentAuthAttempted &&
    !isAutoSyncing;

  const showUploadSuccessBanner =
    isOnline &&
    recentSyncSuccess &&
    !isAutoSyncing &&
    !autoSyncError &&
    !cloudSyncMeta.hasPendingCloudSync;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <TopNav
        businessName={businessName}
        activeView={activeView}
        lang={lang}
        onSelectView={handleSelectView}
        onOpenAddCustomer={handleOpenNewCustomer}
        onLockApp={appLock.enabled ? () => setIsUnlocked(false) : undefined}
      />

      {(!isOnline ||
        isAutoSyncing ||
        willAutoSyncSoon ||
        showUploadErrorBanner ||
        showReconnectSyncBanner ||
        showUploadSuccessBanner) && (
        <div
          className={`border-b px-4 sm:px-6 lg:px-8 py-2 text-xs font-medium ${
            !isOnline
              ? 'bg-amber-50 dark:bg-amber-950/70 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
              : showUploadErrorBanner
                ? 'bg-red-50 dark:bg-red-950/70 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200'
                : showUploadSuccessBanner
                  ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                  : 'bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800 text-teal-900 dark:text-teal-200'
          }`}
        >
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            {!isOnline ? (
              <div className="flex items-center gap-2">
                <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.pwaCloud.offlinePill}</span>
              </div>
            ) : isAutoSyncing || willAutoSyncSoon ? (
              <div className="flex items-center gap-2 min-w-0">
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {t.pwaCloud.syncingBannerTitle(cloudSyncMeta.linkedEmail)}
                </span>
              </div>
            ) : showUploadErrorBanner ? (
              <>
                <div className="flex items-center gap-2 min-w-0">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {t.pwaCloud.uploadErrorBannerTitle(autoSyncError || t.toasts.driveUploadError)}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {autoSyncErrorUrl && (
                    <a
                      href={autoSyncErrorUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-red-300 dark:border-red-700 text-red-800 dark:text-red-200 hover:bg-red-100 dark:hover:bg-red-900/50 text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      {t.pwaCloud.enableDriveApiBtn}
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleRetryAutoUpload()}
                    disabled={isGoogleSigningIn || isAutoSyncing}
                    className="px-3 py-1 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    {t.pwaCloud.retryUploadBtn}
                  </button>
                </div>
              </>
            ) : showUploadSuccessBanner ? (
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {t.pwaCloud.uploadSuccessBannerTitle(cloudSyncMeta.linkedEmail)}
                </span>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 min-w-0">
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {t.pwaCloud.reconnectBannerTitle(cloudSyncMeta.linkedEmail)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleReconnectAndUpload()}
                  disabled={isGoogleSigningIn || isAutoSyncing}
                  className="px-3 py-1 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  {isGoogleSigningIn || isAutoSyncing
                    ? t.pwaCloud.syncingPill
                    : t.pwaCloud.reconnectBannerBtn}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
        {!selectedCustomer && (
          <MobileViewTabs
            activeView={activeView}
            lang={lang}
            onSelectView={handleSelectView}
          />
        )}

        {selectedCustomer ? (
          <CustomerDetail
            customer={selectedCustomer}
            transactions={selectedCustomerTransactions}
            lang={lang}
            onBack={() => setSelectedCustomerId(null)}
            onAddTransaction={(type) => setTxModalState({ open: true, type })}
            onDeleteTransaction={handleRequestDeleteTransaction}
            onEditCustomer={() => {
              setEditingCustomer(selectedCustomer);
              setCustomerModalOpen(true);
            }}
            onDeleteCustomer={() => handleRequestDeleteCustomer(selectedCustomer)}
            onDownloadStatementPdf={handleDownloadCustomerPdf}
            isGeneratingPdf={isGeneratingPdf}
            onDownloadStatementJpg={handleDownloadCustomerJpg}
            isGeneratingJpg={isGeneratingJpg}
          />
        ) : activeView === 'dashboard' ? (
          <CustomerList
            customers={filteredCustomers}
            totalCustomerCount={customers.length}
            searchQuery={searchQuery}
            lang={lang}
            onSearchChange={setSearchQuery}
            onSelectCustomer={(id) => setSelectedCustomerId(id)}
            onAddCustomer={handleOpenNewCustomer}
            onLoadSampleData={handleLoadSampleData}
            onDownloadPdf={handleDownloadAllPdf}
            isGeneratingPdf={isGeneratingPdf}
            onDownloadJpg={handleDownloadAllJpg}
            isGeneratingJpg={isGeneratingJpg}
          />
        ) : activeView === 'transactions' ? (
          <AllTransactionsView
            customers={customers}
            transactions={transactions}
            lang={lang}
            onSelectCustomer={(id) => setSelectedCustomerId(id)}
            onDeleteTransaction={handleRequestDeleteTransaction}
          />
        ) : (
          <BackupReportsView
            businessName={businessName}
            businessPhone={businessPhone}
            businessAddress={businessAddress}
            onUpdateBusinessInfo={handleUpdateBusinessInfo}
            summary={summary}
            totalTransactions={transactions.length}
            lang={lang}
            languageOptions={languageOptions}
            onChangeLanguage={handleChangeLanguage}
            onAddLanguageOption={handleAddLanguageOption}
            onUpdateLanguageOption={handleUpdateLanguageOption}
            onDeleteLanguageOption={handleDeleteLanguageOption}
            theme={theme}
            onChangeTheme={handleChangeTheme}
            onDownloadPdf={handleDownloadAllPdf}
            isGeneratingPdf={isGeneratingPdf}
            onDownloadJpg={handleDownloadAllJpg}
            isGeneratingJpg={isGeneratingJpg}
            onExportJson={handleExportJson}
            onTriggerImportJson={handleTriggerImportJson}
            onClearAllData={handleClearAllData}
            needsGoogleAuth={needsGoogleAuth}
            googleUser={googleUser}
            isGoogleSigningIn={isGoogleSigningIn}
            isUploadingDrive={isUploadingDrive}
            lastDriveUpload={lastDriveUpload}
            onGoogleSignIn={() => void handleGoogleSignIn()}
            onGoogleSignOut={handleGoogleSignOut}
            onUploadReportToDrive={handleRequestUploadToDrive}
            isOnline={isOnline}
            cloudSyncMeta={cloudSyncMeta}
            isAutoSyncing={isAutoSyncing}
            isRestoringFromDrive={isRestoringFromDrive}
            onToggleAutoBackup={handleToggleAutoBackup}
            onManualSyncToDrive={() => void handleRequestManualSyncToDrive()}
            onManualRestoreFromDrive={() => void handleRequestManualRestoreFromDrive()}
            appLock={appLock}
            onEnableAppLock={handleEnableAppLock}
            onDisableAppLock={handleDisableAppLock}
            onLockApp={() => setIsUnlocked(false)}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-4 px-4 sm:px-6 lg:px-8 mt-auto transition-colors">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            {displayBusinessName} · {t.footer.tagline}
          </span>
          <span>{t.footer.storageNote}</span>
        </div>
      </footer>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleFileChange}
      />

      <GmailOnboardingModal
        isOpen={gmailOnboardingOpen}
        lang={lang}
        isSigningIn={isGoogleSigningIn}
        isOnline={isOnline}
        onConnectGmail={(enableAuto) => void handleGoogleSignIn(enableAuto)}
        onSkipOffline={() => {
          setGmailOnboardingOpen(false);
          setCloudSyncMeta((prev) => ({ ...prev, onboardingDismissed: true }));
        }}
      />

      <CustomerModal
        isOpen={customerModalOpen}
        editingCustomer={editingCustomer}
        lang={lang}
        onClose={() => {
          setCustomerModalOpen(false);
          setEditingCustomer(null);
        }}
        onSave={handleSaveCustomer}
      />

      <TransactionModal
        isOpen={txModalState.open}
        type={txModalState.type}
        customerName={selectedCustomer?.name ?? ''}
        customerPhone={selectedCustomer?.phone ?? ''}
        businessName={businessName}
        currentBalance={selectedCustomer?.balance ?? 0}
        lang={lang}
        onClose={() => setTxModalState((prev) => ({ ...prev, open: false }))}
        onSave={handleSaveTransaction}
        onDownloadReceiptJpg={handleDownloadTransactionReceiptJpg}
        isGeneratingJpg={isGeneratingJpg}
      />

      <ConfirmModal
        isOpen={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        danger={confirmState?.danger ?? true}
        lang={lang}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />

      {toastBanner}
    </div>
  );
}
