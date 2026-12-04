import {
  ChevronRight,
  FileText,
  ImageDown,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AppLanguage, CustomerWithStats } from '../types/ledger';
import { formatDigits, formatTaka } from '../utils/formatters';
import { getT } from '../utils/i18n';
import { isSafeImageDataUrl } from '../utils/image';

interface CustomerListProps {
  customers: CustomerWithStats[];
  totalCustomerCount: number;
  searchQuery: string;
  lang: AppLanguage;
  onSearchChange: (q: string) => void;
  onSelectCustomer: (customerId: string) => void;
  onAddCustomer: () => void;
  onLoadSampleData: () => void;
  onDownloadPdf: () => void;
  isGeneratingPdf: boolean;
  onDownloadJpg: () => void;
  isGeneratingJpg: boolean;
}

export function CustomerList({
  customers,
  totalCustomerCount,
  searchQuery,
  lang,
  onSearchChange,
  onSelectCustomer,
  onAddCustomer,
  onLoadSampleData,
  onDownloadPdf,
  isGeneratingPdf,
  onDownloadJpg,
  isGeneratingJpg,
}: CustomerListProps) {
  const t = getT(lang).customerList;

  return (
    <section
      aria-label={t.ariaLabel}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
    >
      <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">{t.title}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.subtitle(formatDigits(totalCustomerCount, lang))}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={onDownloadPdf}
              disabled={isGeneratingPdf || isGeneratingJpg || totalCustomerCount === 0}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isGeneratingPdf ? t.generatingPdf : t.downloadPdf}</span>
            </button>

            <button
              type="button"
              onClick={onDownloadJpg}
              disabled={isGeneratingPdf || isGeneratingJpg || totalCustomerCount === 0}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 disabled:border-slate-200 dark:disabled:border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <ImageDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isGeneratingJpg ? t.generatingJpg : t.downloadJpg}</span>
            </button>
          </div>
        </div>

        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchAria}
            className="w-full min-h-[44px] pl-10 pr-9 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label={t.clearSearchAria}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {totalCustomerCount === 0 ? (
        <div className="px-6 py-14 text-center max-w-md mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center mx-auto mb-4">
            <Users className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{t.emptyTitle}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">{t.emptyDesc}</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
            <button
              type="button"
              onClick={onAddCustomer}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 dark:bg-teal-700 hover:bg-slate-800 dark:hover:bg-teal-600 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.addFirstCustomer}</span>
            </button>
            <button
              type="button"
              onClick={onLoadSampleData}
              className="w-full sm:w-auto inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.loadSample}
            </button>
          </div>
        </div>
      ) : customers.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{t.noResultsTitle}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.noResultsDesc}</p>
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="mt-4 min-h-[40px] px-4 py-2 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-lg transition-colors cursor-pointer"
          >
            {t.resetSearch}
          </button>
        </div>
      ) : (
        <div>
          <div className="px-4 sm:px-6 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>{t.colName}</span>
            <span className="pr-6">{t.colDue}</span>
          </div>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {customers.map((customer) => {
              const isDue = customer.balance > 0;
              const isAdvance = customer.balance < 0;
              const amountColor = isDue
                ? 'text-red-600 dark:text-red-400'
                : isAdvance
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-700 dark:text-slate-300';
              const amountLabel = isDue
                ? t.statusDue
                : isAdvance
                ? t.statusAdvance
                : t.statusSettled;

              return (
                <li key={customer.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCustomer(customer.id)}
                    className="w-full min-h-[60px] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100 dark:active:bg-slate-800 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {isSafeImageDataUrl(customer.photo) ? (
                        <img
                          src={customer.photo}
                          alt={customer.name}
                          className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-sm flex items-center justify-center shrink-0 group-hover:bg-teal-50 dark:group-hover:bg-teal-950/60 group-hover:text-teal-800 dark:group-hover:text-teal-300 transition-colors">
                          {customer.name.slice(0, 1)}
                        </div>
                      )}
                      <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors truncate">
                        {customer.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right">
                        <div className={`text-sm sm:text-base font-bold tabular-nums ${amountColor}`}>
                          {formatTaka(Math.abs(customer.balance), { lang })}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">{amountLabel}</div>
                      </div>
                      <ChevronRight
                        className="w-4 h-4 text-slate-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
