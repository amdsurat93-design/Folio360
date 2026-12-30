import React, {useState} from 'react';
import {
  Download,
  FileSpreadsheet,
  Scale,
  Share2,
  TrendingUp,
  X,
} from 'lucide-react';
import {AppScreen} from '../types/accounting';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {BrandIcon, BrandWordmark} from './BrandMark';

interface SideDrawerProps {
  open: boolean;
  activeScreen: AppScreen['name'];
  onClose: () => void;
  onNavigate: (screen: AppScreen) => void;
  onShare: () => void;
}

/**
 * Finacle CBS-styled Side Drawer Menu.
 * Explicitly does NOT include a "Home" button inside the drawer.
 */
export const SideDrawer: React.FC<SideDrawerProps> = ({
  open,
  activeScreen,
  onClose,
  onNavigate,
  onShare,
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (!open) return null;

  const items: Array<{
    key: 'trial-balance' | 'profit-loss' | 'balance-sheet';
    code: string;
    label: string;
    icon: React.ReactNode;
    screen: AppScreen;
  }> = [
    {
      key: 'trial-balance',
      code: 'Ptb',
      label: 'Trial Balance',
      icon: <Scale className="w-4 h-4" />,
      screen: {name: 'trial-balance'},
    },
    {
      key: 'profit-loss',
      code: 'Ppl',
      label: 'Profit & Loss A/c',
      icon: <TrendingUp className="w-4 h-4" />,
      screen: {name: 'profit-loss'},
    },
    {
      key: 'balance-sheet',
      code: 'Pbs',
      label: 'Balance Sheet',
      icon: <FileSpreadsheet className="w-4 h-4" />,
      screen: {name: 'balance-sheet'},
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex no-print">
      <div
        className="fixed inset-0 bg-[#111827]/40 animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className="relative z-10 w-[288px] max-w-[85vw] h-full bg-white border-r border-[#B6C2CF] flex flex-col justify-between"
        aria-label="Financial statements menu"
      >
        <div>
          {/* Finacle Navy Drawer Header */}
          <div className="px-4 py-4 bg-[#1E4E79] border-b border-[#163B5C] flex items-start justify-between gap-2">
            <div className="flex items-start gap-3">
              <BrandIcon className="w-10 h-10 shrink-0" />
              <div className="pt-0.5">
                <BrandWordmark size="md" variant="light" />
                <p className="text-[11px] text-[#B6C2CF] leading-snug mt-0.5">
                  Accounts &amp; Financial Statements
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="p-1.5 rounded-[2px] text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-3 pt-3 pb-1">
            <p className="text-[11px] font-bold text-[#475569] px-1">
              Financial Reports
            </p>
          </div>

          {/* Menu Items (NO Home item inside drawer) */}
          <nav className="px-2 pb-2 space-y-0.5">
            {items.map((item) => {
              const isActive = activeScreen === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    onNavigate(item.screen);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-[2px] text-[13px] font-semibold transition-colors cursor-pointer min-h-[42px] border ${
                    isActive
                      ? 'bg-[#E3ECF5] text-[#1E4E79] border-[#BDD3E8]'
                      : 'text-[#111827] border-transparent hover:bg-[#F1F5F9]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className={isActive ? 'text-[#1E4E79]' : 'text-[#475569]'}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-[2px] bg-[#DCE4EC] text-[#1E4E79] shrink-0">
                    {item.code}
                  </span>
                </button>
              );
            })}

            <div className="my-2.5 border-t border-[#B6C2CF]" />

            <button
              type="button"
              onClick={() => {
                onShare();
                onClose();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[2px] text-[13px] font-semibold text-[#111827] hover:bg-[#F1F5F9] transition-colors cursor-pointer min-h-[42px]"
            >
              <Share2 className="w-4 h-4 text-[#475569]" />
              <span>Share App</span>
            </button>

            {!isInstalled && (isInstallable || isIOS) && (
              <button
                type="button"
                onClick={async () => {
                  if (isInstallable) {
                    await install();
                    onClose();
                  } else {
                    setShowIOSGuide(true);
                  }
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[2px] text-[13px] font-semibold text-[#1E4E79] hover:bg-[#E3ECF5] transition-colors cursor-pointer min-h-[42px]"
              >
                <Download className="w-4 h-4 text-[#1E4E79]" />
                <span>{isInstallable ? 'Install App' : 'Install on iOS'}</span>
              </button>
            )}
          </nav>
        </div>

        <div className="px-4 py-3 bg-[#F4F6F9] border-t border-[#B6C2CF]">
          <p className="text-[11px] font-medium text-[#475569]">
            Local Offline Storage · INR (₹)
          </p>
        </div>
      </aside>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-[2px] bg-white border border-[#B6C2CF] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-[16px] font-bold text-[#1E4E79]">Install on iPhone / iPad</h3>
            <p className="mt-2 text-[13px] text-[#475569] leading-relaxed">
              1. Tap the <strong className="text-[#111827]">Share</strong> button in Safari toolbar.
              <br />
              2. Scroll down and tap <strong className="text-[#111827]">Add to Home Screen</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full rounded-[2px] bg-[#1E4E79] hover:bg-[#285F91] py-2 text-[13px] font-semibold text-white transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
