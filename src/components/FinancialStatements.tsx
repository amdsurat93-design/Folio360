import React, {useMemo} from 'react';
import {AlertCircle, ArrowLeft, Upload} from 'lucide-react';
import {Account, TransactionEntry} from '../types/accounting';
import {
  computeBalanceSheet,
  computeProfitAndLoss,
  computeTrialBalance,
} from '../utils/accounting';
import {formatINR} from '../utils/currency';
import {FinacleMenuCommand, MenuShortcutBar} from './MenuShortcutBar';

interface ReportHeaderProps {
  code: string;
  title: string;
  subtitle: string;
  menuCommands: FinacleMenuCommand[];
  onUnknownMenuCode: (code: string) => void;
  onBack: () => void;
  onExport: () => void;
  statusBanner?: React.ReactNode;
}

const ReportHeader: React.FC<ReportHeaderProps> = ({
  code,
  title,
  subtitle,
  menuCommands,
  onUnknownMenuCode,
  onBack,
  onExport,
  statusBanner,
}) => (
  <>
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
            {title}
          </h1>
        </div>

        <div className="hidden md:flex flex-1 justify-center px-2">
          <MenuShortcutBar commands={menuCommands} onUnknownCode={onUnknownMenuCode} />
        </div>

        <button
          type="button"
          onClick={onExport}
          aria-label="Export report"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] bg-[#163B5C] hover:bg-[#102A43] text-white border border-white/25 text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Upload className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Export</span>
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

    <div className="classic-2005-subbar">
      <div className="max-w-6xl mx-auto px-3 sm:px-5 py-1.5 flex items-center gap-2 text-[12px]">
        <span className="font-mono text-[10.5px] font-semibold px-1.5 py-0.5 rounded-[2px] bg-white border border-[#D1D5DB] text-[#374151] shrink-0">
          {code}
        </span>
        <span className="font-bold text-[#111827] truncate">{subtitle}</span>
      </div>
    </div>

    {statusBanner && (
      <div className="bg-[#F1F1EE] border-b border-[#D1D5DB]">
        <div className="max-w-6xl mx-auto px-3 sm:px-5 py-1">{statusBanner}</div>
      </div>
    )}
  </>
);

interface TalliedProps {
  tallied: boolean;
  differencePaise: number;
}

const TalliedStatus: React.FC<TalliedProps> = ({tallied, differencePaise}) => {
  if (tallied) {
    return null;
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] bg-[#FCE8E8] border border-[#A61B1B]/35 text-[#A61B1B] text-[12px] font-bold whitespace-nowrap tabular-nums">
      <AlertCircle className="w-4 h-4" />
      Diff {formatINR(Math.abs(differencePaise))}
    </span>
  );
};

interface TFormatItem {
  key: string;
  label: string;
  amountPaise: number;
  accountId?: string;
  subtle?: boolean;
}

interface TFormatTableProps {
  leftSideTag?: string;
  rightSideTag?: string;
  leftHeader: string;
  rightHeader: string;
  leftItems: TFormatItem[];
  rightItems: TFormatItem[];
  emptyText: string;
  leftTotalPaise?: number;
  rightTotalPaise?: number;
  onOpenLedger: (accountId: string) => void;
}

