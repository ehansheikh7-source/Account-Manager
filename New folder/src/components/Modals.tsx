import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ImageDown,
  MessageSquare,
  Plus,
  PlusCircle,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { AppLanguage, Customer, TransactionType } from '../types/ledger';
import {
  buildSmsHref,
  formatDateTime,
  formatDigits,
  formatTaka,
  normalizeDigits,
} from '../utils/formatters';
import { getDisplayBusinessName, getT } from '../utils/i18n';
import { compressCustomerPhoto, isSafeImageDataUrl } from '../utils/image';

function parseAdditionExpression(raw: string): {
  valid: boolean;
  total: number;
  parts: number[];
  hasPlus: boolean;
} {
  const normalized = normalizeDigits(raw).replace(/,/g, '').trim();
  if (!normalized) {
    return { valid: false, total: 0, parts: [], hasPlus: false };
  }
  const hasPlus = normalized.includes('+');
  if (!/^[0-9.+\s]+$/.test(normalized)) {
    return { valid: false, total: 0, parts: [], hasPlus };
  }

  const rawSegments = normalized.split('+').map((s) => s.trim());
  const trimmedSegments =
    rawSegments.length > 1 && rawSegments[rawSegments.length - 1] === ''
      ? rawSegments.slice(0, -1)
      : rawSegments;

  if (trimmedSegments.length === 0) {
    return { valid: false, total: 0, parts: [], hasPlus };
  }

  const parts: number[] = [];
  for (const seg of trimmedSegments) {
    if (!seg || !/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(seg)) {
      return { valid: false, total: 0, parts: [], hasPlus };
    }
    const val = Number(seg);
    if (!Number.isFinite(val) || val < 0) {
      return { valid: false, total: 0, parts: [], hasPlus };
    }
    parts.push(val);
  }

  const total = Math.round(parts.reduce((acc, n) => acc + n, 0) * 100) / 100;
  return {
    valid: total > 0,
    total,
    parts,
    hasPlus,
  };
}

interface CustomerModalProps {
  isOpen: boolean;
  editingCustomer?: Customer | null;
  lang: AppLanguage;
  onClose: () => void;
  onSave: (data: { name: string; phone: string; address: string; photo?: string }) => void;
}

export function CustomerModal({
  isOpen,
  editingCustomer,
  lang,
  onClose,
  onSave,
}: CustomerModalProps) {
  const t = getT(lang).modals;
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [error, setError] = useState('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setName(editingCustomer?.name ?? '');
      setPhone(editingCustomer?.phone ?? '');
      setAddress(editingCustomer?.address ?? '');
      setPhoto(isSafeImageDataUrl(editingCustomer?.photo) ? editingCustomer?.photo : undefined);
      setIsProcessingPhoto(false);
      setError('');
    }
  }, [isOpen, editingCustomer]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setIsProcessingPhoto(true);
    try {
      const compressed = await compressCustomerPhoto(file);
      setPhoto(compressed);
    } catch {
      setError(t.customerPhotoError);
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedPhone = normalizeDigits(phone.trim());
    const trimmedAddress = address.trim();
    if (!trimmedName) {
      setError(t.customerNameError);
      return;
    }
    onSave({ name: trimmedName, phone: trimmedPhone, address: trimmedAddress, photo });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-modal-title"
    >
      <div
        className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-3" />
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 id="customer-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {editingCustomer ? t.editCustomerTitle : t.newCustomerTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeAria}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="customer-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t.customerNameLabel} <span className="text-red-600 dark:text-red-400">*</span>
            </label>
            <input
              id="customer-name"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder={t.customerNamePlaceholder}
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
            />
          </div>

          <div>
            <label htmlFor="customer-phone" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t.customerPhoneLabel}
            </label>
            <input
              id="customer-phone"
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t.customerPhonePlaceholder}
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-mono focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
            />
          </div>

          <div>
            <label htmlFor="customer-address" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t.customerAddressLabel}
            </label>
            <input
              id="customer-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t.customerAddressPlaceholder}
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t.customerPhotoLabel}
            </span>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoChange}
            />
            <div className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                disabled={isProcessingPhoto}
                className="w-14 h-14 rounded-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 flex items-center justify-center overflow-hidden shrink-0 hover:border-teal-600 transition-colors cursor-pointer"
                aria-label={photo ? t.customerPhotoChange : t.customerPhotoSelect}
              >
                {photo ? (
                  <img src={photo} alt={name || t.customerPhotoLabel} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-6 h-6 text-slate-400" aria-hidden="true" />
                )}
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  disabled={isProcessingPhoto}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {isProcessingPhoto
                      ? t.customerPhotoProcessing
                      : photo
                        ? t.customerPhotoChange
                        : t.customerPhotoSelect}
                  </span>
                </button>

                {photo && (
                  <button
                    type="button"
                    onClick={() => setPhoto(undefined)}
                    className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-red-950/60 border border-slate-200 dark:border-slate-700 hover:border-red-200 dark:hover:border-red-800 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.customerPhotoRemove}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={isProcessingPhoto}
              className="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-slate-900 dark:bg-teal-700 hover:bg-slate-800 dark:hover:bg-teal-600 disabled:bg-slate-400 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {editingCustomer ? t.updateBtn : t.saveBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface TransactionModalProps {
  isOpen: boolean;
  type: TransactionType;
  customerName: string;
  customerPhone?: string;
  businessName?: string;
  currentBalance: number;
  lang: AppLanguage;
  onClose: () => void;
  onSave: (data: { type: TransactionType; amount: number; note: string }) => void;
  onDownloadReceiptJpg?: (data: {
    type: TransactionType;
    amount: number;
    note: string;
    newBalance: number;
  }) => Promise<void>;
  isGeneratingJpg?: boolean;
}

