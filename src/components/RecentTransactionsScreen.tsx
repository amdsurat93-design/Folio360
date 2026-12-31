import React, {useEffect, useMemo, useRef, useState} from 'react';
import {ArrowLeft, Check, Search, Trash2, X} from 'lucide-react';
import {TransactionType, VoucherGroup} from '../types/accounting';
import {
  formatDateMedium,
  formatINR,
  fromDateInputValue,
  getEndOfDayMillis,
  getStartOfDayMillis,
  toDateInputValue,
} from '../utils/currency';
import {FinacleMenuCommand, MenuShortcutBar} from './MenuShortcutBar';

type DatePreset = 'all' | 'today' | 'month' | 'last30' | 'custom';

interface RecentTransactionsScreenProps {
  vouchers: VoucherGroup[];
  menuCommands: FinacleMenuCommand[];
  onUnknownMenuCode: (code: string) => void;
  onBack: () => void;
  onEditVoucher: (voucherGroupId: string) => void;
  onDeleteVouchers: (voucherGroupIds: string[]) => void;
  onAddTransaction: () => void;
  statusBanner?: React.ReactNode;
}

const DATE_PRESETS: Array<{key: DatePreset; label: string}> = [
  {key: 'all', label: 'All Dates'},
  {key: 'today', label: 'Today'},
  {key: 'month', label: 'This Month'},
  {key: 'last30', label: 'Last 30 Days'},
  {key: 'custom', label: 'Custom Range'},
];

const INITIAL_BATCH = 40;
const BATCH_STEP = 40;

