import {
  AppLanguage,
  AppTheme,
  CloudSyncMeta,
  Customer,
  CustomerWithStats,
  LanguageOption,
  LedgerBackup,
  LedgerSummary,
  Transaction,
} from '../types/ledger';
import {
  DEFAULT_ENGLISH_OPTION,
  DEFAULT_LANGUAGE_OPTIONS,
  isBengaliLanguage,
} from './countries';
import { isSafeImageDataUrl } from './image';

const STORAGE_KEYS = {
  customers: 'hisab_khata_customers_v1',
  transactions: 'hisab_khata_transactions_v1',
  businessName: 'hisab_khata_business_name_v1',
  businessPhone: 'hisab_khata_business_phone_v1',
  businessAddress: 'hisab_khata_business_address_v1',
  language: 'hisab_khata_lang_v2',
  languageOptions: 'hisab_khata_language_options_v1',
  theme: 'hisab_khata_theme_v1',
  cloudSyncMeta: 'hisab_khata_cloud_sync_v1',
} as const;

export const DEFAULT_BUSINESS_NAME = 'হিসাব খাতা';

export function loadLanguageOptions(): LanguageOption[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.languageOptions);
    if (!raw) return DEFAULT_LANGUAGE_OPTIONS.map((opt) => ({ ...opt }));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return DEFAULT_LANGUAGE_OPTIONS.map((opt) => ({ ...opt }));
    }

    const customOptions: LanguageOption[] = [];
    const seen = new Set<string>(['en']);
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const opt = item as Partial<LanguageOption>;
      if (
        typeof opt.id !== 'string' ||
        !opt.id.trim() ||
        opt.id === 'en' ||
        seen.has(opt.id) ||
        typeof opt.langCode !== 'string' ||
        typeof opt.nativeName !== 'string'
      ) {
        continue;
      }
      seen.add(opt.id);
      customOptions.push({
        id: opt.id,
        langCode: opt.langCode,
        locale: typeof opt.locale === 'string' && opt.locale ? opt.locale : opt.id,
        countryCode: typeof opt.countryCode === 'string' ? opt.countryCode : '',
        countryName: typeof opt.countryName === 'string' ? opt.countryName : opt.nativeName,
        countryNameBn: typeof opt.countryNameBn === 'string' ? opt.countryNameBn : undefined,
        nativeName: opt.nativeName,
        englishLangName:
          typeof opt.englishLangName === 'string' ? opt.englishLangName : opt.nativeName,
        flag: typeof opt.flag === 'string' ? opt.flag : '🌐',
        dir: opt.dir === 'rtl' ? 'rtl' : 'ltr',
        locked: false,
      });
    }

    return [{ ...DEFAULT_ENGLISH_OPTION }, ...customOptions];
  } catch {
    return DEFAULT_LANGUAGE_OPTIONS.map((opt) => ({ ...opt }));
  }
}

