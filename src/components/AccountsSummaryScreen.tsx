import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  MoreVertical,
  Pencil,
  Trash2,
} from 'lucide-react';
import {Account, AccountSummary} from '../types/accounting';
import {AccountTypeBadge} from './AccountTypeBadge';
import {FinacleMenuCommand, MenuShortcutBar} from './MenuShortcutBar';

interface AccountsSummaryScreenProps {
  summaries: AccountSummary[];
  menuCommands: FinacleMenuCommand[];
  onUnknownMenuCode: (code: string) => void;
  onBack: () => void;
  onOpenLedger: (accountId: string) => void;
  onCreateAccount: () => void;
  onEditAccount: (account: Account) => void;
  onDeleteAccount: (account: Account) => void;
  statusBanner?: React.ReactNode;
}

const INITIAL_RENDER_BATCH = 60;
const RENDER_STEP = 60;

export const AccountsSummaryScreen: React.FC<AccountsSummaryScreenProps> = ({
  summaries,
  menuCommands,
  onUnknownMenuCode,
  onBack,
  onOpenLedger,
  onCreateAccount,
  onEditAccount,
  onDeleteAccount,
  statusBanner,
}) => {
  const [menuAccountId, setMenuAccountId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_RENDER_BATCH);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const closeMenu = () => setMenuAccountId(null);
    if (menuAccountId) {
      window.addEventListener('click', closeMenu);
      return () => window.removeEventListener('click', closeMenu);
    }
  }, [menuAccountId]);

  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node || visibleCount >= summaries.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + RENDER_STEP, summaries.length));
        }
      },
      {rootMargin: '200px'}
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [summaries.length, visibleCount]);

  const visibleSummaries = useMemo(
    () => summaries.slice(0, visibleCount),
    [summaries, visibleCount]
  );

  return (
    <div className="min-h-full flex flex-col bg-[#F1F1EE]">
      <header className="sticky top-0 z-30 bg-[#1E4E79] border-b border-[#163B5C] pt-safe">
        <div className="px-3 sm:px-5 h-13 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Home"
              className="p-2 -ml-1 rounded-[2px] text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 min-w-[38px] min-h-[38px] flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-[16px] sm:text-[17px] font-bold text-white truncate">
              Accounts Summary
            </h1>
          </div>

          <div className="hidden md:flex flex-1 justify-center px-2">
            <MenuShortcutBar commands={menuCommands} onUnknownCode={onUnknownMenuCode} />
          </div>

          <div className="hidden md:block w-8 shrink-0" aria-hidden="true" />
        </div>

        <div className="md:hidden px-3 pb-2.5">
          <MenuShortcutBar
            commands={menuCommands}
            compact
            onUnknownCode={onUnknownMenuCode}
          />
        </div>
      </header>

      <div className="classic-2005-subbar">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-1.5 flex items-center justify-between gap-2 text-[12px]">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10.5px] font-semibold px-1.5 py-0.5 rounded-[2px] bg-white border border-[#D1D5DB] text-[#374151]">
              Poa
            </span>
            <span className="font-bold text-[#111827]">Account Master Inquiry</span>
          </div>
          <span className="text-[#4B5563] tabular-nums">
            {summaries.length} {summaries.length === 1 ? 'account' : 'accounts'}
          </span>
        </div>
      </div>

      {statusBanner && (
        <div className="bg-[#F1F1EE] border-b border-[#D1D5DB]">
          <div className="max-w-7xl mx-auto px-3 sm:px-5 py-1">{statusBanner}</div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-5 pt-3.5 pb-12 space-y-2.5">
        {summaries.length === 0 ? (
          <div className="border border-[#D1D5DB] rounded-[2px] bg-white p-8 sm:p-10 text-left">
            <h3 className="text-[16px] font-bold text-[#111827]">No accounts configured</h3>
            <button
              type="button"
              onClick={onCreateAccount}
              className="mt-4 inline-flex items-center px-4 py-2 rounded-[2px] bg-[#1F2937] hover:bg-[#374151] text-white text-[13px] font-semibold transition-colors cursor-pointer"
            >
              Create Account
            </button>
          </div>
        ) : (
          <section className="rounded-[2px] border border-[#D1D5DB] bg-white overflow-visible">
            <table className="accounts-summary-table w-full table-fixed border-collapse text-left">
              <thead>
                <tr className="classic-2005-subbar text-[11px] sm:text-[11.5px] font-bold text-[#111827]">
                  <th className="w-[41%] sm:w-[48%] py-2.5 px-2 sm:px-3 border-r border-[#D1D5DB]">Account Name</th>
                  <th className="w-[21%] sm:w-[18%] py-2.5 px-1.5 sm:px-3 border-r border-[#D1D5DB]">Category</th>
                  <th className="w-[12%] sm:w-[12%] py-2.5 px-1 sm:px-3 border-r border-[#D1D5DB] text-right">Entries</th>
                  <th className="w-[26%] sm:w-[22%] py-2.5 px-1 sm:px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleSummaries.map((summary) => {
                  const {
                    account,
                    entryCount,
                  } = summary;
                  const isMenuOpen = menuAccountId === account.id;

                  return (
                    <tr
                      key={account.id}
                      onClick={() => onOpenLedger(account.id)}
                      className="odd:bg-white even:bg-[#FAFAFA] hover:bg-[#F3F4F6] border-b border-[#E5E7EB] last:border-b-0 transition-colors cursor-pointer"
                    >
                      <td className="py-2 px-2 sm:px-3 border-r border-[#E5E7EB] font-semibold text-[11.5px] sm:text-[13px] text-[#111827] break-words">
                        {account.name}
                      </td>
                      <td className="py-2 px-1.5 sm:px-3 border-r border-[#E5E7EB]">
                        <AccountTypeBadge type={account.type} />
                      </td>
                      <td className="py-2 px-1 sm:px-3 border-r border-[#E5E7EB] text-right tabular-nums text-[11px] sm:text-[12.5px] text-[#4B5563]">
                        {entryCount}
                      </td>
                      <td
                        className="py-1.5 px-1 sm:px-2 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-0.5 sm:gap-1 relative">
                          <button
                            type="button"
                            onClick={() => onOpenLedger(account.id)}
                            className="inline-flex items-center gap-0.5 sm:gap-1 px-1.5 sm:px-2 py-1 rounded-[2px] border border-[#D1D5DB] bg-white hover:border-[#374151] text-[10.5px] sm:text-[11.5px] font-bold text-[#111827] cursor-pointer whitespace-nowrap"
                          >
                            Ledger
                            <ArrowRight className="w-3 h-3" />
                          </button>

                          <button
                            type="button"
                            aria-label={`More actions for ${account.name}`}
                            onClick={() =>
                              setMenuAccountId((prev) =>
                                prev === account.id ? null : account.id
                              )
                            }
                            className="p-1.5 rounded-[2px] text-[#4B5563] hover:text-[#111827] hover:bg-[#E5E7EB] cursor-pointer"
                          >
                            <MoreVertical className="w-3.5 h-3.5" />
                          </button>

                          {isMenuOpen && (
                            <div
                              role="menu"
                              className="absolute right-0 top-8 z-30 w-40 rounded-[2px] bg-white border border-[#D1D5DB] py-1 text-left"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setMenuAccountId(null);
                                  onEditAccount(account);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-[12px] font-semibold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5 text-[#111827]" />
                                Edit Account
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setMenuAccountId(null);
                                  onDeleteAccount(account);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-[12px] font-semibold text-[#A61B1B] hover:bg-[#FCE8E8]/60 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-[#A61B1B]" />
                                Delete Account
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}

        {visibleCount < summaries.length && (
          <div ref={loadMoreRef} className="py-5 text-left text-[12px] text-[#4B5563]">
            Showing {visibleCount} of {summaries.length} accounts…
          </div>
        )}
      </main>
    </div>
  );
};