export const RecentTransactionsScreen: React.FC<RecentTransactionsScreenProps> = ({
  vouchers,
  menuCommands,
  onUnknownMenuCode,
  onBack,
  onEditVoucher,
  onDeleteVouchers,
  onAddTransaction,
  statusBanner,
}) => {
  const [query, setQuery] = useState('');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [customFrom, setCustomFrom] = useState(() =>
    toDateInputValue(Date.now() - 30 * 24 * 60 * 60 * 1000)
  );
  const [customTo, setCustomTo] = useState(() => toDateInputValue(Date.now()));
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);
  const [confirmBatchOpen, setConfirmBatchOpen] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = new Date();
    const todayStart = getStartOfDayMillis(now.getTime());
    const todayEnd = getEndOfDayMillis(now.getTime());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).getTime();
    const last30Start = todayStart - 29 * 24 * 60 * 60 * 1000;
    const customFromMillis = getStartOfDayMillis(fromDateInputValue(customFrom));
    const customToMillis = getEndOfDayMillis(fromDateInputValue(customTo));

    return vouchers.filter((v) => {
      if (datePreset === 'today') {
        if (v.dateMillis < todayStart || v.dateMillis > todayEnd) return false;
      } else if (datePreset === 'month') {
        if (v.dateMillis < monthStart) return false;
      } else if (datePreset === 'last30') {
        if (v.dateMillis < last30Start) return false;
      } else if (datePreset === 'custom') {
        if (v.dateMillis < customFromMillis || v.dateMillis > customToMillis) return false;
      }

      if (!q) return true;
      if (v.combinedNarration.toLowerCase().includes(q)) return true;
      if (v.entries.some((e) => e.accountName.toLowerCase().includes(q))) return true;
      if (v.entries.some((e) => e.narration.toLowerCase().includes(q))) return true;
      if (v.entries.some((e) => e.type.toLowerCase().includes(q))) return true;
      return false;
    });
  }, [vouchers, query, datePreset, customFrom, customTo]);

  useEffect(() => {
    setVisibleCount(INITIAL_BATCH);
  }, [query, datePreset, customFrom, customTo]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || visibleCount >= filtered.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + BATCH_STEP, filtered.length));
        }
      },
      {rootMargin: '250px'}
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [filtered.length, visibleCount]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((v) => selectedIds.has(v.voucherGroupId));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((v) => v.voucherGroupId)));
    }
  };

  const visibleVouchers = filtered.slice(0, visibleCount);
  const selectedCount = selectedIds.size;

  return (
    <div className="min-h-full flex flex-col bg-[#F1F1EE]">
      {/* Classic Finacle Navy Header */}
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
              Recent Transactions
            </h1>
          </div>

          <div className="hidden md:flex flex-1 justify-center px-2">
            <MenuShortcutBar commands={menuCommands} onUnknownCode={onUnknownMenuCode} />
          </div>

          <button
            type="button"
            onClick={onAddTransaction}
            className="inline-flex items-center px-3 py-1.5 rounded-[2px] bg-[#163B5C] hover:bg-[#102A43] text-white border border-white/25 text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Add Tx</span>
          </button>
        </div>

        <div className="md:hidden px-3 pb-2.5">
          <MenuShortcutBar
            commands={menuCommands}
            compact
            onUnknownCode={onUnknownMenuCode}
          />
        </div>
      </header>

      {/* Finacle Sub-Header Strip */}
      <div className="classic-2005-subbar">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded-[2px] bg-white border border-[#D1D5DB] text-[#374151]">
              Pfti
            </span>
            <span className="text-[13px] font-bold text-[#111827]">
              Transaction Inquiry
            </span>
          </div>
          <span className="text-[12px] font-semibold text-[#4B5563] tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'voucher' : 'vouchers'}
          </span>
        </div>
      </div>

      {statusBanner && (
        <div className="bg-[#F1F1EE] border-b border-[#D1D5DB]">
          <div className="max-w-7xl mx-auto px-3 sm:px-5 py-1">{statusBanner}</div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-5 pt-3.5 pb-12">
        {/* Compact Finacle Criteria Filter Box */}
        <section className="rounded-[2px] border border-[#D1D5DB] bg-white p-3 mb-3 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#4B5563] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              className="w-full h-9 pl-9 pr-9 rounded-[2px] bg-[#FAFAFA] border border-[#D1D5DB] text-[13px] text-[#111827] placeholder:text-[#64748B] focus:outline-none focus:bg-white focus:border-[#374151] focus:ring-1 focus:ring-[#374151]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="p-1.5 absolute right-1 top-1/2 -translate-y-1/2 text-[#4B5563] hover:text-[#111827] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {DATE_PRESETS.map((preset) => {
              const active = datePreset === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => setDatePreset(preset.key)}
                  className={`px-3 py-1 rounded-[2px] border text-[12px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1F2937] border-[#374151] text-white'
                      : 'bg-white border-[#D1D5DB] text-[#111827] hover:bg-[#F3F4F6]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {datePreset === 'custom' && (
            <div className="pt-2 border-t border-[#E5E7EB] flex flex-wrap items-end gap-2.5">
              <label className="flex-1 min-w-[140px]">
                <span className="block text-[11px] font-bold text-[#4B5563] mb-1">From Date</span>
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-[2px] bg-white border border-[#D1D5DB] text-[12.5px] text-[#111827] focus:outline-none focus:border-[#374151]"
                />
              </label>
              <label className="flex-1 min-w-[140px]">
                <span className="block text-[11px] font-bold text-[#4B5563] mb-1">To Date</span>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-[2px] bg-white border border-[#D1D5DB] text-[12.5px] text-[#111827] focus:outline-none focus:border-[#374151]"
                />
              </label>
            </div>
          )}
        </section>

        {/* Selection Toolbar */}
        {filtered.length > 0 && (
          <div className="mb-2 flex items-center justify-between gap-2 flex-wrap px-0.5">
            <button
              type="button"
              onClick={toggleSelectAll}
              className="inline-flex items-center gap-2 text-[12.5px] font-bold text-[#111827] hover:text-[#111827] cursor-pointer py-1"
            >
              <span
                className={`w-4 h-4 rounded-[2px] border flex items-center justify-center transition-colors ${
                  allFilteredSelected
                    ? 'bg-[#1F2937] border-[#374151] text-white'
                    : 'bg-white border-[#64748B]'
                }`}
              >
                {allFilteredSelected && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span>{selectedCount > 0 ? `${selectedCount} selected` : 'Select All'}</span>
            </button>

            {selectedCount > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="px-2.5 py-1 rounded-[2px] border border-[#D1D5DB] bg-white text-[12px] font-semibold text-[#4B5563] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmBatchOpen(true)}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-[2px] bg-[#A61B1B] hover:bg-[#931e18] text-white text-[12px] font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete ({selectedCount})
                </button>
              </div>
            )}
          </div>
        )}

        {/* Voucher Records */}
        {filtered.length === 0 ? (
          <div className="border border-[#D1D5DB] rounded-[2px] bg-white p-8 text-left">
            <h3 className="text-[15px] font-bold text-[#111827]">No matching transactions</h3>
          </div>
        ) : (
          <div className="space-y-2">
            {visibleVouchers.map((voucher) => {
              const checked = selectedIds.has(voucher.voucherGroupId);
              return (
                <article
                  key={voucher.voucherGroupId}
                  className={`rounded-[2px] border bg-white transition-colors ${
                    checked ? 'border-[#374151] bg-[#F3F4F6]' : 'border-[#D1D5DB] hover:border-[#374151]'
                  }`}
                >
                  <div className="flex items-start gap-2.5 p-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelect(voucher.voucherGroupId);
                      }}
                      aria-label={`Select voucher dated ${formatDateMedium(voucher.dateMillis)}`}
                      aria-pressed={checked}
                      className="mt-0.5 p-1 -m-1 cursor-pointer shrink-0 min-w-[28px] min-h-[28px] flex items-center justify-center"
                    >
                      <span
                        className={`w-4 h-4 rounded-[2px] border flex items-center justify-center transition-colors ${
                          checked
                            ? 'bg-[#1F2937] border-[#374151] text-white'
                            : 'bg-white border-[#64748B]'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </button>

                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onEditVoucher(voucher.voucherGroupId)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onEditVoucher(voucher.voucherGroupId);
                        }
                      }}
                      className="flex-1 min-w-0 cursor-pointer focus-visible:outline-none"
                    >
                      <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#E5E7EB]">
                        <div className="min-w-0">
                          <span className="text-[11px] font-bold text-[#111827] tabular-nums">
                            {formatDateMedium(voucher.dateMillis)}
                          </span>
                          <p className="text-[13px] font-semibold text-[#111827] leading-snug mt-0.5">
                            {voucher.combinedNarration || 'Voucher Entry'}
                          </p>
                        </div>
                        <span className="text-[14.5px] font-normal text-black tabular-nums whitespace-nowrap shrink-0">
                          {formatINR(voucher.totalAmountPaise)}
                        </span>
                      </div>

                      <div className="mt-1.5 space-y-1">
                        {voucher.entries.map((line) => {
                          const isDebit = line.type === TransactionType.Debit;
                          return (
                            <div
                              key={line.id}
                              className="flex items-baseline justify-between gap-2 text-[12.5px]"
                            >
                              <div className="min-w-0 flex items-baseline gap-2">
                                <span className="font-mono font-normal text-[10.5px] shrink-0 w-5 text-black">
                                  {isDebit ? 'Dr' : 'Cr'}
                                </span>
                                <span className="font-medium text-[#111827] truncate">
                                  {line.accountName}
                                </span>
                              </div>
                              <span className="tabular-nums font-normal text-black whitespace-nowrap shrink-0">
                                {formatINR(line.amountPaise)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}

            {visibleCount < filtered.length && (
              <div ref={sentinelRef} className="py-4 text-left text-[12px] text-[#4B5563]">
                Loading more vouchers ({visibleCount} of {filtered.length})…
              </div>
            )}
          </div>
        )}
      </main>

      {confirmBatchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 p-4 animate-fade-in"
          onClick={() => setConfirmBatchOpen(false)}
        >
          <div
            className="classic-2005-modal w-full max-w-sm rounded-[2px] bg-white border border-[#D1D5DB] overflow-hidden animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-white text-[#111827] border-b border-[#E5E7EB]">
              <h3 className="text-[15px] font-bold">
                Delete {selectedCount} {selectedCount === 1 ? 'voucher' : 'vouchers'}?
              </h3>
            </div>
            <div className="p-4">
              <p className="text-[13px] text-[#4B5563] leading-relaxed">
                This will permanently remove all debit and credit lines inside the selected vouchers so your Trial Balance stays balanced.
              </p>
              <div className="mt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmBatchOpen(false)}
                  className="px-3.5 py-2 rounded-[2px] border border-[#D1D5DB] text-[13px] font-semibold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteVouchers(Array.from(selectedIds));
                    setSelectedIds(new Set());
                    setConfirmBatchOpen(false);
                  }}
                  className="px-3.5 py-2 rounded-[2px] bg-[#A61B1B] hover:bg-[#931e18] text-white text-[13px] font-bold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
