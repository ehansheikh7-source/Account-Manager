import { ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-react';
import { AppLanguage, LedgerSummary } from '../types/ledger';
import { formatDigits, formatTaka } from '../utils/formatters';
import { getT } from '../utils/i18n';

interface SummaryCardsProps {
  summary: LedgerSummary;
  lang: AppLanguage;
}

export function SummaryCards({ summary, lang }: SummaryCardsProps) {
  const t = getT(lang).summary;
  const isNetDue = summary.netBalance > 0;
  const isNetAdvance = summary.netBalance < 0;

  const netStatusLabel = isNetDue
    ? t.netDueLabel
    : isNetAdvance
    ? t.netAdvanceLabel
    : t.netSettledLabel;

  const netAmountColor = isNetDue
    ? 'text-red-600'
    : isNetAdvance
    ? 'text-emerald-700'
    : 'text-slate-900';

  return (
    <section aria-label={t.ariaLabel} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-slate-600">{t.totalDueTitle}</span>
          <span className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </div>
        <div>
          <div className="text-2xl sm:text-3xl font-bold text-red-600 tabular-nums tracking-tight">
            {formatTaka(summary.totalDue, { lang })}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {t.totalDueSubtitle(formatDigits(summary.customerCount, lang))}
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-slate-600">{t.totalPaidTitle}</span>
          <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <ArrowDownLeft className="w-4 h-4" aria-hidden="true" />
          </span>
        </div>
        <div>
          <div className="text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums tracking-tight">
            {formatTaka(summary.totalPaid, { lang })}
          </div>
          <p className="text-xs text-slate-500 mt-1">{t.totalPaidSubtitle}</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-slate-600">{t.netBalanceTitle}</span>
          <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Wallet className="w-4 h-4" aria-hidden="true" />
          </span>
        </div>
        <div>
          <div className={`text-2xl sm:text-3xl font-bold tabular-nums tracking-tight ${netAmountColor}`}>
            {formatTaka(Math.abs(summary.netBalance), { lang })}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {t.netBalanceSubtitle(netStatusLabel, formatDigits(summary.dueCustomerCount, lang))}
          </p>
        </div>
      </div>
    </section>
  );
}
