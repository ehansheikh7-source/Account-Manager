import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Globe, Search, X } from 'lucide-react';
import { AppLanguage, LanguageOption } from '../types/ledger';
import { ALL_COUNTRIES, CountryLanguageEntry, countryCodeToFlag, isBengaliLanguage } from '../utils/countries';
import { formatDigits } from '../utils/formatters';
import { getT } from '../utils/i18n';

interface CountryLanguageModalProps {
  isOpen: boolean;
  mode: 'add' | 'edit';
  editingOption: LanguageOption | null;
  existingOptions: LanguageOption[];
  activeLang: AppLanguage;
  onClose: () => void;
  onSelectCountry: (entry: CountryLanguageEntry) => void;
}

export function CountryLanguageModal({
  isOpen,
  mode,
  editingOption,
  existingOptions,
  activeLang,
  onClose,
  onSelectCountry,
}: CountryLanguageModalProps) {
  const allT = getT(activeLang);
  const t = allT.reports;
  const tModal = allT.modals;
  const isBn = isBengaliLanguage(activeLang);

  const [query, setQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_COUNTRIES;
    return ALL_COUNTRIES.filter(
      (c) =>
        c.countryName.toLowerCase().includes(q) ||
        c.countryNameBn.toLowerCase().includes(q) ||
        c.nativeName.toLowerCase().includes(q) ||
        c.englishLangName.toLowerCase().includes(q) ||
        c.countryCode.toLowerCase().includes(q) ||
        c.langCode.toLowerCase().includes(q)
    );
  }, [query]);

  const existingIds = useMemo(
    () => new Set(existingOptions.map((o) => o.id)),
    [existingOptions]
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 dark:bg-black/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="country-language-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4" aria-hidden="true" />
              </span>
              <h2
                id="country-language-modal-title"
                className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate"
              >
                {mode === 'edit' ? t.countryPickerTitleEdit : t.countryPickerTitleAdd}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
              {t.countryPickerSubtitle}
            </p>
            {mode === 'edit' && editingOption && (
              <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>{editingOption.flag}</span>
                <span>
                  {editingOption.nativeName} · {editingOption.countryName}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tModal.closeAria}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-2">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.countrySearchPlaceholder}
              className="w-full min-h-[42px] pl-10 pr-9 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {t.countryCountLabel(formatDigits(filteredCountries.length, activeLang))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {filteredCountries.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              {t.countryEmptyTitle}
            </div>
          ) : (
            filteredCountries.map((entry) => {
              const optionId =
                entry.countryCode === 'BD' && entry.langCode === 'bn'
                  ? 'bn'
                  : `${entry.langCode}-${entry.countryCode}`;
              const isCurrentEditing = editingOption?.id === optionId;
              const isAlreadyAdded = existingIds.has(optionId);
              const isActive = activeLang === optionId;

              return (
                <button
                  key={`${entry.countryCode}-${entry.langCode}`}
                  type="button"
                  onClick={() => onSelectCountry(entry)}
                  className={`w-full px-5 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    isCurrentEditing || isActive
                      ? 'bg-teal-50/80 dark:bg-teal-950/50'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-2xl leading-none shrink-0" aria-hidden="true">
                      {countryCodeToFlag(entry.countryCode)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {isBn
                          ? `${entry.countryNameBn} (${entry.countryName})`
                          : entry.countryName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {entry.nativeName} · {entry.englishLangName}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {(isCurrentEditing || isActive || isAlreadyAdded) && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-teal-100 dark:bg-teal-900/70 text-teal-800 dark:text-teal-200">
                        <Check className="w-3 h-3" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
