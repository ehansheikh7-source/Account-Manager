import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  ImageDown,
  MapPin,
  Pencil,
  Phone,
  PlusCircle,
  Trash2,
} from 'lucide-react';
import { AppLanguage, CustomerWithStats, Transaction, TransactionType } from '../types/ledger';
import { formatDateTime, formatDigits, formatTaka, sanitizePhoneHref } from '../utils/formatters';
import { getT } from '../utils/i18n';
import { isSafeImageDataUrl } from '../utils/image';

interface CustomerDetailProps {
  customer: CustomerWithStats;
  transactions: Transaction[];
  lang: AppLanguage;
  onBack: () => void;
  onAddTransaction: (type: TransactionType) => void;
  onDeleteTransaction: (tx: Transaction) => void;
  onEditCustomer: () => void;
  onDeleteCustomer: () => void;
  onDownloadStatementPdf: () => void;
  isGeneratingPdf: boolean;
  onDownloadStatementJpg: () => void;
  isGeneratingJpg: boolean;
}

export function CustomerDetail({
  customer,
  transactions,
  lang,
  onBack,
  onAddTransaction,
  onDeleteTransaction,
  onEditCustomer,
  onDeleteCustomer,
  onDownloadStatementPdf,
  isGeneratingPdf,
  onDownloadStatementJpg,
  isGeneratingJpg,
}: CustomerDetailProps) {
  const t = getT(lang).customerDetail;
  const isDue = customer.balance > 0;
  const isAdvance = customer.balance < 0;

  const balanceColor = isDue
    ? 'text-red-600 dark:text-red-400'
    : isAdvance
    ? 'text-emerald-700 dark:text-emerald-400'
    : 'text-slate-900 dark:text-slate-100';

  const balanceTitle = isAdvance ? t.totalAdvanceTitle : t.totalDueTitle;

  return (
    <div className="space-y-5">
      {/* Breadcrumb / Back Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 py-2 -ml-3 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.backToAll}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onDownloadStatementPdf}
            disabled={isGeneratingPdf || isGeneratingJpg}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{isGeneratingPdf ? t.generating : t.customerPdf}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadStatementJpg}
            disabled={isGeneratingPdf || isGeneratingJpg}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <ImageDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{isGeneratingJpg ? t.generatingJpg : t.downloadJpg}</span>
          </button>

          <button
            type="button"
            onClick={onEditCustomer}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.edit}</span>
          </button>

          <button
            type="button"
            onClick={onDeleteCustomer}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/60 hover:border-red-200 dark:hover:border-red-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.delete}</span>
          </button>
        </div>
      </div>

      {/* Customer Identity Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {isSafeImageDataUrl(customer.photo) ? (
            <img
              src={customer.photo}
              alt={customer.name}
              className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-slate-900 dark:bg-teal-700 text-white font-bold text-base flex items-center justify-center shrink-0">
              {customer.name.slice(0, 1)}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 truncate">
              {customer.name}
            </h1>
            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-mono mt-0.5">
              {customer.phone || t.noPhone}
            </div>
            {customer.address && (
              <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span className="break-words">{customer.address}</span>
              </div>
            )}
          </div>
        </div>

        {customer.phone && (
          <a
            href={sanitizePhoneHref(customer.phone)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.callNow}</span>
          </a>
        )}
      </div>

      {/* 1. Transaction History (Top) */}
      <section
        aria-label={t.ledgerAria}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
      >
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{t.ledgerTitle}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.ledgerCount(formatDigits(transactions.length, lang))}
            </p>
          </div>
        </div>

        {transactions.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{t.noTxTitle}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.noTxDesc}</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {transactions.map((tx) => {
              const isTxDue = tx.type === 'due';
              return (
                <div
                  key={tx.id}
                  className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isTxDue
                          ? 'bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400'
                          : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {isTxDue ? (
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ArrowDownLeft className="w-4 h-4" aria-hidden="true" />
                      )}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span
                          className={`text-sm font-semibold ${
                            isTxDue
                              ? 'text-red-700 dark:text-red-400'
                              : 'text-emerald-800 dark:text-emerald-400'
                          }`}
                        >
                          {isTxDue ? t.txDueLabel : t.txPaymentLabel}
                        </span>
                        <span className="text-xs text-slate-400 dark:text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          {formatDateTime(tx.createdAt, lang)}
                        </span>
                      </div>
                      {tx.note && (
                        <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5 break-words">{tx.note}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div
                      className={`text-sm sm:text-base font-bold tabular-nums text-right ${
                        isTxDue
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {isTxDue ? '+' : '-'} {formatTaka(tx.amount, { lang })}
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteTransaction(tx)}
                      aria-label={t.deleteTxAria}
                      title={t.deleteTxAria}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 2. Total Due Summary Directly Underneath Transaction List */}
        <div className="px-4 sm:px-6 py-4 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <span className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-200">
            {balanceTitle}
          </span>
          <span className={`text-xl sm:text-2xl font-bold tabular-nums ${balanceColor}`}>
            {formatTaka(Math.abs(customer.balance), { lang })}
          </span>
        </div>
      </section>

      {/* 3. Action Buttons Below Ledger & Total Due */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onAddTransaction('due')}
          className="min-h-[50px] px-5 py-3 inline-flex items-center justify-center gap-2 text-sm sm:text-base font-semibold text-white bg-red-600 hover:bg-red-700 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap cursor-pointer"
        >
          <PlusCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.addDueBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => onAddTransaction('payment')}
          className="min-h-[50px] px-5 py-3 inline-flex items-center justify-center gap-2 text-sm sm:text-base font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap cursor-pointer"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.addPaymentBtn}</span>
        </button>
      </div>
    </div>
  );
}
