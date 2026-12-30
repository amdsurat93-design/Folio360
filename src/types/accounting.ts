export enum AccountType {
  Asset = 'Asset',
  Liability = 'Liability',
  Income = 'Income',
  Expense = 'Expense',
}

export enum TransactionType {
  Debit = 'Debit',
  Credit = 'Credit',
}

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  openingBalancePaise: number; // Integer paise: positive = credit balance, negative = debit balance
  openingBalanceDateMillis: number; // 0 when not set
  amountLimitPaise: number; // 0 means no limit
  createdAt: number;
}

export interface TransactionEntry {
  id: string;
  voucherGroupId: string;
  accountId: string;
  type: TransactionType;
  amountPaise: number; // Always > 0 integer paise
  narration: string; // Compulsory non-empty narration per line
  dateMillis: number; // Start-of-day UTC or local millis for voucher date
  createdAt: number;
}

export interface AccountSummary {
  account: Account;
  entryCount: number;
  totalDebitsPaise: number;
  totalCreditsPaise: number;
  currentBalancePaise: number; // openingBalancePaise + totalCredits - totalDebits
  usedLimitPaise: number; // |totalCredits - totalDebits| (opening excluded)
  availableLimitPaise: number; // amountLimitPaise - usedLimitPaise
  limitExhausted: boolean;
  limitUsageRatio: number; // 0..1+
}

export interface VoucherGroup {
  voucherGroupId: string;
  dateMillis: number;
  createdAt: number;
  entries: (TransactionEntry & {accountName: string; accountType: AccountType})[];
  totalAmountPaise: number;
  combinedNarration: string;
  accountNames: string[];
  typesPresent: TransactionType[];
}

export interface LedgerRow {
  kind: 'opening' | 'entry';
  id: string;
  dateMillis: number;
  particular: string;
  counterLabel?: string;
  debitPaise: number;
  creditPaise: number;
  runningBalancePaise: number;
  entry?: TransactionEntry;
  voucherGroupId?: string;
}

export interface TrialBalanceRow {
  account: Account;
  netDebitPaise: number; // totalDebits - totalCredits - openingBalancePaise
  debitColumnPaise: number;
  creditColumnPaise: number;
}

export interface TrialBalanceReport {
  rows: TrialBalanceRow[];
  totalDebitPaise: number;
  totalCreditPaise: number;
  differencePaise: number;
  isTallied: boolean;
}

export interface ProfitLossRow {
  account: Account;
  amountPaise: number;
}

export interface ProfitLossReport {
  incomeRows: ProfitLossRow[];
  expenseRows: ProfitLossRow[];
  totalIncomePaise: number;
  totalExpensePaise: number;
  netProfitPaise: number; // positive = Net Profit, negative = Net Loss
}

export interface BalanceSheetRow {
  account: Account;
  amountPaise: number;
}

export interface BalanceSheetReport {
  assetRows: BalanceSheetRow[];
  liabilityRows: BalanceSheetRow[];
  totalAssetsPaise: number;
  totalLiabilitiesPaise: number;
  netProfitPaise: number;
  totalLiabilitiesAndProfitPaise: number;
  differencePaise: number;
  isTallied: boolean;
}

export interface BackupPayload {
  app: string;
  fileType: 'database_backup';
  schemaVersion: number;
  exportedAt: string;
  accounts: Account[];
  transactions: TransactionEntry[];
}

export interface ClosingBalancePayload {
  app: string;
  fileType: 'account_closing_balance';
  schemaVersion: number;
  exportedAt: string;
  accountName: string;
  accountType: AccountType;
  closingBalancePaise: number;
  closingBalanceFormatted: string;
}

export type AppScreen =
  | {name: 'home'}
  | {name: 'accounts'}
  | {name: 'recent'}
  | {name: 'ledger'; accountId: string}
  | {name: 'transaction'; editVoucherGroupId?: string; presetAccountId?: string}
  | {name: 'trial-balance'}
  | {name: 'profit-loss'}
  | {name: 'balance-sheet'};

export type ExportReportContext =
  | {type: 'all-accounts'}
  | {type: 'ledger'; accountId: string}
  | {type: 'trial-balance'}
  | {type: 'profit-loss'}
  | {type: 'balance-sheet'};
