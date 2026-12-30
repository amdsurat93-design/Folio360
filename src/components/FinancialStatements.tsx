import React, {useMemo} from 'react';
import {AlertCircle, ArrowLeft, Upload} from 'lucide-react';
import {Account, TransactionEntry} from '../types/accounting';
import {
  computeBalanceSheet,
  computeProfitAndLoss,
  computeTrialBalance,
} from '../utils/accounting';
import {formatINR} from '../utils/currency';
import {AccountTypeBadge} from './AccountTypeBadge';
import {FinacleMenuCommand, MenuShortcutBar} from './MenuShortcutBar';

interface ReportHeaderProps {
  code: string;
  title: string;
  subtitle: string;
  menuCommands: FinacleMenuCommand[];
  onUnknownMenuCode: (code: string) => void;
  onBack: () => void;
  onExport: () => void;
}

const ReportHeader: React.FC<ReportHeaderProps> = ({
  code,
  title,
  subtitle,
  menuCommands,
  onUnknownMenuCode,
  onBack,
  onExport,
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
    </header>

    <div className="classic-2005-subbar">
      <div className="max-w-6xl mx-auto px-3 sm:px-5 py-1.5 flex items-center gap-2 text-[12px]">
        <span className="font-mono text-[10.5px] font-semibold px-1.5 py-0.5 rounded-[2px] bg-white border border-[#D1D5DB] text-[#374151] shrink-0">
          {code}
        </span>
        <span className="font-bold text-[#111827] truncate">{subtitle}</span>
      </div>
    </div>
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

interface StatementCommonProps {
  accounts: Account[];
  entries: TransactionEntry[];
  menuCommands: FinacleMenuCommand[];
  onUnknownMenuCode: (code: string) => void;
  onBack: () => void;
  onExport: () => void;
  onOpenLedger: (accountId: string) => void;
}

export const TrialBalanceScreen: React.FC<StatementCommonProps> = ({
  accounts,
  entries,
  menuCommands,
  onUnknownMenuCode,
  onBack,
  onExport,
  onOpenLedger,
}) => {
  const report = useMemo(() => computeTrialBalance(accounts, entries), [accounts, entries]);

  return (
    <div className="min-h-full flex flex-col bg-[#F1F1EE]">
      <ReportHeader
        code="Ptb"
        title="Trial Balance"
        subtitle="Opening balances & net account positions"
        menuCommands={menuCommands}
        onUnknownMenuCode={onUnknownMenuCode}
        onBack={onBack}
        onExport={onExport}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-5 pt-3.5 pb-12 space-y-3">
        <section className="rounded-[2px] border border-[#D1D5DB] bg-white p-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6 sm:gap-10">
            <div>
              <span className="block text-[10.5px] font-bold text-[#4B5563]">
                Total Debit
              </span>
              <span className="block text-[19px] font-normal text-black tabular-nums mt-0.5">
                {formatINR(report.totalDebitPaise)}
              </span>
            </div>
            <div>
              <span className="block text-[10.5px] font-bold text-[#4B5563]">
                Total Credit
              </span>
              <span className="block text-[19px] font-normal text-black tabular-nums mt-0.5">
                {formatINR(report.totalCreditPaise)}
              </span>
            </div>
          </div>
          <TalliedStatus tallied={report.isTallied} differencePaise={report.differencePaise} />
        </section>

        <section className="rounded-[2px] border border-[#D1D5DB] bg-white overflow-hidden">
          <table className="w-full table-fixed border-collapse text-left">
            <thead>
              <tr className="classic-2005-subbar text-[11px] sm:text-[12px] font-bold text-[#111827]">
                <th className="w-[46%] sm:w-[50%] py-2.5 px-3 border-r border-[#D1D5DB]">Account</th>
                <th className="w-[27%] sm:w-[25%] py-2.5 px-2.5 sm:px-3 border-r border-[#D1D5DB] text-right">Debit (₹)</th>
                <th className="w-[27%] sm:w-[25%] py-2.5 px-3 text-right">Credit (₹)</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-10 px-4 text-left text-[13px] text-[#4B5563]">
                    No active account balances yet.
                  </td>
                </tr>
              ) : (
                report.rows.map((row) => (
                  <tr
                    key={row.account.id}
                    onClick={() => onOpenLedger(row.account.id)}
                    className="odd:bg-white even:bg-[#FAFAFA] hover:bg-[#F3F4F6] border-b border-[#E5E7EB] last:border-b-0 transition-colors cursor-pointer"
                  >
                    <td className="py-2 px-3 border-r border-[#E5E7EB]">
                      <div className="font-bold text-[12px] classic-2005-link truncate">
                        {row.account.name}
                      </div>
                      <AccountTypeBadge type={row.account.type} subtle />
                    </td>
                    <td className="py-2 px-2.5 sm:px-3 border-r border-[#E5E7EB] text-right text-[12px] sm:text-[13.5px] font-normal text-black tabular-nums">
                      {row.debitColumnPaise > 0
                        ? formatINR(row.debitColumnPaise, {omitSymbol: true})
                        : '—'}
                    </td>
                    <td className="py-2 px-3 text-right text-[12px] sm:text-[13.5px] font-normal text-black tabular-nums">
                      {row.creditColumnPaise > 0
                        ? formatINR(row.creditColumnPaise, {omitSymbol: true})
                        : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="bg-[#F3F4F6] border-t border-[#D1D5DB] font-bold text-[#111827]">
                <td className="py-2.5 px-3 border-r border-[#D1D5DB] text-[13px]">Total</td>
                <td className="py-2.5 px-2.5 sm:px-3 border-r border-[#D1D5DB] text-right text-[12.5px] sm:text-[13.5px] font-normal text-black tabular-nums">
                  {formatINR(report.totalDebitPaise, {omitSymbol: true})}
                </td>
                <td className="py-2.5 px-3 text-right text-[12.5px] sm:text-[13.5px] font-normal text-black tabular-nums">
                  {formatINR(report.totalCreditPaise, {omitSymbol: true})}
                </td>
              </tr>
            </tfoot>
          </table>
        </section>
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
}) => {
  const report = useMemo(() => computeProfitAndLoss(accounts, entries), [accounts, entries]);
  const isProfit = report.netProfitPaise >= 0;

  return (
    <div className="min-h-full flex flex-col bg-[#F1F1EE]">
      <ReportHeader
        code="Ppl"
        title="Profit & Loss A/c"
        subtitle="Income vs Expenses performance statement"
        menuCommands={menuCommands}
        onUnknownMenuCode={onUnknownMenuCode}
        onBack={onBack}
        onExport={onExport}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-5 pt-3.5 pb-12 space-y-3">
        <section className="rounded-[2px] border border-[#D1D5DB] bg-white grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7EB]">
          <div className="p-3.5">
            <span className="block text-[10.5px] font-bold text-[#4B5563]">
              Total Income
            </span>
            <span className="block text-[19px] font-normal text-black tabular-nums mt-0.5">
              {formatINR(report.totalIncomePaise)}
            </span>
          </div>
          <div className="p-3.5">
            <span className="block text-[10.5px] font-bold text-[#4B5563]">
              Total Expenses
            </span>
            <span className="block text-[19px] font-normal text-black tabular-nums mt-0.5">
              {formatINR(report.totalExpensePaise)}
            </span>
          </div>
          <div className="p-3.5 bg-[#FAFAFA]">
            <span className="block text-[10.5px] font-bold text-[#4B5563]">
              {isProfit ? 'Net Profit' : 'Net Loss'}
            </span>
            <span className="block text-[19px] font-normal text-black tabular-nums mt-0.5">
              {formatINR(Math.abs(report.netProfitPaise))}
            </span>
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
          <section className="rounded-[2px] border border-[#D1D5DB] bg-white overflow-hidden">
            <div className="px-3.5 py-2 classic-2005-subbar flex items-center justify-between">
              <h2 className="text-[13px] font-bold text-[#111827]">Income</h2>
              <span className="text-[12.5px] font-normal text-black tabular-nums">
                {formatINR(report.totalIncomePaise)}
              </span>
            </div>
            {report.incomeRows.length === 0 ? (
              <p className="p-6 text-left text-[12.5px] text-[#4B5563]">
                No income accounts with activity.
              </p>
            ) : (
              <ul className="divide-y divide-[#E5E7EB]">
                {report.incomeRows.map((row) => (
                  <li
                    key={row.account.id}
                    onClick={() => onOpenLedger(row.account.id)}
                    className="px-3.5 py-2.5 odd:bg-white even:bg-[#FAFAFA] hover:bg-[#F3F4F6] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <span className="text-[13px] font-semibold text-[#111827] truncate">
                      {row.account.name}
                    </span>
                    <span className="text-[13px] font-normal text-black tabular-nums whitespace-nowrap">
                      {formatINR(row.amountPaise)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-[2px] border border-[#D1D5DB] bg-white overflow-hidden">
            <div className="px-3.5 py-2 classic-2005-subbar flex items-center justify-between">
              <h2 className="text-[13px] font-bold text-[#111827]">Expenses</h2>
              <span className="text-[12.5px] font-normal text-black tabular-nums">
                {formatINR(report.totalExpensePaise)}
              </span>
            </div>
            {report.expenseRows.length === 0 ? (
              <p className="p-6 text-left text-[12.5px] text-[#4B5563]">
                No expense accounts with activity.
              </p>
            ) : (
              <ul className="divide-y divide-[#E5E7EB]">
                {report.expenseRows.map((row) => (
                  <li
                    key={row.account.id}
                    onClick={() => onOpenLedger(row.account.id)}
                    className="px-3.5 py-2.5 odd:bg-white even:bg-[#FAFAFA] hover:bg-[#F3F4F6] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <span className="text-[13px] font-semibold text-[#111827] truncate">
                      {row.account.name}
                    </span>
                    <span className="text-[13px] font-normal text-black tabular-nums whitespace-nowrap">
                      {formatINR(row.amountPaise)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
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
}) => {
  const report = useMemo(() => computeBalanceSheet(accounts, entries), [accounts, entries]);

  return (
    <div className="min-h-full flex flex-col bg-[#F1F1EE]">
      <ReportHeader
        code="Pbs"
        title="Balance Sheet"
        subtitle="Assets vs Liabilities & Net Profit"
        menuCommands={menuCommands}
        onUnknownMenuCode={onUnknownMenuCode}
        onBack={onBack}
        onExport={onExport}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-5 pt-3.5 pb-12 space-y-3">
        <section className="rounded-[2px] border border-[#D1D5DB] bg-white p-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6 sm:gap-10">
            <div>
              <span className="block text-[10.5px] font-bold text-[#4B5563]">
                Total Assets
              </span>
              <span className="block text-[19px] font-normal text-black tabular-nums mt-0.5">
                {formatINR(report.totalAssetsPaise)}
              </span>
            </div>
            <div>
              <span className="block text-[10.5px] font-bold text-[#4B5563]">
                Liabilities + Net Profit
              </span>
              <span className="block text-[19px] font-normal text-black tabular-nums mt-0.5">
                {formatINR(report.totalLiabilitiesAndProfitPaise)}
              </span>
            </div>
          </div>

          <TalliedStatus tallied={report.isTallied} differencePaise={report.differencePaise} />
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
          <section className="rounded-[2px] border border-[#D1D5DB] bg-white overflow-hidden">
            <div className="px-3.5 py-2 classic-2005-subbar flex items-center justify-between">
              <h2 className="text-[13px] font-bold text-[#111827]">Assets</h2>
              <span className="text-[12.5px] font-normal text-black tabular-nums">
                {formatINR(report.totalAssetsPaise)}
              </span>
            </div>
            {report.assetRows.length === 0 ? (
              <p className="p-6 text-left text-[12.5px] text-[#4B5563]">
                No asset balances yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#E5E7EB]">
                {report.assetRows.map((row) => (
                  <li
                    key={row.account.id}
                    onClick={() => onOpenLedger(row.account.id)}
                    className="px-3.5 py-2.5 odd:bg-white even:bg-[#FAFAFA] hover:bg-[#F3F4F6] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <span className="text-[13px] font-semibold text-[#111827] truncate">
                      {row.account.name}
                    </span>
                    <span className="text-[13px] font-normal text-black tabular-nums whitespace-nowrap">
                      {formatINR(row.amountPaise)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="px-3.5 py-2.5 bg-[#F3F4F6] border-t border-[#D1D5DB] flex items-center justify-between font-bold text-[13px]">
              <span>Total Assets</span>
              <span className="tabular-nums font-normal text-black">
                {formatINR(report.totalAssetsPaise)}
              </span>
            </div>
          </section>

          <section className="rounded-[2px] border border-[#D1D5DB] bg-white overflow-hidden">
            <div className="px-3.5 py-2 classic-2005-subbar flex items-center justify-between">
              <h2 className="text-[13px] font-bold text-[#111827]">Liabilities &amp; Equity</h2>
              <span className="text-[12.5px] font-normal text-black tabular-nums">
                {formatINR(report.totalLiabilitiesAndProfitPaise)}
              </span>
            </div>
            <ul className="divide-y divide-[#E5E7EB]">
              {report.liabilityRows.map((row) => (
                <li
                  key={row.account.id}
                  onClick={() => onOpenLedger(row.account.id)}
                  className="px-3.5 py-2.5 odd:bg-white even:bg-[#FAFAFA] hover:bg-[#F3F4F6] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                >
                  <span className="text-[13px] font-semibold text-[#111827] truncate">
                    {row.account.name}
                  </span>
                  <span className="text-[13px] font-normal text-black tabular-nums whitespace-nowrap">
                    {formatINR(row.amountPaise)}
                  </span>
                </li>
              ))}
              <li className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-[#FAFAFA]">
                <span className="text-[13px] font-semibold text-[#4B5563]">
                  {report.netProfitPaise >= 0 ? 'Add: Net Profit' : 'Less: Net Loss'}
                </span>
                <span className="text-[13px] font-normal text-black tabular-nums whitespace-nowrap">
                  {formatINR(report.netProfitPaise)}
                </span>
              </li>
            </ul>
            <div className="px-3.5 py-2.5 bg-[#F3F4F6] border-t border-[#D1D5DB] flex items-center justify-between font-bold text-[13px]">
              <span>Total Liabilities &amp; Profit</span>
              <span className="tabular-nums font-normal text-black">
                {formatINR(report.totalLiabilitiesAndProfitPaise)}
              </span>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
