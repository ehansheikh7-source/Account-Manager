export type TransactionType = 'due' | 'payment';
export type AppLanguage = string;
export type AppTheme = 'light' | 'dark';

export interface LanguageOption {
  id: string;
  langCode: string;
  locale: string;
  countryCode: string;
  countryName: string;
  countryNameBn?: string;
  nativeName: string;
  englishLangName: string;
  flag: string;
  dir?: 'ltr' | 'rtl';
  locked?: boolean;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address?: string;
  photo?: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  customerId: string;
  type: TransactionType;
  amount: number;
  note: string;
  createdAt: string;
}

export interface CustomerWithStats extends Customer {
  totalDue: number;
  totalPaid: number;
  balance: number;
  transactionCount: number;
  lastTransactionAt: string | null;
}

export interface LedgerSummary {
  totalDue: number;
  totalPaid: number;
  netBalance: number;
  customerCount: number;
  dueCustomerCount: number;
}

export interface LedgerBackup {
  version: number;
  exportedAt: string;
  businessName: string;
  businessPhone?: string;
  businessAddress?: string;
  customers: Customer[];
  transactions: Transaction[];
}

export type AppView = 'dashboard' | 'transactions' | 'reports';
export type CustomerFilter = 'all' | 'due' | 'settled';
export type CustomerSort = 'recent' | 'highest_due' | 'name';

export interface AppLockConfig {
  enabled: boolean;
  username: string;
  salt: string;
  passwordHash: string;
  remembered: boolean;
  recoveryPhoneSalt: string;
  recoveryPhoneHash: string;
  recoveryPhoneHint: string;
}

export interface CloudSyncMeta {
  linkedEmail: string;
  autoBackupEnabled: boolean;
  lastCloudBackupAt: string | null;
  cloudBackupFileId: string | null;
  hasPendingCloudSync: boolean;
  onboardingDismissed: boolean;
}

