import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AppLanguage, Customer, Transaction, TransactionType } from '../types/ledger';
import { resolveLocale } from '../utils/countries';
import { formatDate, formatDateTime, formatDigits, formatTaka } from '../utils/formatters';
import { getT } from '../utils/i18n';

interface AllTransactionsViewProps {
  customers: Customer[];
  transactions: Transaction[];
  lang: AppLanguage;
  onSelectCustomer: (customerId: string) => void;
  onDeleteTransaction: (tx: Transaction) => void;
}

function toLocalDateKey(dateInput: Date | string): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatMonthTitle(year: number, monthIndex: number, lang: AppLanguage): string {
  const d = new Date(year, monthIndex, 1);
  const locale = resolveLocale(lang);
  try {
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(d);
  } catch {
    return `${year}-${monthIndex + 1}`;
  }
}

export function AllTransactionsView({
  customers,
  transactions,
  lang,
  onSelectCustomer,
  onDeleteTransaction,
}: AllTransactionsViewProps) {
  const t = getT(lang).allTransactions;
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [calendarOpen, setCalendarOpen] = useState(false);

  const now = useMemo(() => new Date(), []);
  const todayKey = toLocalDateKey(now);
  const [viewYear, setViewYear] = useState<number>(now.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(now.getMonth());

  const calendarContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!calendarOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        calendarContainerRef.current &&
        !calendarContainerRef.current.contains(e.target as Node)
      ) {
        setCalendarOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCalendarOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [calendarOpen]);

  const customerMap = useMemo(() => {
    const map = new Map<string, Customer>();
    for (const c of customers) map.set(c.id, c);
    return map;
  }, [customers]);

  const txDatesSet = useMemo(() => {
    const set = new Set<string>();
    for (const tx of transactions) {
      const key = toLocalDateKey(tx.createdAt);
      if (key) set.add(key);
    }
    return set;
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...transactions]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (selectedDate && toLocalDateKey(tx.createdAt) !== selectedDate) return false;
        if (!q) return true;
        const cust = customerMap.get(tx.customerId);
        const nameMatch = cust?.name.toLowerCase().includes(q);
        const noteMatch = tx.note.toLowerCase().includes(q);
        return Boolean(nameMatch || noteMatch);
      });
  }, [transactions, typeFilter, selectedDate, search, customerMap]);

  const selectedDateTotals = useMemo(() => {
    if (!selectedDate) return { due: 0, payment: 0 };
    let due = 0;
    let payment = 0;
    for (const tx of filtered) {
      if (tx.type === 'due') due += tx.amount;
      else payment += tx.amount;
    }
    return { due, payment };
  }, [filtered, selectedDate]);

  const selectedDateDisplay = useMemo(() => {
    if (!selectedDate) return '';
    return formatDate(`${selectedDate}T12:00:00`, lang);
  }, [selectedDate, lang]);

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number; key: string } | null> = [];

    for (let i = 0; i < firstDayOfMonth; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(
        2,
        '0'
      )}`;
      cells.push({ day, key });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handleToggleCalendar = () => {
    if (!calendarOpen && selectedDate) {
      const [y, m] = selectedDate.split('-').map(Number);
      if (y && m) {
        setViewYear(y);
        setViewMonth(m - 1);
      }
    }
    setCalendarOpen((prev) => !prev);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectCalendarDay = (dateKey: string) => {
    setSelectedDate(dateKey);
    setCalendarOpen(false);
  };

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-visible">
      <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t.title}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.subtitle(formatDigits(transactions.length, lang))}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
            {[
              { id: 'all' as const, label: t.filterAll },
              { id: 'due' as const, label: t.filterDue },
              { id: 'payment' as const, label: t.filterPayment },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  typeFilter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search + Top Calendar Date Selector */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full min-h-[44px] pl-10 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div
            ref={calendarContainerRef}
            className="relative flex items-center gap-1.5 w-full sm:w-auto shrink-0"
          >
            <button
              type="button"
              onClick={handleToggleCalendar}
              aria-expanded={calendarOpen}
              className={`flex-1 sm:flex-initial min-h-[44px] px-3.5 py-2 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                selectedDate
                  ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-300 dark:border-teal-700 hover:bg-teal-100 dark:hover:bg-teal-900/60'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/70'
              }`}
            >
              <CalendarIcon className="w-4 h-4 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <span>{selectedDate ? selectedDateDisplay : t.calendarBtnAll}</span>
            </button>

            {selectedDate && (
              <button
                type="button"
                onClick={() => setSelectedDate('')}
                aria-label={t.calendarClearAria}
                title={t.calendarClearAria}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 hover:border-red-200 dark:hover:border-red-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {calendarOpen && (
              <div
                role="dialog"
                aria-label={t.calendarBtnAll}
                className="absolute left-0 sm:left-auto sm:right-0 top-[calc(100%+8px)] z-40 w-full min-w-[290px] sm:w-[320px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-3.5 space-y-3"
              >
                {/* Month / Year Header */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    aria-label={t.calendarPrevMonthAria}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {formatMonthTitle(viewYear, viewMonth, lang)}
                  </div>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    aria-label={t.calendarNextMonthAria}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Weekday Headers */}
                <div className="grid grid-cols-7 gap-1 text-center">
                  {t.weekdaysShort.map((dayName) => (
                    <div
                      key={dayName}
                      className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 py-1"
                    >
                      {dayName}
                    </div>
                  ))}
                </div>

                {/* Calendar Days Grid */}
                <div className="grid grid-cols-7 gap-1">
                  {calendarDays.map((cell, idx) => {
                    if (!cell) {
                      return <div key={`empty-${idx}`} className="h-9" />;
                    }
                    const isSelected = selectedDate === cell.key;
                    const isToday = todayKey === cell.key;
                    const hasTx = txDatesSet.has(cell.key);

                    return (
                      <button
                        key={cell.key}
                        type="button"
                        onClick={() => handleSelectCalendarDay(cell.key)}
                        className={`relative h-9 rounded-lg text-xs font-semibold flex flex-col items-center justify-center transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-teal-700 text-white'
                            : isToday
                            ? 'bg-teal-50 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-700 hover:bg-teal-100 dark:hover:bg-teal-900/70'
                            : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="tabular-nums">{formatDigits(cell.day, lang)}</span>
                        {hasTx && (
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                              isSelected ? 'bg-white' : 'bg-teal-600 dark:bg-teal-400'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Footer Shortcuts */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="w-2 h-2 rounded-full bg-teal-600 dark:bg-teal-400 inline-block" aria-hidden="true" />
                    <span>{t.calendarLegendHasTx}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSelectCalendarDay(todayKey)}
                      className="px-2.5 py-1 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-md transition-colors cursor-pointer"
                    >
                      {t.calendarTodayBtn}
                    </button>
                    {selectedDate && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDate('');
                          setCalendarOpen(false);
                        }}
                        className="px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors cursor-pointer"
                      >
                        {t.calendarAllDatesBtn}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Selected Date Summary Strip */}
        {selectedDate && (
          <div className="px-3.5 py-2.5 rounded-lg bg-teal-50/70 dark:bg-teal-950/50 border border-teal-100 dark:border-teal-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-teal-900 dark:text-teal-200">
              {t.dateSummaryLabel(selectedDateDisplay, formatDigits(filtered.length, lang))}
            </span>
            <div className="flex flex-wrap items-center gap-3 font-bold tabular-nums">
              <span className="text-red-600 dark:text-red-400">
                {t.dateTotalDue} {formatTaka(selectedDateTotals.due, { lang })}
              </span>
              <span className="text-emerald-700 dark:text-emerald-400">
                {t.dateTotalPaid} {formatTaka(selectedDateTotals.payment, { lang })}
              </span>
            </div>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {selectedDate ? t.calendarEmptyDateTitle(selectedDateDisplay) : t.emptyTitle}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {selectedDate ? t.calendarEmptyDateDesc : t.emptyDesc}
          </p>
          {selectedDate && (
            <button
              type="button"
              onClick={() => setSelectedDate('')}
              className="mt-4 min-h-[40px] px-4 py-2 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-lg transition-colors cursor-pointer"
            >
              {t.calendarAllDatesBtn}
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-b-xl overflow-hidden">
          {filtered.map((tx) => {
            const cust = customerMap.get(tx.customerId);
            const isDue = tx.type === 'due';
            return (
              <div
                key={tx.id}
                className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isDue
                        ? 'bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400'
                        : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {isDue ? (
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <ArrowDownLeft className="w-4 h-4" aria-hidden="true" />
                    )}
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <button
                        type="button"
                        onClick={() => cust && onSelectCustomer(cust.id)}
                        className="text-sm font-bold text-slate-900 dark:text-slate-100 hover:text-teal-700 dark:hover:text-teal-400 hover:underline underline-offset-2 cursor-pointer text-left"
                      >
                        {cust?.name || t.unknownCustomer}
                      </button>
                      <span className="text-xs text-slate-400 dark:text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          isDue
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {isDue ? t.dueBadge : t.paymentBadge}
                      </span>
                      <span className="text-xs text-slate-400 dark:text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatDateTime(tx.createdAt, lang)}
                      </span>
                    </div>
                    {tx.note && (
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                        {tx.note}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-sm sm:text-base font-bold tabular-nums ${
                      isDue
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {isDue ? '+' : '-'} {formatTaka(tx.amount, { lang })}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteTransaction(tx)}
                    aria-label={t.deleteTxAria}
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
    </section>
  );
}
