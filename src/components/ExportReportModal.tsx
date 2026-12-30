import React, {useMemo} from 'react';
import {FileSpreadsheet, Printer, X} from 'lucide-react';
import {Account, ExportReportContext, TransactionEntry} from '../types/accounting';
import {
  buildLedgerRows,
  computeAllAccountSummaries,
  computeBalanceSheet,
  computeProfitAndLoss,
  computeTrialBalance,
} from '../utils/accounting';
import {formatDateShort, formatINR} from '../utils/currency';
import {
  exportAllAccountsCsv,
  exportBalanceSheetCsv,
  exportLedgerCsv,
  exportProfitLossCsv,
  exportTrialBalanceCsv,
} from '../utils/export';
import {exportReportPdf} from '../utils/pdf';

interface ExportReportModalProps {
  context: ExportReportContext | null;
  accounts: Account[];
  transactions: TransactionEntry[];
  onClose: () => void;
  onPrintPdf: (context: ExportReportContext) => void;
  onNotify: (text: string, tone: 'info' | 'success' | 'error') => void;
}

function getContextLabel(context: ExportReportContext, accounts: Account[]): string {
  switch (context.type) {
    case 'all-accounts':
      return 'Accounts Summary';
    case 'ledger': {
      const acc = accounts.find((a) => a.id === context.accountId);
      return acc ? `${acc.name} — Ledger` : 'Account Ledger';
    }
    case 'trial-balance':
      return 'Trial Balance';
    case 'profit-loss':
      return 'Profit & Loss A/c';
    case 'balance-sheet':
      return 'Balance Sheet';
  }
}

