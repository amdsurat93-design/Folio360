import {
  Account,
  AccountType,
  BackupPayload,
  ClosingBalancePayload,
  TransactionEntry,
  TransactionType,
} from '../types/accounting';
import {
  buildLedgerRows,
  computeAllAccountSummaries,
  computeBalanceSheet,
  computeProfitAndLoss,
  computeTrialBalance,
} from './accounting';
import {formatDateShort, formatINR, makeFileTimestamp, sanitizeFileName} from './currency';

function triggerBlobDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], {type: mimeType});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsvString(rows: Array<Array<string | number>>): string {
  // Prepend UTF-8 BOM so Microsoft Excel renders ₹ cleanly
  return '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

export function exportDatabaseBackup(accounts: Account[], transactions: TransactionEntry[]): string {
  const timestamp = makeFileTimestamp();
  const payload: BackupPayload = {
    app: 'folio360°',
    fileType: 'database_backup',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    accounts,
    transactions,
  };
  const filename = `folio360_Backup_${timestamp}.json`;
  triggerBlobDownload(JSON.stringify(payload, null, 2), filename, 'application/json;charset=utf-8');
  return filename;
}

export function parseAndValidateBackup(rawJson: string): BackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Selected file is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup file structure.');
  }

  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.accounts) || !Array.isArray(obj.transactions)) {
    throw new Error('Backup file is missing accounts or transactions lists.');
  }

  const validTypes = new Set<string>(Object.values(AccountType));
  const validTxTypes = new Set<string>(Object.values(TransactionType));

  const accounts: Account[] = obj.accounts.map((item, idx) => {
    const a = item as Record<string, unknown>;
    if (!a || typeof a.id !== 'string' || typeof a.name !== 'string') {
      throw new Error(`Account record #${idx + 1} is invalid.`);
    }
    const type = validTypes.has(String(a.type)) ? (String(a.type) as AccountType) : AccountType.Asset;
    return {
      id: a.id,
      name: a.name.trim(),
      type,
      openingBalancePaise: Number.isFinite(Number(a.openingBalancePaise))
        ? Math.trunc(Number(a.openingBalancePaise))
        : 0,
      openingBalanceDateMillis: Number.isFinite(Number(a.openingBalanceDateMillis))
        ? Math.trunc(Number(a.openingBalanceDateMillis))
        : 0,
      amountLimitPaise: Number.isFinite(Number(a.amountLimitPaise))
        ? Math.max(0, Math.trunc(Number(a.amountLimitPaise)))
        : 0,
      createdAt: Number.isFinite(Number(a.createdAt)) ? Math.trunc(Number(a.createdAt)) : Date.now(),
    };
  });

  const transactions: TransactionEntry[] = obj.transactions.map((item, idx) => {
    const t = item as Record<string, unknown>;
    if (!t || typeof t.id !== 'string' || typeof t.accountId !== 'string') {
      throw new Error(`Transaction record #${idx + 1} is invalid.`);
    }
    const type = validTxTypes.has(String(t.type))
      ? (String(t.type) as TransactionType)
      : TransactionType.Debit;
    return {
      id: t.id,
      voucherGroupId: typeof t.voucherGroupId === 'string' ? t.voucherGroupId : t.id,
      accountId: t.accountId,
      type,
      amountPaise: Math.max(0, Math.trunc(Number(t.amountPaise) || 0)),
      narration: typeof t.narration === 'string' ? t.narration : '',
      dateMillis: Number.isFinite(Number(t.dateMillis)) ? Math.trunc(Number(t.dateMillis)) : Date.now(),
      createdAt: Number.isFinite(Number(t.createdAt)) ? Math.trunc(Number(t.createdAt)) : Date.now(),
    };
  });

  return {
    app: typeof obj.app === 'string' ? obj.app : 'folio360°',
    fileType: 'database_backup',
    schemaVersion: typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    accounts,
    transactions,
  };
}

export function exportAccountClosingBalance(account: Account, closingBalancePaise: number): string {
  const timestamp = makeFileTimestamp();
  const payload: ClosingBalancePayload = {
    app: 'folio360°',
    fileType: 'account_closing_balance',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    accountName: account.name,
    accountType: account.type,
    closingBalancePaise: Math.trunc(closingBalancePaise),
    closingBalanceFormatted: formatINR(closingBalancePaise),
  };
  const filename = `folio360_ClosingBalance_${sanitizeFileName(account.name)}_${timestamp}.json`;
  triggerBlobDownload(JSON.stringify(payload, null, 2), filename, 'application/json;charset=utf-8');
  return filename;
}

