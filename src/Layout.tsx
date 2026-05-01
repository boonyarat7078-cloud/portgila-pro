import React, { ReactNode } from 'react';
import { usePortfolioStore } from './store';

interface LayoutProps {
  children: ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onOpenAddModal: () => void;
}

export default function Layout({ children, activeTab, onTabChange, onOpenAddModal }: LayoutProps) {
  const { state, store } = usePortfolioStore();

  const handleToggleTheme = () => {
    store.toggleTheme();
    if (state.theme === 'light') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const isQuotaExhausted = state.settings.monthly_quota <= 0;

  return (
    <div className={`min-h-screen bg-gray-100 dark:bg-[#1C1C1E] text-gray-900 dark:text-white pb-24 pt-4 transition-colors duration-300`}>
      {/* ── HEADER ── */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center justify-between px-5 h-16 safe-top">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-green-500 flex items-center justify-center shadow-sm">
              <span className="text-white font-bold text-lg">P</span>
            </div>
            <div>
              <h1 className="text-[17px] font-extrabold leading-tight tracking-tight">
                พอร์ตกีฬา <span className="text-blue-500">Pro</span>
              </h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 leading-none">
                  พอร์ต {state.settings.current_portfolio}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2.5 py-1 rounded-full border border-gray-200 dark:border-gray-700">
              {new Date().toLocaleDateString('th-TH', { month: 'short', year: '2-digit' })}
            </div>
            <button
              onClick={handleToggleTheme}
              className="w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center active:scale-95 transition-transform"
            >
              {state.theme === 'light' ? '🌙' : '☀️'}
            </button>
          </div>
        </div>
      </header>

      {/* ── MAIN CONTENT ── */}
      <main className="mt-16">{children}</main>

      {/* ── FAB BUTTON ── */}
      <button
        onClick={onOpenAddModal}
        disabled={isQuotaExhausted}
        className={`fixed right-5 z-40 w-14 h-14 rounded-full flex items-center justify-center text-3xl font-thin leading-none text-white shadow-lg transition-all active:scale-90
          ${isQuotaExhausted ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-500'}`}
        style={{ bottom: 'calc(80px + env(safe-area-inset-bottom))' }}
      >
        +
      </button>

      {/* ── BOTTOM NAV ── */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/90 dark:bg-[#1C1C1E]/90 backdrop-blur-md border-t border-gray-200 dark:border-gray-800 grid grid-cols-4 h-20 safe-bottom">
        {[
          { id: 'dashboard', icon: '🏠', label: 'หน้าหลัก' },
          { id: 'stats', icon: '📊', label: 'สถิติ' },
          { id: 'history', icon: '🕒', label: 'ประวัติ' },
          { id: 'settings', icon: '⚙️', label: 'ตั้งค่า' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex flex-col items-center justify-start pt-3 gap-1 transition-all active:scale-90
              ${activeTab === tab.id ? 'text-blue-500' : 'text-gray-400 dark:text-gray-500'}`}
          >
            <span className="text-xl mb-0.5">{tab.icon}</span>
            <span className="text-[10px] font-bold">{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}