const TFormatTable: React.FC<TFormatTableProps> = ({
  leftSideTag,
  rightSideTag,
  leftHeader,
  rightHeader,
  leftItems,
  rightItems,
  emptyText,
  leftTotalPaise,
  rightTotalPaise,
  onOpenLedger,
}) => {
  const rowCount = Math.max(leftItems.length, rightItems.length);
  const showFooter = leftTotalPaise !== undefined && rightTotalPaise !== undefined;

  return (
    <section className="rounded-[2px] border border-[#7F9DB9] bg-white overflow-hidden">
      <table className="t-format-table w-full table-fixed border-collapse text-left">
        <thead>
          {(leftSideTag || rightSideTag) && (
            <tr className="classic-2005-subbar border-b border-[#7F9DB9] text-[10px] sm:text-[12px] text-[#111827]">
              <th colSpan={2} className="w-1/2 py-1 px-1.5 sm:px-2 border-r-2 border-[#374151] text-left">
                {leftSideTag || ''}
              </th>
              <th colSpan={2} className="w-1/2 py-1 px-1.5 sm:px-2 text-right">
                {rightSideTag || ''}
              </th>
            </tr>
          )}
          <tr className="classic-2005-subbar border-b-2 border-[#374151] text-[9.5px] sm:text-[11.5px] text-[#111827]">
            <th className="w-[28%] sm:w-[34%] py-2 px-1 sm:px-2.5 border-r border-[#D1D5DB] [overflow-wrap:anywhere]">
              {leftHeader}
            </th>
            <th className="w-[22%] sm:w-[16%] py-2 px-1 sm:px-2.5 border-r-2 border-[#374151] text-right">
              Amount (₹)
            </th>
            <th className="w-[28%] sm:w-[34%] py-2 px-1 sm:px-2.5 border-r border-[#D1D5DB] [overflow-wrap:anywhere]">
              {rightHeader}
            </th>
            <th className="w-[22%] sm:w-[16%] py-2 px-1 sm:px-2.5 text-right">
              Amount (₹)
            </th>
          </tr>
        </thead>
        <tbody>
          {rowCount === 0 ? (
            <tr>
              <td colSpan={4} className="py-10 px-4 text-left text-[12.5px] text-[#4B5563]">
                {emptyText}
              </td>
            </tr>
          ) : (
            Array.from({length: rowCount}).map((_, idx) => {
              const left = leftItems[idx];
              const right = rightItems[idx];
              return (
                <tr
                  key={idx}
                  className="odd:bg-white even:bg-[#FAFAFA] border-b border-[#E5E7EB] last:border-b-0"
                >
                  <td
                    onClick={() => left?.accountId && onOpenLedger(left.accountId)}
                    className={`py-2 px-1 sm:px-2.5 border-r border-[#E5E7EB] text-[10px] sm:text-[12.5px] [overflow-wrap:anywhere] ${
                      left?.accountId
                        ? 'classic-2005-link cursor-pointer hover:bg-[#F3F4F6]'
                        : left?.subtle
                          ? 'text-[#4B5563] bg-[#FAFAFA]'
                          : 'text-[#111827]'
                    }`}
                  >
                    {left ? left.label : ''}
                  </td>
                  <td
                    onClick={() => left?.accountId && onOpenLedger(left.accountId)}
                    className={`py-2 px-1 sm:px-2.5 border-r-2 border-[#374151] text-right text-[9.5px] sm:text-[12.5px] font-normal text-black tabular-nums break-all sm:break-normal ${
                      left?.accountId ? 'cursor-pointer hover:bg-[#F3F4F6]' : ''
                    }`}
                  >
                    {left ? formatINR(left.amountPaise, {omitSymbol: true}) : ''}
                  </td>
                  <td
                    onClick={() => right?.accountId && onOpenLedger(right.accountId)}
                    className={`py-2 px-1 sm:px-2.5 border-r border-[#E5E7EB] text-[10px] sm:text-[12.5px] [overflow-wrap:anywhere] ${
                      right?.accountId
                        ? 'classic-2005-link cursor-pointer hover:bg-[#F3F4F6]'
                        : right?.subtle
                          ? 'text-[#4B5563] bg-[#FAFAFA]'
                          : 'text-[#111827]'
                    }`}
                  >
                    {right ? right.label : ''}
                  </td>
                  <td
                    onClick={() => right?.accountId && onOpenLedger(right.accountId)}
                    className={`py-2 px-1 sm:px-2.5 text-right text-[9.5px] sm:text-[12.5px] font-normal text-black tabular-nums break-all sm:break-normal ${
                      right?.accountId ? 'cursor-pointer hover:bg-[#F3F4F6]' : ''
                    }`}
                  >
                    {right ? formatINR(right.amountPaise, {omitSymbol: true}) : ''}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
        {showFooter && (
          <tfoot>
            <tr className="bg-[#F3F4F6] border-t-2 border-[#374151] text-[10px] sm:text-[12.5px] text-[#111827]">
              <td className="py-2 px-1 sm:px-2.5 border-r border-[#D1D5DB]">Total (₹)</td>
              <td className="py-2 px-1 sm:px-2.5 border-r-2 border-[#374151] text-right font-normal text-black tabular-nums break-all sm:break-normal">
                {formatINR(leftTotalPaise, {omitSymbol: true})}
              </td>
              <td className="py-2 px-1 sm:px-2.5 border-r border-[#D1D5DB]">Total (₹)</td>
              <td className="py-2 px-1 sm:px-2.5 text-right font-normal text-black tabular-nums break-all sm:break-normal">
                {formatINR(rightTotalPaise, {omitSymbol: true})}
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </section>
  );
};

interface StatementCommonProps {
  accounts: Account[];
  entries: TransactionEntry[];
  menuCommands: FinacleMenuCommand[];
  onUnknownMenuCode: (code: string) => void;
  onBack: () => void;
  onExport: () => void;
  onOpenLedger: (accountId: string) => void;
  statusBanner?: React.ReactNode;
}

export const TrialBalanceScreen: React.FC<StatementCommonProps> = ({
  accounts,
  entries,
  menuCommands,
  onUnknownMenuCode,
  onBack,
  onExport,
  onOpenLedger,
  statusBanner,
}) => {
  const report = useMemo(() => computeTrialBalance(accounts, entries), [accounts, entries]);

  const debitItems: TFormatItem[] = report.rows
    .filter((row) => row.debitColumnPaise > 0)
    .map((row) => ({
      key: row.account.id,
      label: row.account.name,
      amountPaise: row.debitColumnPaise,
      accountId: row.account.id,
    }));

  const creditItems: TFormatItem[] = report.rows
    .filter((row) => row.creditColumnPaise > 0)
    .map((row) => ({
      key: row.account.id,
      label: row.account.name,
      amountPaise: row.creditColumnPaise,
      accountId: row.account.id,
    }));

  return (
    <div className="min-h-full flex flex-col bg-[#F1F1EE]">
      <ReportHeader
        code="Ptb"
        title="Trial Balance"
        subtitle="T-Format Debit & Credit Balances"
        menuCommands={menuCommands}
        onUnknownMenuCode={onUnknownMenuCode}
        onBack={onBack}
        onExport={onExport}
        statusBanner={statusBanner}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-2 sm:px-5 pt-3.5 pb-12 space-y-3">
        {!report.isTallied && (
          <section className="rounded-[2px] border border-[#D1D5DB] bg-white p-3.5">
            <TalliedStatus tallied={report.isTallied} differencePaise={report.differencePaise} />
          </section>
        )}

        <TFormatTable
          leftSideTag="Dr."
          rightSideTag="Cr."
          leftHeader="Debit Particulars"
          rightHeader="Credit Particulars"
          leftItems={debitItems}
          rightItems={creditItems}
          emptyText="No active account balances yet."
          leftTotalPaise={report.totalDebitPaise}
          rightTotalPaise={report.totalCreditPaise}
          onOpenLedger={onOpenLedger}
        />
      </main>
    </div>
  );
};

export const ProfitLossScreen: React.FC<StatementCommonProps> = ({
  accounts,
  entries,
  menuCommands,
  onUnknownMenuCode,
  onBack,
  onExport,
  onOpenLedger,
  statusBanner,
}) => {
  const report = useMemo(() => computeProfitAndLoss(accounts, entries), [accounts, entries]);
  const isProfit = report.netProfitPaise >= 0;

  const leftItems: TFormatItem[] = report.expenseRows.map((row) => ({
    key: row.account.id,
    label: `To ${row.account.name}`,
    amountPaise: row.amountPaise,
    accountId: row.account.id,
  }));

  const rightItems: TFormatItem[] = report.incomeRows.map((row) => ({
    key: row.account.id,
    label: `By ${row.account.name}`,
    amountPaise: row.amountPaise,
    accountId: row.account.id,
  }));

  if (report.netProfitPaise > 0) {
    leftItems.push({
      key: 'net_profit',
      label: 'To Net Profit',
      amountPaise: report.netProfitPaise,
      subtle: true,
    });
  } else if (report.netProfitPaise < 0) {
    rightItems.push({
      key: 'net_loss',
      label: 'By Net Loss',
      amountPaise: Math.abs(report.netProfitPaise),
      subtle: true,
    });
  }

  const grandTotal = isProfit ? report.totalIncomePaise : report.totalExpensePaise;

  return (
    <div className="min-h-full flex flex-col bg-[#F1F1EE]">
      <ReportHeader
        code="Ppl"
        title="Profit & Loss A/c"
        subtitle="T-Format Expenses & Income Statement"
        menuCommands={menuCommands}
        onUnknownMenuCode={onUnknownMenuCode}
        onBack={onBack}
        onExport={onExport}
        statusBanner={statusBanner}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-2 sm:px-5 pt-3.5 pb-12 space-y-3">
        <TFormatTable
          leftSideTag="Dr."
          rightSideTag="Cr."
          leftHeader="Expenses (Particulars)"
          rightHeader="Income (Particulars)"
          leftItems={leftItems}
          rightItems={rightItems}
          emptyText="No income or expense activity yet."
          leftTotalPaise={grandTotal}
          rightTotalPaise={grandTotal}
          onOpenLedger={onOpenLedger}
        />
      </main>
    </div>
  );
};

export const BalanceSheetScreen: React.FC<StatementCommonProps> = ({
  accounts,
  entries,
  menuCommands,
  onUnknownMenuCode,
  onBack,
  onExport,
  onOpenLedger,
  statusBanner,
}) => {
  const report = useMemo(() => computeBalanceSheet(accounts, entries), [accounts, entries]);

  const liabilityItems: TFormatItem[] = report.liabilityRows.map((row) => ({
    key: row.account.id,
    label: row.account.name,
    amountPaise: row.amountPaise,
    accountId: row.account.id,
  }));

  const assetItems: TFormatItem[] = report.assetRows.map((row) => ({
    key: row.account.id,
    label: row.account.name,
    amountPaise: row.amountPaise,
    accountId: row.account.id,
  }));

  let liabilitiesTotal = liabilityItems.reduce((sum, item) => sum + item.amountPaise, 0);
  let assetsTotal = assetItems.reduce((sum, item) => sum + item.amountPaise, 0);

  if (report.netProfitPaise > 0) {
    liabilityItems.push({
      key: 'bs_net_profit',
      label: 'Net Profit',
      amountPaise: report.netProfitPaise,
      subtle: true,
    });
    liabilitiesTotal += report.netProfitPaise;
  } else if (report.netProfitPaise < 0) {
    const loss = Math.abs(report.netProfitPaise);
    assetItems.push({
      key: 'bs_net_loss',
      label: 'Net Loss',
      amountPaise: loss,
      subtle: true,
    });
    assetsTotal += loss;
  }

  return (
    <div className="min-h-full flex flex-col bg-[#F1F1EE]">
      <ReportHeader
        code="Pbs"
        title="Balance Sheet"
        subtitle="T-Format Liabilities & Assets"
        menuCommands={menuCommands}
        onUnknownMenuCode={onUnknownMenuCode}
        onBack={onBack}
        onExport={onExport}
        statusBanner={statusBanner}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-2 sm:px-5 pt-3.5 pb-12 space-y-3">
        {!report.isTallied && (
          <section className="rounded-[2px] border border-[#D1D5DB] bg-white p-3.5">
            <TalliedStatus tallied={report.isTallied} differencePaise={report.differencePaise} />
          </section>
        )}

        <TFormatTable
          leftHeader="Liabilities"
          rightHeader="Assets"
          leftItems={liabilityItems}
          rightItems={assetItems}
          emptyText="No asset or liability balances yet."
          leftTotalPaise={liabilitiesTotal}
          rightTotalPaise={assetsTotal}
          onOpenLedger={onOpenLedger}
        />
      </main>
    </div>
  );
};