export function parseAndValidateClosingBalance(rawJson: string): ClosingBalancePayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Selected file is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid closing balance file format.');
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.fileType !== 'account_closing_balance') {
    throw new Error(
      'This file is not a folio360° account closing balance export. Please choose a valid closing balance .json file.'
    );
  }
  if (typeof obj.closingBalancePaise !== 'number' || !Number.isFinite(obj.closingBalancePaise)) {
    throw new Error('Closing balance value is missing or invalid.');
  }

  const validTypes = new Set<string>(Object.values(AccountType));
  const accountType = validTypes.has(String(obj.accountType))
    ? (String(obj.accountType) as AccountType)
    : AccountType.Asset;

  return {
    app: typeof obj.app === 'string' ? obj.app : 'folio360°',
    fileType: 'account_closing_balance',
    schemaVersion: typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    accountName: typeof obj.accountName === 'string' ? obj.accountName : 'Unknown Account',
    accountType,
    closingBalancePaise: Math.trunc(obj.closingBalancePaise),
    closingBalanceFormatted:
      typeof obj.closingBalanceFormatted === 'string'
        ? obj.closingBalanceFormatted
        : formatINR(Math.trunc(obj.closingBalancePaise)),
  };
}

export function exportAllAccountsCsv(accounts: Account[], entries: TransactionEntry[]): void {
  const summaries = computeAllAccountSummaries(accounts, entries);
  const rows: Array<Array<string | number>> = [
    ['folio360° Accounts & Ledger Report — Accounts Summary'],
    ['Generated At', new Date().toLocaleString('en-IN')],
    [],
    ['Account Name', 'Category', 'Entries', 'Opening Balance (₹)', 'Total Debit (₹)', 'Total Credit (₹)', 'Current Balance (₹)'],
  ];

  let totalDebit = 0;
  let totalCredit = 0;
  let totalOpening = 0;
  let totalBalance = 0;

  for (const s of summaries) {
    totalOpening += s.account.openingBalancePaise;
    totalDebit += s.totalDebitsPaise;
    totalCredit += s.totalCreditsPaise;
    totalBalance += s.currentBalancePaise;
    rows.push([
      s.account.name,
      s.account.type,
      s.entryCount,
      formatINR(s.account.openingBalancePaise),
      formatINR(s.totalDebitsPaise),
      formatINR(s.totalCreditsPaise),
      formatINR(s.currentBalancePaise),
    ]);
  }

  rows.push([]);
  rows.push([
    'Total',
    '',
    entries.length,
    formatINR(totalOpening),
    formatINR(totalDebit),
    formatINR(totalCredit),
    formatINR(totalBalance),
  ]);

  triggerBlobDownload(
    buildCsvString(rows),
    `folio360_Accounts_Summary_${makeFileTimestamp()}.csv`,
    'text/csv;charset=utf-8'
  );
}

export function exportLedgerCsv(account: Account, entries: TransactionEntry[]): void {
  const ledgerRows = buildLedgerRows(account, entries, 'oldest');
  const rows: Array<Array<string | number>> = [
    [`folio360° Accounts & Ledger Report — ${account.name} (${account.type})`],
    ['Generated At', new Date().toLocaleString('en-IN')],
    [],
    ['Date', 'Particular', 'Debit (₹)', 'Credit (₹)', 'Balance (₹)'],
  ];

  let totalDebit = 0;
  let totalCredit = 0;
  for (const r of ledgerRows) {
    if (r.kind === 'entry') {
      totalDebit += r.debitPaise;
      totalCredit += r.creditPaise;
    }
    rows.push([
      formatDateShort(r.dateMillis),
      r.particular,
      r.debitPaise > 0 ? formatINR(r.debitPaise) : '',
      r.creditPaise > 0 ? formatINR(r.creditPaise) : '',
      formatINR(r.runningBalancePaise),
    ]);
  }

  const finalBalance =
    ledgerRows.length > 0
      ? ledgerRows[ledgerRows.length - 1].runningBalancePaise
      : account.openingBalancePaise;

  rows.push([]);
  rows.push([
    '',
    'Closing Totals',
    formatINR(totalDebit),
    formatINR(totalCredit),
    formatINR(finalBalance),
  ]);

  triggerBlobDownload(
    buildCsvString(rows),
    `folio360_Ledger_${sanitizeFileName(account.name)}_${makeFileTimestamp()}.csv`,
    'text/csv;charset=utf-8'
  );
}

