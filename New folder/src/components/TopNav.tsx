import { Lock, UserPlus } from 'lucide-react';
import { AppLanguage, AppView } from '../types/ledger';
import { getDisplayBusinessName, getT } from '../utils/i18n';
import { PWAInstallButton } from './PWAInstallButton';

interface TopNavProps {
  businessName: string;
  activeView: AppView;
  lang: AppLanguage;
  onSelectView: (view: AppView) => void;
  onOpenAddCustomer: () => void;
  onLockApp?: () => void;
}

export function TopNav({
  businessName,
  activeView,
  lang,
  onSelectView,
  onOpenAddCustomer,
  onLockApp,
}: TopNavProps) {
  const allT = getT(lang);
  const t = allT.nav;
  const lockLabel = allT.appLock.lockNowBtn;
  const displayBiz = getDisplayBusinessName(businessName, lang);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'dashboard', label: t.dashboard },
    { id: 'transactions', label: t.transactions },
    { id: 'reports', label: t.reports },
  ];

  return (
    <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
        <button
          type="button"
          onClick={() => onSelectView('dashboard')}
          className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-md px-1 -ml-1"
        >
          {displayBiz}
        </button>

        <nav className="hidden md:flex items-center gap-7" aria-label={t.mainMenuAria}>
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-md px-1 ${
                  isActive
                    ? 'text-slate-900 dark:text-white font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-1 -bottom-[17px] h-0.5 bg-teal-700 dark:bg-teal-400 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0 flex items-center gap-2">
          <PWAInstallButton lang={lang} variant="compact" />
          {onLockApp && (
            <button
              type="button"
              onClick={onLockApp}
              aria-label={lockLabel}
              title={lockLabel}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{lockLabel}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAddCustomer}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 sm:px-4 py-2 text-sm font-semibold text-white bg-slate-900 dark:bg-teal-700 hover:bg-slate-800 dark:hover:bg-teal-600 active:scale-[0.98] rounded-lg transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-slate-900 dark:focus-visible:ring-teal-500 cursor-pointer"
          >
            <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.newCustomer}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function MobileViewTabs({
  activeView,
  lang,
  onSelectView,
}: {
  activeView: AppView;
  lang: AppLanguage;
  onSelectView: (view: AppView) => void;
}) {
  const t = getT(lang).nav;
  const navItems: { id: AppView; label: string }[] = [
    { id: 'dashboard', label: t.dashboard },
    { id: 'transactions', label: t.transactions },
    { id: 'reports', label: t.reports },
  ];

  return (
    <div className="md:hidden mb-4">
      <div
        className="grid grid-cols-3 gap-1 p-1 bg-slate-200/75 dark:bg-slate-800/80 rounded-xl"
        role="tablist"
        aria-label={t.mobileMenuAria}
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectView(item.id)}
              className={`min-h-[40px] px-2 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap truncate ${
                isActive
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
