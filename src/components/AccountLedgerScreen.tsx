import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowDownUp,
  ArrowLeft,
  Download,
  MoreVertical,
  Upload,
  UploadCloud,
} from 'lucide-react';
import {
  Account,
  AccountSummary,
  ClosingBalancePayload,
  TransactionEntry,
} from '../types/accounting';
import {buildLedgerRows} from '../utils/accounting';
import {
  formatDateMedium,
  formatDateShort,
  formatINR,
  formatTimestampReadable,
} from '../utils/currency';
import {
  exportAccountClosingBalance,
  parseAndValidateClosingBalance,
} from '../utils/export';

interface AccountLedgerScreenProps {
  summary: AccountSummary;
  allEntries: TransactionEntry[];
  onBack: () => void;
  onExport: () => void;
  onEditVoucher: (voucherGroupId: string) => void;
  onUpdateAccount: (updated: Account) => void;
  onNotify: (text: string, tone: 'info' | 'success' | 'error') => void;
}

const INITIAL_LEDGER_BATCH = 80;
const LEDGER_BATCH_STEP = 80;

export const AccountLedgerScreen: React.FC<AccountLedgerScreenProps> = ({
  summary,
  allEntries,
  onBack,
  onExport,
  onEditVoucher,
  onUpdateAccount,
  onNotify,
}) => {
  const {account, currentBalancePaise, totalDebitsPaise, totalCreditsPaise} = summary;
  const [sortOrder, setSortOrder] = useState<'oldest' | 'newest'>('oldest');
  const [moreOpen, setMoreOpen] = useState(false);
  const [pendingOpeningPayload, setPendingOpeningPayload] =
    useState<ClosingBalancePayload | null>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_LEDGER_BATCH);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const close = () => setMoreOpen(false);
    if (moreOpen) {
      window.addEventListener('click', close);
      return () => window.removeEventListener('click', close);
    }
  }, [moreOpen]);

  const rows = useMemo(
    () => buildLedgerRows(account, allEntries, sortOrder),
    [account, allEntries, sortOrder]
  );

  useEffect(() => {
    setVisibleCount(INITIAL_LEDGER_BATCH);
  }, [account.id, sortOrder]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || visibleCount >= rows.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + LEDGER_BATCH_STEP, rows.length));
        }
      },
      {rootMargin: '250px'}
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [rows.length, visibleCount]);

  const handleDownloadClosingBalance = () => {
    const filename = exportAccountClosingBalance(account, currentBalancePaise);
    onNotify(`Downloaded ${filename}`, 'success');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const payload = parseAndValidateClosingBalance(text);
      setPendingOpeningPayload(payload);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to read closing balance file.',
        'error'
      );
    }
  };

  const confirmOpeningBalanceUpload = () => {
    if (!pendingOpeningPayload) return;
    onUpdateAccount({
      ...account,
      openingBalancePaise: pendingOpeningPayload.closingBalancePaise,
      openingBalanceDateMillis: Date.now(),
    });
    setPendingOpeningPayload(null);
    onNotify(
      `Opening balance updated successfully to ${formatINR(pendingOpeningPayload.closingBalancePaise)}.`,
      'success'
    );
  };

  const visibleRows = rows.slice(0, visibleCount);

  return (
    <div className="min-h-full flex flex-col bg-[#F1F1EE]">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Classic Finacle Navy Header */}
      <header className="sticky top-0 z-30 bg-[#1E4E79] border-b border-[#163B5C] pt-safe">
        <div className="px-2 sm:px-5 h-13 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="p-2 rounded-[2px] text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 min-w-[38px] min-h-[38px] flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-[16px] sm:text-[18px] font-extrabold text-[#FF4D4D] truncate leading-tight">
                {account.name}
              </h1>
              <p className="text-[11px] text-[#B6C2CF] truncate">
                Account Ledger • {account.type}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                setSortOrder((prev) => (prev === 'oldest' ? 'newest' : 'oldest'))
              }
              aria-label="Toggle sort order"
              className="px-2 h-8 rounded-[2px] bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer inline-flex items-center gap-1 text-[11.5px] font-semibold whitespace-nowrap"
            >
              <ArrowDownUp className="w-3.5 h-3.5 text-[#C5DCF2]" />
              <span className="hidden sm:inline">
                {sortOrder === 'oldest' ? 'Oldest' : 'Newest'}
              </span>
            </button>

            <button
              type="button"
              onClick={onExport}
              aria-label="Export ledger report"
              className="p-2 rounded-[2px] text-white hover:bg-white/10 transition-colors cursor-pointer min-w-[36px] min-h-[36px] flex items-center justify-center"
            >
              <Upload className="w-4 h-4" />
            </button>

            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setMoreOpen((o) => !o)}
                aria-label="More ledger options"
                className="p-2 rounded-[2px] text-white hover:bg-white/10 transition-colors cursor-pointer min-w-[36px] min-h-[36px] flex items-center justify-center"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {moreOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-10 z-30 w-58 rounded-[2px] bg-white border border-[#B6C2CF] py-1 animate-fade-in"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMoreOpen(false);
                      handleDownloadClosingBalance();
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[12.5px] font-semibold text-[#111827] hover:bg-[#E3ECF5] transition-colors cursor-pointer text-left"
                  >
                    <Download className="w-4 h-4 text-[#1E4E79] shrink-0" />
                    Download Closing Balance
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMoreOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[12.5px] font-semibold text-[#111827] hover:bg-[#E3ECF5] transition-colors cursor-pointer text-left"
                  >
                    <UploadCloud className="w-4 h-4 text-[#1E4E79] shrink-0" />
                    Upload Opening Balance
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Finacle PACLI Toolbar */}
      <div className="classic-2005-subbar">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-1.5 flex items-center justify-between gap-2 text-[12px]">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10.5px] font-semibold px-1.5 py-0.5 rounded-[2px] bg-white border border-[#D1D5DB] text-[#374151]">
              Pacli
            </span>
            <span className="font-bold text-[#111827]">Account Ledger Inquiry</span>
          </div>
          <span className="text-[#4B5563] tabular-nums">
            {summary.entryCount} {summary.entryCount === 1 ? 'record' : 'records'}
          </span>
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-2.5 sm:px-5 pt-3 pb-12 space-y-3">
        {/* Classic Finacle Account Details Strip */}
        <section className="rounded-[2px] border border-[#D1D5DB] bg-white overflow-hidden">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-[#E5E7EB]">
            <div className="p-3 border-b lg:border-b-0 border-[#E5E7EB] bg-[#FAFAFA]">
              <span className="block text-[10.5px] font-bold text-[#4B5563]">
                Current Balance
              </span>
              <span className="block text-[18px] sm:text-[21px] font-normal text-black tracking-[-0.02em] tabular-nums mt-0.5">
                {formatINR(currentBalancePaise)}
              </span>
            </div>

            <div className="p-3 border-b lg:border-b-0 border-[#E5E7EB]">
              <span className="block text-[10.5px] font-bold text-[#4B5563]">
                Opening Balance
              </span>
              <span className="block text-[14.5px] font-normal text-black tabular-nums mt-0.5">
                {formatINR(account.openingBalancePaise)}
              </span>
              {account.openingBalancePaise !== 0 && account.openingBalanceDateMillis > 0 && (
                <span className="block text-[10.5px] text-[#4B5563] mt-0.5">
                  Uploaded {formatDateShort(account.openingBalanceDateMillis)}
                </span>
              )}
            </div>

            <div className="p-3">
              <span className="block text-[10.5px] font-bold text-[#4B5563]">
                Total Debits
              </span>
              <span className="block text-[14.5px] font-normal text-black tabular-nums mt-0.5">
                {formatINR(totalDebitsPaise)}
              </span>
            </div>

            <div className="p-3">
              <span className="block text-[10.5px] font-bold text-[#4B5563]">
                Total Credits
              </span>
              <span className="block text-[14.5px] font-normal text-black tabular-nums mt-0.5">
                {formatINR(totalCreditsPaise)}
              </span>
            </div>
          </div>
        </section>

        {/* Classic Finacle 5-Column Passbook Grid Table (zero horizontal scroll) */}
        <section className="rounded-[2px] border border-[#D1D5DB] bg-white overflow-hidden">
          <div className="w-full">
            <table className="ledger-passbook-table w-full table-fixed border-collapse text-left">
              <thead>
                <tr className="classic-2005-subbar text-[10px] sm:text-[11.5px] font-bold text-[#111827]">
                  <th className="w-[22%] sm:w-[15%] py-2 px-1 sm:px-2.5 border-r border-[#D1D5DB]">Date</th>
                  <th className="w-[26%] sm:w-[34%] py-2 px-1 sm:px-2.5 border-r border-[#D1D5DB]">Particular</th>
                  <th className="w-[17%] sm:w-[17%] py-2 px-1 sm:px-2.5 border-r border-[#D1D5DB] text-right">Debit</th>
                  <th className="w-[17%] sm:w-[17%] py-2 px-1 sm:px-2.5 border-r border-[#D1D5DB] text-right">Credit</th>
                  <th className="w-[18%] sm:w-[17%] py-2 px-1 sm:px-2.5 text-right">Balance</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 px-4 text-left">
                      <p className="text-[14px] font-bold text-[#111827]">
                        No ledger entries yet
                      </p>
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row) => {
                    if (row.kind === 'opening') {
                      return (
                        <tr
                          key={row.id}
                          className="classic-2005-subbar font-bold text-[#163B5C]"
                        >
                          <td className="py-2 px-1.5 sm:px-2.5 border-r border-[#E5E7EB] text-[10px] sm:text-[12px] tabular-nums whitespace-nowrap align-top">
                            {formatDateShort(row.dateMillis)}
                          </td>
                          <td className="py-2 px-1.5 sm:px-2.5 border-r border-[#E5E7EB] text-[10.5px] sm:text-[12.5px] leading-tight align-top">
                            Opening Balance
                          </td>
                          <td className="py-2 px-1.5 sm:px-2.5 border-r border-[#E5E7EB] text-[10px] sm:text-[12.5px] text-right font-normal tabular-nums text-black align-top break-all sm:break-normal">
                            {row.debitPaise > 0 ? formatINR(row.debitPaise, {omitSymbol: true}) : ''}
                          </td>
                          <td className="py-2 px-1.5 sm:px-2.5 border-r border-[#E5E7EB] text-[10px] sm:text-[12.5px] text-right font-normal tabular-nums text-black align-top break-all sm:break-normal">
                            {row.creditPaise > 0 ? formatINR(row.creditPaise, {omitSymbol: true}) : ''}
                          </td>
                          <td className="py-2 px-1.5 sm:px-2.5 text-[10px] sm:text-[12.5px] text-right font-normal tabular-nums text-black align-top break-all sm:break-normal">
                            {formatINR(row.runningBalancePaise, {omitSymbol: true})}
                          </td>
                        </tr>
                      );
                    }

                    return (
                      <tr
                        key={row.id}
                        onClick={() => row.voucherGroupId && onEditVoucher(row.voucherGroupId)}
                        className="odd:bg-white even:bg-[#FAFAFA] hover:bg-[#F3F4F6] active:bg-[#F3F4F6]/40 border-b border-[#E5E7EB] last:border-b-0 transition-colors cursor-pointer"
                      >
                        <td className="py-2 px-1.5 sm:px-2.5 border-r border-[#E5E7EB] text-[10px] sm:text-[12px] text-[#4B5563] tabular-nums whitespace-nowrap align-top">
                          {formatDateShort(row.dateMillis)}
                        </td>
                        <td className="py-2 px-1.5 sm:px-2.5 border-r border-[#E5E7EB] text-[10.5px] sm:text-[12.5px] text-[#111827] leading-snug align-top break-words">
                          {row.particular}
                        </td>
                        <td className="py-2 px-1.5 sm:px-2.5 border-r border-[#E5E7EB] text-[10px] sm:text-[12.5px] text-right tabular-nums font-normal text-black align-top break-all sm:break-normal">
                          {row.debitPaise > 0 ? formatINR(row.debitPaise, {omitSymbol: true}) : ''}
                        </td>
                        <td className="py-2 px-1.5 sm:px-2.5 border-r border-[#E5E7EB] text-[10px] sm:text-[12.5px] text-right tabular-nums font-normal text-black align-top break-all sm:break-normal">
                          {row.creditPaise > 0 ? formatINR(row.creditPaise, {omitSymbol: true}) : ''}
                        </td>
                        <td
                          className="py-2 px-1.5 sm:px-2.5 text-[10px] sm:text-[12.5px] text-right tabular-nums font-normal text-black align-top break-all sm:break-normal"
                        >
                          {formatINR(row.runningBalancePaise, {omitSymbol: true})}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {visibleCount < rows.length && (
            <div ref={sentinelRef} className="py-3 px-3 text-left text-[12px] text-[#4B5563]">
              Showing {visibleCount} of {rows.length} entries…
            </div>
          )}
        </section>
      </main>

      {/* Upload Opening Balance Confirmation Dialog */}
      {pendingOpeningPayload && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 p-4 animate-fade-in"
          onClick={() => setPendingOpeningPayload(null)}
        >
          <div
            className="classic-2005-modal w-full max-w-md rounded-[2px] bg-white border border-[#D1D5DB] overflow-hidden animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-white text-[#111827] border-b border-[#E5E7EB]">
              <h3 className="text-[15px] font-bold">
                Confirm Opening Balance Upload
              </h3>
            </div>
            <div className="p-4">
              <p className="text-[12.5px] text-[#4B5563]">
                Replace the Opening Balance of <strong className="text-[#111827]">{account.name}</strong> with:
              </p>

              <div className="mt-3 rounded-[2px] bg-[#FAFAFA] border border-[#D1D5DB] divide-y divide-[#E5E7EB] text-[12.5px]">
                <div className="flex items-center justify-between px-3 py-2 gap-2">
                  <span className="text-[#4B5563]">Source Account</span>
                  <span className="font-bold text-[#111827]">
                    {pendingOpeningPayload.accountName} ({pendingOpeningPayload.accountType})
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 gap-2">
                  <span className="text-[#4B5563]">Exported Date</span>
                  <span className="font-semibold text-[#111827]">
                    {formatTimestampReadable(pendingOpeningPayload.exportedAt)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 gap-2">
                  <span className="text-[#4B5563]">New Opening Balance</span>
                  <span
                    className={`font-bold tabular-nums text-[14px] ${
                      pendingOpeningPayload.closingBalancePaise < 0
                        ? 'text-[#A61B1B]'
                        : 'text-[#111827]'
                    }`}
                  >
                    {formatINR(pendingOpeningPayload.closingBalancePaise)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 gap-2">
                  <span className="text-[#4B5563]">Today&apos;s Upload Date</span>
                  <span className="font-bold text-[#111827]">
                    {formatDateMedium(Date.now())}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingOpeningPayload(null)}
                  className="px-3.5 py-2 rounded-[2px] border border-[#D1D5DB] text-[12.5px] font-semibold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmOpeningBalanceUpload}
                  className="px-3.5 py-2 rounded-[2px] bg-[#1F2937] hover:bg-[#374151] text-white text-[12.5px] font-bold cursor-pointer"
                >
                  Apply Opening Balance
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