export function exportTrialBalanceCsv(accounts: Account[], entries: TransactionEntry[]): void {
  const report = computeTrialBalance(accounts, entries);
  const rows: Array<Array<string | number>> = [
    ['folio360° Accounts & Ledger Report — Trial Balance'],
    ['Generated At', new Date().toLocaleString('en-IN')],
    ...(report.isTallied
      ? []
      : [['Status', `Difference: ${formatINR(Math.abs(report.differencePaise))}`]]),
    [],
    ['Account Name', 'Category', 'Debit Balance (₹)', 'Credit Balance (₹)'],
  ];

  for (const r of report.rows) {
    rows.push([
      r.account.name,
      r.account.type,
      r.debitColumnPaise > 0 ? formatINR(r.debitColumnPaise) : '',
      r.creditColumnPaise > 0 ? formatINR(r.creditColumnPaise) : '',
    ]);
  }

  rows.push([]);
  rows.push(['Total', '', formatINR(report.totalDebitPaise), formatINR(report.totalCreditPaise)]);

  triggerBlobDownload(
    buildCsvString(rows),
    `folio360_Trial_Balance_${makeFileTimestamp()}.csv`,
    'text/csv;charset=utf-8'
  );
}

export function exportProfitLossCsv(accounts: Account[], entries: TransactionEntry[]): void {
  const report = computeProfitAndLoss(accounts, entries);
  const rows: Array<Array<string | number>> = [
    ['folio360° Accounts & Ledger Report — Profit & Loss A/c'],
    ['Generated At', new Date().toLocaleString('en-IN')],
    [],
    ['Section', 'Account Name', 'Amount (₹)'],
  ];

  for (const r of report.incomeRows) {
    rows.push(['Income', r.account.name, formatINR(r.amountPaise)]);
  }
  rows.push(['Total Income', '', formatINR(report.totalIncomePaise)]);
  rows.push([]);
  for (const r of report.expenseRows) {
    rows.push(['Expense', r.account.name, formatINR(r.amountPaise)]);
  }
  rows.push(['Total Expense', '', formatINR(report.totalExpensePaise)]);
  rows.push([]);
  rows.push([
    report.netProfitPaise >= 0 ? 'Net Profit' : 'Net Loss',
    '',
    formatINR(Math.abs(report.netProfitPaise)),
  ]);

  triggerBlobDownload(
    buildCsvString(rows),
    `folio360_Profit_Loss_${makeFileTimestamp()}.csv`,
    'text/csv;charset=utf-8'
  );
}

export function exportBalanceSheetCsv(accounts: Account[], entries: TransactionEntry[]): void {
  const report = computeBalanceSheet(accounts, entries);
  const rows: Array<Array<string | number>> = [
    ['folio360° Accounts & Ledger Report — Balance Sheet'],
    ['Generated At', new Date().toLocaleString('en-IN')],
    ...(report.isTallied
      ? []
      : [['Status', `Difference: ${formatINR(Math.abs(report.differencePaise))}`]]),
    [],
    ['Section', 'Account Name', 'Amount (₹)'],
  ];

  for (const r of report.assetRows) {
    rows.push(['Asset', r.account.name, formatINR(r.amountPaise)]);
  }
  rows.push(['Total Assets', '', formatINR(report.totalAssetsPaise)]);
  rows.push([]);
  for (const r of report.liabilityRows) {
    rows.push(['Liability', r.account.name, formatINR(r.amountPaise)]);
  }
  rows.push([
    report.netProfitPaise >= 0 ? 'Add: Net Profit' : 'Less: Net Loss',
    '',
    formatINR(report.netProfitPaise),
  ]);
  rows.push(['Total Liabilities + Net Profit', '', formatINR(report.totalLiabilitiesAndProfitPaise)]);

  triggerBlobDownload(
    buildCsvString(rows),
    `folio360_Balance_Sheet_${makeFileTimestamp()}.csv`,
    'text/csv;charset=utf-8'
  );
}