export const ExportReportModal: React.FC<ExportReportModalProps> = ({
  context,
  accounts,
  transactions,
  onClose,
  onPrintPdf,
  onNotify,
}) => {
  if (!context) return null;

  const title = getContextLabel(context, accounts);

  const handleCsvExport = () => {
    switch (context.type) {
      case 'all-accounts':
        exportAllAccountsCsv(accounts, transactions);
        break;
      case 'ledger': {
        const acc = accounts.find((a) => a.id === context.accountId);
        if (!acc) return;
        exportLedgerCsv(acc, transactions);
        break;
      }
      case 'trial-balance':
        exportTrialBalanceCsv(accounts, transactions);
        break;
      case 'profit-loss':
        exportProfitLossCsv(accounts, transactions);
        break;
      case 'balance-sheet':
        exportBalanceSheetCsv(accounts, transactions);
        break;
    }
    onNotify(`Exported ${title} Csv (Excel compatible).`, 'success');
    onClose();
  };

  const handlePdfExport = () => {
    try {
      const filename = exportReportPdf(context, accounts, transactions);
      onNotify(`Downloaded ${filename}`, 'success');
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'PDF generation failed.';
      onNotify(message, 'error');
      // Fallback to print dialog if PDF generation unexpectedly fails
      onClose();
      onPrintPdf(context);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 p-4 animate-fade-in no-print"
      onClick={onClose}
    >
      <div
        className="classic-2005-modal w-full max-w-md rounded-[2px] bg-white border border-[#D1D5DB] overflow-hidden animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-white border-b border-[#E5E7EB] flex items-center justify-between text-[#111827]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-[10.5px] font-semibold px-1.5 py-0.5 rounded-[2px] bg-[#F3F4F6] border border-[#D1D5DB] text-[#374151] shrink-0">
              Pexp
            </span>
            <div className="min-w-0">
              <h2 className="text-[15.5px] font-bold leading-tight">Export Report</h2>
              <p className="text-[11px] text-[#6B7280] truncate">{title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-[2px] text-[#111827] hover:bg-[#DFDDD5] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <button
            type="button"
            onClick={handleCsvExport}
            className="w-full flex items-center gap-3 p-3.5 rounded-[2px] border border-[#D1D5DB] hover:border-[#374151] hover:bg-[#F3F4F6] text-left transition-colors cursor-pointer"
          >
            <span className="w-10 h-10 rounded-[2px] bg-[#F3F4F6] text-[#111827] flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </span>
            <div>
              <span className="block text-[14px] font-bold text-[#111827]">
                Export Excel Csv (Utf-8)
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={handlePdfExport}
            className="w-full flex items-center gap-3 p-3.5 rounded-[2px] border border-[#D1D5DB] hover:border-[#374151] hover:bg-[#F3F4F6] text-left transition-colors cursor-pointer"
          >
            <span className="w-10 h-10 rounded-[2px] bg-[#F3F4F6] text-[#111827] flex items-center justify-center shrink-0">
              <Printer className="w-5 h-5" />
            </span>
            <div>
              <span className="block text-[14px] font-bold text-[#111827]">
                Download A4 Pdf Report
              </span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

interface PrintableReportViewProps {
  context: ExportReportContext | null;
  accounts: Account[];
  transactions: TransactionEntry[];
}

/**
 * Rendered strictly in @media print so PDF printing works cleanly inside iframes
 * without needing window.open or popups.
 */
export const PrintableReportView: React.FC<PrintableReportViewProps> = ({
  context,
  accounts,
  transactions,
}) => {
  const effectiveContext: ExportReportContext = context || {type: 'all-accounts'};
  const timestamp = new Date().toLocaleString('en-IN');

  const content = useMemo(() => {
    if (effectiveContext.type === 'all-accounts') {
      const summaries = computeAllAccountSummaries(accounts, transactions);
      return {
        subtitle: 'Accounts Summary',
        node: (
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="border-b-2 border-[#1A1C1E] text-left">
                <th className="py-2 pr-2">Account</th>
                <th className="py-2 px-2">Category</th>
                <th className="py-2 px-2 text-right">Opening (₹)</th>
                <th className="py-2 px-2 text-right">Debit (₹)</th>
                <th className="py-2 px-2 text-right">Credit (₹)</th>
                <th className="py-2 pl-2 text-right">Balance (₹)</th>
              </tr>
            </thead>
            <tbody>
              {summaries.map((s) => (
                <tr key={s.account.id} className="border-b border-[#E3E5EA] print-break-avoid">
                  <td className="py-1.5 pr-2 font-semibold">{s.account.name}</td>
                  <td className="py-1.5 px-2">{s.account.type}</td>
                  <td className="py-1.5 px-2 text-right tabular-nums">
                    {formatINR(s.account.openingBalancePaise)}
                  </td>
                  <td className="py-1.5 px-2 text-right tabular-nums">
                    {formatINR(s.totalDebitsPaise)}
                  </td>
                  <td className="py-1.5 px-2 text-right tabular-nums">
                    {formatINR(s.totalCreditsPaise)}
                  </td>
                  <td className="py-1.5 pl-2 text-right tabular-nums font-normal">
                    {formatINR(s.currentBalancePaise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ),
      };
    }

    if (effectiveContext.type === 'ledger') {
      const account = accounts.find((a) => a.id === effectiveContext.accountId);
      if (!account) return {subtitle: 'Account Ledger', node: null};
      const rows = buildLedgerRows(account, transactions, 'oldest');
      return {
        subtitle: `Account Ledger — ${account.name} (${account.type})`,
        node: (
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="border-b-2 border-[#1A1C1E] text-left">
                <th className="py-2 pr-2 w-[14%]">Date</th>
                <th className="py-2 px-2 w-[38%]">Particular</th>
                <th className="py-2 px-2 text-right w-[16%]">Debit (₹)</th>
                <th className="py-2 px-2 text-right w-[16%]">Credit (₹)</th>
                <th className="py-2 pl-2 text-right w-[16%]">Balance (₹)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className={`border-b border-[#E3E5EA] print-break-avoid ${
                    r.kind === 'opening' ? 'font-bold bg-[#F9FAFB]' : ''
                  }`}
                >
                  <td className="py-1.5 pr-2 tabular-nums">{formatDateShort(r.dateMillis)}</td>
                  <td className="py-1.5 px-2">{r.particular}</td>
                  <td className="py-1.5 px-2 text-right tabular-nums">
                    {r.debitPaise > 0 ? formatINR(r.debitPaise) : ''}
                  </td>
                  <td className="py-1.5 px-2 text-right tabular-nums">
                    {r.creditPaise > 0 ? formatINR(r.creditPaise) : ''}
                  </td>
                  <td className="py-1.5 pl-2 text-right tabular-nums font-normal">
                    {formatINR(r.runningBalancePaise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ),
      };
    }

    if (effectiveContext.type === 'trial-balance') {
      const tb = computeTrialBalance(accounts, transactions);
      return {
        subtitle: tb.isTallied
          ? 'Trial Balance'
          : `Trial Balance (Difference: ${formatINR(Math.abs(tb.differencePaise))})`,
        node: (
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="border-b-2 border-[#1A1C1E] text-left">
                <th className="py-2 pr-2">Account</th>
                <th className="py-2 px-2">Category</th>
                <th className="py-2 px-2 text-right">Debit Balance (₹)</th>
                <th className="py-2 pl-2 text-right">Credit Balance (₹)</th>
              </tr>
            </thead>
            <tbody>
              {tb.rows.map((r) => (
                <tr key={r.account.id} className="border-b border-[#E3E5EA]">
                  <td className="py-1.5 pr-2 font-semibold">{r.account.name}</td>
                  <td className="py-1.5 px-2">{r.account.type}</td>
                  <td className="py-1.5 px-2 text-right tabular-nums">
                    {r.debitColumnPaise > 0 ? formatINR(r.debitColumnPaise) : ''}
                  </td>
                  <td className="py-1.5 pl-2 text-right tabular-nums">
                    {r.creditColumnPaise > 0 ? formatINR(r.creditColumnPaise) : ''}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[#1A1C1E] font-bold">
                <td className="py-2 pr-2" colSpan={2}>Total</td>
                <td className="py-2 px-2 text-right tabular-nums">{formatINR(tb.totalDebitPaise)}</td>
                <td className="py-2 pl-2 text-right tabular-nums">{formatINR(tb.totalCreditPaise)}</td>
              </tr>
            </tfoot>
          </table>
        ),
      };
    }

    if (effectiveContext.type === 'profit-loss') {
      const pl = computeProfitAndLoss(accounts, transactions);
      return {
        subtitle: 'Profit & Loss A/c',
        node: (
          <div className="space-y-4 text-[11px]">
            <div>
              <h3 className="font-bold text-[12px] border-b border-[#1A1C1E] pb-1 mb-1">Income</h3>
              <table className="w-full border-collapse">
                <tbody>
                  {pl.incomeRows.map((r) => (
                    <tr key={r.account.id} className="border-b border-[#E3E5EA]">
                      <td className="py-1">{r.account.name}</td>
                      <td className="py-1 text-right tabular-nums">{formatINR(r.amountPaise)}</td>
                    </tr>
                  ))}
                  <tr className="font-bold">
                    <td className="py-1.5">Total Income</td>
                    <td className="py-1.5 text-right tabular-nums">{formatINR(pl.totalIncomePaise)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div>
              <h3 className="font-bold text-[12px] border-b border-[#1A1C1E] pb-1 mb-1">Expenses</h3>
              <table className="w-full border-collapse">
                <tbody>
                  {pl.expenseRows.map((r) => (
                    <tr key={r.account.id} className="border-b border-[#E3E5EA]">
                      <td className="py-1">{r.account.name}</td>
                      <td className="py-1 text-right tabular-nums">{formatINR(r.amountPaise)}</td>
                    </tr>
                  ))}
                  <tr className="font-bold">
                    <td className="py-1.5">Total Expenses</td>
                    <td className="py-1.5 text-right tabular-nums">{formatINR(pl.totalExpensePaise)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="border-t-2 border-[#1A1C1E] pt-2 flex justify-between font-bold text-[13px]">
              <span>{pl.netProfitPaise >= 0 ? 'Net Profit' : 'Net Loss'}</span>
              <span className="tabular-nums">{formatINR(Math.abs(pl.netProfitPaise))}</span>
            </div>
          </div>
        ),
      };
    }

    const bs = computeBalanceSheet(accounts, transactions);
    return {
      subtitle: bs.isTallied
        ? 'Balance Sheet'
        : `Balance Sheet (Difference: ${formatINR(Math.abs(bs.differencePaise))})`,
      node: (
        <div className="grid grid-cols-2 gap-6 text-[11px]">
          <div>
            <h3 className="font-bold text-[12px] border-b border-[#1A1C1E] pb-1 mb-1">Assets</h3>
            <table className="w-full border-collapse">
              <tbody>
                {bs.assetRows.map((r) => (
                  <tr key={r.account.id} className="border-b border-[#E3E5EA]">
                    <td className="py-1">{r.account.name}</td>
                    <td className="py-1 text-right tabular-nums">{formatINR(r.amountPaise)}</td>
                  </tr>
                ))}
                <tr className="font-bold border-t-2 border-[#1A1C1E]">
                  <td className="py-1.5">Total Assets</td>
                  <td className="py-1.5 text-right tabular-nums">{formatINR(bs.totalAssetsPaise)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div>
            <h3 className="font-bold text-[12px] border-b border-[#1A1C1E] pb-1 mb-1">Liabilities &amp; Equity</h3>
            <table className="w-full border-collapse">
              <tbody>
                {bs.liabilityRows.map((r) => (
                  <tr key={r.account.id} className="border-b border-[#E3E5EA]">
                    <td className="py-1">{r.account.name}</td>
                    <td className="py-1 text-right tabular-nums">{formatINR(r.amountPaise)}</td>
                  </tr>
                ))}
                <tr className="border-b border-[#E3E5EA]">
                  <td className="py-1 font-semibold">
                    {bs.netProfitPaise >= 0 ? 'Add: Net Profit' : 'Less: Net Loss'}
                  </td>
                  <td className="py-1 text-right tabular-nums font-normal">
                    {formatINR(bs.netProfitPaise)}
                  </td>
                </tr>
                <tr className="font-bold border-t-2 border-[#1A1C1E]">
                  <td className="py-1.5">Total</td>
                  <td className="py-1.5 text-right tabular-nums">
                    {formatINR(bs.totalLiabilitiesAndProfitPaise)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ),
    };
  }, [effectiveContext, accounts, transactions]);

  return (
    <div className="print-only p-2 text-[#1A1C1E]">
      <div className="border-b border-[#D1D5DB] pb-3 mb-4 flex items-end justify-between">
        <div>
          <h1 className="text-[20px] font-bold">
            folio360° Accounts &amp; Ledger Report
          </h1>
          <p className="text-[13px] font-semibold text-[#5A5D63] mt-0.5">{content.subtitle}</p>
        </div>
        <div className="text-right text-[10px] text-[#5A5D63]">
          <div>Generated: {timestamp}</div>
          <div>Currency: Indian Rupee (₹)</div>
        </div>
      </div>
      {content.node}
    </div>
  );
};