export function TransactionModal({
  isOpen,
  type,
  customerName,
  customerPhone = '',
  businessName = 'হিসাব খাতা',
  currentBalance,
  lang,
  onClose,
  onSave,
  onDownloadReceiptJpg,
  isGeneratingJpg = false,
}: TransactionModalProps) {
  const t = getT(lang).modals;
  const displayBiz = getDisplayBusinessName(businessName, lang);
  const [amountInput, setAmountInput] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [step, setStep] = useState<'form' | 'confirm'>('form');
  const amountInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setAmountInput('');
      setNote('');
      setError('');
      setStep('form');
    }
  }, [isOpen, type]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isDue = type === 'due';
  const parsedExpression = parseAdditionExpression(amountInput);
  const isValidAmount = parsedExpression.valid;
  const roundedAmount = parsedExpression.total;
  const projectedBalance = isValidAmount
    ? isDue
      ? currentBalance + roundedAmount
      : currentBalance - roundedAmount
    : currentBalance;

  const handleAppendPlus = () => {
    setAmountInput((prev) => {
      const trimmedRight = prev.replace(/\s+$/, '');
      if (!trimmedRight || trimmedRight.endsWith('+')) {
        return prev;
      }
      return `${trimmedRight} + `;
    });
    if (error) setError('');
    window.requestAnimationFrame(() => {
      const el = amountInputRef.current;
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidAmount) {
      setError(t.txAmountError);
      return;
    }
    setStep('confirm');
  };

  const handleFinalConfirm = () => {
    onSave({
      type,
      amount: roundedAmount,
      note: note.trim(),
    });
    onClose();
  };

  if (step === 'confirm') {
    const isProjectedDue = projectedBalance > 0;
    const isProjectedAdvance = projectedBalance < 0;
    const projectedBalanceLabel = isProjectedDue
      ? t.statusDue
      : isProjectedAdvance
      ? t.statusAdvance
      : t.statusSettled;
    const projectedBalanceColor = isProjectedDue
      ? 'text-red-600 dark:text-red-400'
      : isProjectedAdvance
      ? 'text-emerald-700 dark:text-emerald-400'
      : 'text-slate-900 dark:text-slate-100';
    const nowText = formatDateTime(new Date().toISOString(), lang);

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/75 backdrop-blur-xs p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-confirm-title"
      >
        <div
          className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className={`px-5 py-4 border-b text-center ${
              isDue
                ? 'bg-red-50/80 dark:bg-red-950/50 border-red-100 dark:border-red-900/60'
                : 'bg-emerald-50/80 dark:bg-emerald-950/50 border-emerald-100 dark:border-emerald-900/60'
            }`}
          >
            <div
              className={`w-11 h-11 rounded-full mx-auto flex items-center justify-center mb-2 ${
                isDue
                  ? 'bg-red-100 dark:bg-red-900/60 text-red-600 dark:text-red-400'
                  : 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {isDue ? (
                <PlusCircle className="w-6 h-6" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              )}
            </div>
            <h2 id="tx-confirm-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
              {customerName}
            </h2>
            <p
              className={`text-xs font-semibold mt-0.5 ${
                isDue ? 'text-red-700 dark:text-red-400' : 'text-emerald-800 dark:text-emerald-400'
              }`}
            >
              {isDue ? t.txSummaryDueTitle : t.txSummaryPaymentTitle}
            </p>
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
              {nowText}
            </p>
          </div>

          <div className="p-5 space-y-3.5">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  {isDue ? t.txGivenDue : t.txReceivedPayment}
                </span>
                <span
                  className={`text-lg font-bold tabular-nums ${
                    isDue ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {formatTaka(roundedAmount, { lang })}
                </span>
              </div>
              {parsedExpression.parts.length > 1 && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 text-right tabular-nums">
                  {parsedExpression.parts.map((p) => formatDigits(p, lang)).join(' + ')} ={' '}
                  {formatTaka(roundedAmount, { lang })}
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">{t.totalBalance}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{projectedBalanceLabel}</div>
              </div>
              <span className={`text-xl font-bold tabular-nums ${projectedBalanceColor}`}>
                {formatTaka(Math.abs(projectedBalance), { lang })}
              </span>
            </div>

            {note.trim() && (
              <div className="text-xs text-slate-600 dark:text-slate-400 px-1">
                {t.noteLabel}{' '}
                <span className="font-medium text-slate-800 dark:text-slate-200">{note.trim()}</span>
              </div>
            )}

            {(() => {
              const notePart = note.trim() ? t.smsNotePart(note.trim()) : '';
              const balanceText = `${formatTaka(Math.abs(projectedBalance), { lang })} (${projectedBalanceLabel})`;
              const formattedAmount = formatTaka(roundedAmount, { lang });
              const smsText = isDue
                ? t.smsDueBody(displayBiz, customerName, formattedAmount, notePart, balanceText, nowText)
                : t.smsPaymentBody(displayBiz, customerName, formattedAmount, notePart, balanceText, nowText);
              const smsHref = buildSmsHref(customerPhone, smsText);

              return (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {onDownloadReceiptJpg && (
                      <button
                        type="button"
                        disabled={isGeneratingJpg}
                        onClick={() =>
                          onDownloadReceiptJpg({
                            type,
                            amount: roundedAmount,
                            note: note.trim(),
                            newBalance: projectedBalance,
                          })
                        }
                        className="w-full min-h-[44px] px-3.5 py-2.5 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <ImageDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{isGeneratingJpg ? t.generatingJpg : t.downloadJpg}</span>
                      </button>
                    )}

                    {smsHref ? (
                      <a
                        href={smsHref}
                        className="w-full min-h-[44px] px-3.5 py-2.5 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-xl transition-colors whitespace-nowrap"
                      >
                        <MessageSquare className="w-4 h-4 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                        <span>{t.sendSms}</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled
                        title={t.needPhoneForSmsTitle}
                        className="w-full min-h-[44px] px-3.5 py-2.5 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-slate-400 dark:text-slate-600 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl whitespace-nowrap cursor-not-allowed"
                      >
                        <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{t.sendSms}</span>
                      </button>
                    )}
                  </div>
                  {!smsHref && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                      {t.needPhoneForSmsHint}
                    </p>
                  )}
                </div>
              );
            })()}

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setStep('form')}
                className="min-h-[46px] px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.editBtn}
              </button>
              <button
                type="button"
                autoFocus
                onClick={handleFinalConfirm}
                className={`flex-1 min-h-[46px] px-5 py-2.5 text-sm font-bold text-white rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                  isDue
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {t.okBtn}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div
        className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-3" />
        <div
          className={`flex items-center justify-between px-5 py-4 border-b ${
            isDue
              ? 'bg-red-50/70 dark:bg-red-950/40 border-red-100 dark:border-red-900/60'
              : 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-100 dark:border-emerald-900/60'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {isDue ? (
              <PlusCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            )}
            <div>
              <h2
                id="tx-modal-title"
                className={`text-base font-bold ${
                  isDue ? 'text-red-700 dark:text-red-400' : 'text-emerald-800 dark:text-emerald-400'
                }`}
              >
                {isDue ? t.txDueTitle : t.txPaymentTitle}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">{customerName}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeAria}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="tx-amount" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {t.txAmountLabel} <span className="text-red-600 dark:text-red-400">*</span>
              </label>
              {!isDue && currentBalance > 0 && (
                <button
                  type="button"
                  onClick={() => setAmountInput(String(currentBalance))}
                  className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 underline underline-offset-2 cursor-pointer"
                >
                  {t.fillFullDue(formatTaka(currentBalance, { lang }))}
                </button>
              )}
            </div>
            <div className="flex items-stretch gap-2">
              <input
                ref={amountInputRef}
                id="tx-amount"
                type="text"
                inputMode="decimal"
                autoFocus
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  if (error) setError('');
                }}
                placeholder="0"
                className={`flex-1 min-w-0 min-h-[48px] px-4 py-2.5 text-xl font-bold tabular-nums bg-white dark:bg-slate-800 border rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 ${
                  isDue
                    ? 'border-slate-300 dark:border-slate-700 focus:ring-red-600 focus:border-red-600'
                    : 'border-slate-300 dark:border-slate-700 focus:ring-emerald-600 focus:border-emerald-600'
                }`}
              />
              <button
                type="button"
                onClick={handleAppendPlus}
                disabled={!parsedExpression.valid || amountInput.trimEnd().endsWith('+')}
                aria-label={t.txPlusBtnAria}
                title={t.txPlusBtnAria}
                className={`min-h-[48px] min-w-[52px] px-3.5 inline-flex items-center justify-center rounded-lg border font-bold text-lg transition-colors shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isDue
                    ? 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/60'
                    : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                }`}
              >
                <Plus className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {parsedExpression.hasPlus && parsedExpression.valid ? (
              <div className="mt-2 px-3 py-2 rounded-lg bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-teal-800 dark:text-teal-300">
                  {t.txLiveSumLabel(formatDigits(parsedExpression.parts.length, lang))}
                </span>
                <span className="text-sm font-bold text-teal-900 dark:text-teal-200 tabular-nums">
                  {formatTaka(parsedExpression.total, { lang })}
                </span>
              </div>
            ) : (
              <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                {t.txPlusHint}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="tx-note" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t.txNoteLabel}
            </label>
            <input
              id="tx-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={isDue ? t.txDueNotePlaceholder : t.txPaymentNotePlaceholder}
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className={`min-h-[44px] px-6 py-2 text-sm font-bold text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                isDue
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {t.okBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  lang: AppLanguage;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel,
  danger = true,
  lang,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const t = getT(lang).modals;

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs p-0 sm:p-4"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        className="w-full sm:max-w-sm bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <span
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
              danger
                ? 'bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400'
                : 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400'
            }`}
          >
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <h3 id="confirm-modal-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
              {title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">{message}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 mt-5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onCancel();
            }}
            className={`min-h-[44px] px-4 py-2 text-sm font-semibold text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              danger
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-slate-900 dark:bg-teal-700 hover:bg-slate-800 dark:hover:bg-teal-600'
            }`}
          >
            {confirmLabel || t.defaultConfirmBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