export function saveLanguageOptions(options: LanguageOption[]): void {
  try {
    const sanitized = [
      { ...DEFAULT_ENGLISH_OPTION },
      ...options
        .filter((opt) => opt.id !== 'en')
        .map((opt) => ({ ...opt, locked: false })),
    ];
    localStorage.setItem(STORAGE_KEYS.languageOptions, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

export function loadLanguage(): AppLanguage {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.language);
    if (!raw || !raw.trim()) return 'en';
    const options = loadLanguageOptions();
    return options.some((opt) => opt.id === raw) ? raw : 'en';
  } catch {
    return 'en';
  }
}

export function saveLanguage(lang: AppLanguage): void {
  try {
    localStorage.setItem(STORAGE_KEYS.language, lang || 'en');
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

export function loadTheme(): AppTheme {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.theme);
    return raw === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: AppTheme): void {
  try {
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

export const DEFAULT_CLOUD_SYNC_META: CloudSyncMeta = {
  linkedEmail: '',
  autoBackupEnabled: false,
  lastCloudBackupAt: null,
  cloudBackupFileId: null,
  hasPendingCloudSync: false,
  onboardingDismissed: false,
};

export function loadCloudSyncMeta(): CloudSyncMeta {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.cloudSyncMeta);
    if (!raw) return { ...DEFAULT_CLOUD_SYNC_META };
    const parsed = JSON.parse(raw) as Partial<CloudSyncMeta>;
    return {
      linkedEmail: typeof parsed.linkedEmail === 'string' ? parsed.linkedEmail : '',
      autoBackupEnabled: Boolean(parsed.autoBackupEnabled),
      lastCloudBackupAt: typeof parsed.lastCloudBackupAt === 'string' ? parsed.lastCloudBackupAt : null,
      cloudBackupFileId: typeof parsed.cloudBackupFileId === 'string' ? parsed.cloudBackupFileId : null,
      hasPendingCloudSync: Boolean(parsed.hasPendingCloudSync),
      onboardingDismissed: Boolean(parsed.onboardingDismissed),
    };
  } catch {
    return { ...DEFAULT_CLOUD_SYNC_META };
  }
}

export function saveCloudSyncMeta(meta: CloudSyncMeta): void {
  try {
    localStorage.setItem(STORAGE_KEYS.cloudSyncMeta, JSON.stringify(meta));
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

export function loadCustomers(): Customer[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.customers);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomers(customers: Customer[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify(customers));
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

export function loadTransactions(): Transaction[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.transactions);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTransactions(transactions: Transaction[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

export function loadBusinessName(): string {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.businessName);
    return raw && raw.trim() ? raw.trim() : DEFAULT_BUSINESS_NAME;
  } catch {
    return DEFAULT_BUSINESS_NAME;
  }
}

export function saveBusinessName(name: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.businessName, name.trim() || DEFAULT_BUSINESS_NAME);
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

export function loadBusinessPhone(): string {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.businessPhone);
    return raw ? raw.trim() : '';
  } catch {
    return '';
  }
}

export function saveBusinessPhone(phone: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.businessPhone, phone.trim());
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

export function loadBusinessAddress(): string {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.businessAddress);
    return raw ? raw.trim() : '';
  } catch {
    return '';
  }
}

export function saveBusinessAddress(address: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.businessAddress, address.trim());
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

export function computeCustomersWithStats(
  customers: Customer[],
  transactions: Transaction[]
): CustomerWithStats[] {
  const statsMap = new Map<
    string,
    { totalDue: number; totalPaid: number; count: number; lastAt: string | null }
  >();

  for (const tx of transactions) {
    const entry = statsMap.get(tx.customerId) ?? {
      totalDue: 0,
      totalPaid: 0,
      count: 0,
      lastAt: null,
    };
    if (tx.type === 'due') {
      entry.totalDue += tx.amount;
    } else {
      entry.totalPaid += tx.amount;
    }
    entry.count += 1;
    if (!entry.lastAt || new Date(tx.createdAt).getTime() > new Date(entry.lastAt).getTime()) {
      entry.lastAt = tx.createdAt;
    }
    statsMap.set(tx.customerId, entry);
  }

  return customers.map((customer) => {
    const stat = statsMap.get(customer.id);
    const totalDue = stat?.totalDue ?? 0;
    const totalPaid = stat?.totalPaid ?? 0;
    return {
      ...customer,
      totalDue,
      totalPaid,
      balance: totalDue - totalPaid,
      transactionCount: stat?.count ?? 0,
      lastTransactionAt: stat?.lastAt ?? null,
    };
  });
}

export function computeLedgerSummary(customersWithStats: CustomerWithStats[]): LedgerSummary {
  let totalDue = 0;
  let totalPaid = 0;
  let dueCustomerCount = 0;

  for (const c of customersWithStats) {
    totalDue += c.totalDue;
    totalPaid += c.totalPaid;
    if (c.balance > 0) {
      dueCustomerCount += 1;
    }
  }

  return {
    totalDue,
    totalPaid,
    netBalance: totalDue - totalPaid,
    customerCount: customersWithStats.length,
    dueCustomerCount,
  };
}

export function buildBackupPayload(
  businessName: string,
  customers: Customer[],
  transactions: Transaction[],
  businessPhone = '',
  businessAddress = ''
): LedgerBackup {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    businessName,
    businessPhone: businessPhone.trim(),
    businessAddress: businessAddress.trim(),
    customers,
    transactions,
  };
}

export function downloadJsonBackup(backup: LedgerBackup): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const datePart = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `hisab-khata-backup-${datePart}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function validateBackupJson(
  data: unknown,
  lang: AppLanguage = 'en'
): {
  valid: boolean;
  backup?: LedgerBackup;
  error?: string;
} {
  const isBn = isBengaliLanguage(lang);
  if (!data || typeof data !== 'object') {
    return {
      valid: false,
      error: isBn
        ? 'ফাইলটি সঠিক ব্যাকআপ ফরম্যাটে নেই।'
        : 'The file is not in valid backup format.',
    };
  }
  const obj = data as Record<string, unknown>;
  if (!Array.isArray(obj.customers) || !Array.isArray(obj.transactions)) {
    return {
      valid: false,
      error: isBn
        ? 'ফাইলে কাস্টমার বা লেনদেনের তালিকা পাওয়া যায়নি।'
        : 'Customer or transaction lists were not found in the file.',
    };
  }

  const customers: Customer[] = [];
  const customerIds = new Set<string>();

  for (const rawCustomer of obj.customers) {
    if (!rawCustomer || typeof rawCustomer !== 'object') continue;
    const c = rawCustomer as Record<string, unknown>;
    if (typeof c.id !== 'string' || typeof c.name !== 'string') continue;
    const cleanedCustomer: Customer = {
      id: c.id,
      name: c.name.trim(),
      phone: typeof c.phone === 'string' ? c.phone.trim() : '',
      address: typeof c.address === 'string' ? c.address.trim() : '',
      photo: isSafeImageDataUrl(c.photo) ? c.photo : undefined,
      createdAt: typeof c.createdAt === 'string' ? c.createdAt : new Date().toISOString(),
    };
    if (!cleanedCustomer.name) continue;
    customers.push(cleanedCustomer);
    customerIds.add(cleanedCustomer.id);
  }

  const transactions: Transaction[] = [];
  for (const rawTx of obj.transactions) {
    if (!rawTx || typeof rawTx !== 'object') continue;
    const t = rawTx as Record<string, unknown>;
    if (
      typeof t.id !== 'string' ||
      typeof t.customerId !== 'string' ||
      !customerIds.has(t.customerId) ||
      (t.type !== 'due' && t.type !== 'payment') ||
      typeof t.amount !== 'number' ||
      !Number.isFinite(t.amount) ||
      t.amount <= 0
    ) {
      continue;
    }
    transactions.push({
      id: t.id,
      customerId: t.customerId,
      type: t.type,
      amount: t.amount,
      note: typeof t.note === 'string' ? t.note : '',
      createdAt: typeof t.createdAt === 'string' ? t.createdAt : new Date().toISOString(),
    });
  }

  return {
    valid: true,
    backup: {
      version: typeof obj.version === 'number' ? obj.version : 1,
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
      businessName:
        typeof obj.businessName === 'string' && obj.businessName.trim()
          ? obj.businessName.trim()
          : DEFAULT_BUSINESS_NAME,
      businessPhone:
        typeof obj.businessPhone === 'string' ? obj.businessPhone.trim() : '',
      businessAddress:
        typeof obj.businessAddress === 'string' ? obj.businessAddress.trim() : '',
      customers,
      transactions,
    },
  };
}

export function createSampleDataset(): { customers: Customer[]; transactions: Transaction[] } {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

  const customers: Customer[] = [
    { id: 'cust_demo_1', name: 'মোঃ করিম উদ্দিন', phone: '01712345678', createdAt: hoursAgo(120) },
    { id: 'cust_demo_2', name: 'রাহেলা বেগম', phone: '01819876543', createdAt: hoursAgo(96) },
    { id: 'cust_demo_3', name: 'সোহেল রানা এন্টারপ্রাইজ', phone: '01911223344', createdAt: hoursAgo(72) },
    { id: 'cust_demo_4', name: 'তানভীর আহমেদ', phone: '01615556677', createdAt: hoursAgo(48) },
  ];

  const transactions: Transaction[] = [
    {
      id: 'tx_demo_1',
      customerId: 'cust_demo_1',
      type: 'due',
      amount: 4500,
      note: 'চাল ও ডালের পাইকারি বিল',
      createdAt: hoursAgo(70),
    },
    {
      id: 'tx_demo_2',
      customerId: 'cust_demo_1',
      type: 'payment',
      amount: 2000,
      note: 'নগদ জমা',
      createdAt: hoursAgo(24),
    },
    {
      id: 'tx_demo_3',
      customerId: 'cust_demo_2',
      type: 'due',
      amount: 1850,
      note: 'মাসিক বাজারের হিসাব',
      createdAt: hoursAgo(60),
    },
    {
      id: 'tx_demo_4',
      customerId: 'cust_demo_2',
      type: 'payment',
      amount: 1850,
      note: 'বিকাশে সম্পূর্ণ পরিশোধ',
      createdAt: hoursAgo(12),
    },
    {
      id: 'tx_demo_5',
      customerId: 'cust_demo_3',
      type: 'due',
      amount: 12000,
      note: 'হার্ডওয়্যার মালামাল সরবরাহ',
      createdAt: hoursAgo(40),
    },
    {
      id: 'tx_demo_6',
      customerId: 'cust_demo_3',
      type: 'payment',
      amount: 5500,
      note: 'প্রথম কিস্তি পরিশোধ',
      createdAt: hoursAgo(6),
    },
    {
      id: 'tx_demo_7',
      customerId: 'cust_demo_4',
      type: 'due',
      amount: 950,
      note: 'বকেয়া বিল',
      createdAt: hoursAgo(18),
    },
  ];

  return { customers, transactions };
}
