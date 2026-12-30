import {
  Account,
  AccountSummary,
  AccountType,
  BalanceSheetReport,
  BalanceSheetRow,
  LedgerRow,
  ProfitLossReport,
  ProfitLossRow,
  TransactionEntry,
  TransactionType,
  TrialBalanceReport,
  TrialBalanceRow,
  VoucherGroup,
} from '../types/accounting';
import {formatINR} from './currency';

export interface StagedVoucherLine {
  key: string;
  accountId: string;
  type: TransactionType;
  amountInput: string;
  amountPaise: number | null;
  narration: string;
}

/**
 * Computes account totals, balance, and spending limit status.
 * Formula:
 *   Current Balance = openingBalancePaise + totalCredits - totalDebits
 *   Spending limit (if amountLimitPaise > 0):
 *     usedLimit = |totalCredits - totalDebits|  (opening balance excluded)
 *     availableLimit = amountLimitPaise - usedLimit
 */
export function computeAccountSummary(
  account: Account,
  entries: TransactionEntry[]
): AccountSummary {
  let totalDebitsPaise = 0;
  let totalCreditsPaise = 0;
  let entryCount = 0;

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (e.accountId !== account.id) continue;
    entryCount += 1;
    if (e.type === TransactionType.Debit) {
      totalDebitsPaise += e.amountPaise;
    } else {
      totalCreditsPaise += e.amountPaise;
    }
  }

  const opening = account.openingBalancePaise || 0;
  const currentBalancePaise = opening + totalCreditsPaise - totalDebitsPaise;
  const limit = account.amountLimitPaise || 0;
  const usedLimitPaise = Math.abs(totalCreditsPaise - totalDebitsPaise);
  const availableLimitPaise = limit > 0 ? limit - usedLimitPaise : 0;
  const limitExhausted = limit > 0 && usedLimitPaise >= limit;
  const limitUsageRatio = limit > 0 ? usedLimitPaise / limit : 0;

  return {
    account,
    entryCount,
    totalDebitsPaise,
    totalCreditsPaise,
    currentBalancePaise,
    usedLimitPaise,
    availableLimitPaise,
    limitExhausted,
    limitUsageRatio,
  };
}

/**
 * Single-pass O(N + A) computation of summaries for all accounts.
 */
export function computeAllAccountSummaries(
  accounts: Account[],
  entries: TransactionEntry[]
): AccountSummary[] {
  const debits = new Map<string, number>();
  const credits = new Map<string, number>();
  const counts = new Map<string, number>();

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    counts.set(e.accountId, (counts.get(e.accountId) || 0) + 1);
    if (e.type === TransactionType.Debit) {
      debits.set(e.accountId, (debits.get(e.accountId) || 0) + e.amountPaise);
    } else {
      credits.set(e.accountId, (credits.get(e.accountId) || 0) + e.amountPaise);
    }
  }

  return accounts.map((account) => {
    const totalDebitsPaise = debits.get(account.id) || 0;
    const totalCreditsPaise = credits.get(account.id) || 0;
    const entryCount = counts.get(account.id) || 0;
    const opening = account.openingBalancePaise || 0;
    const currentBalancePaise = opening + totalCreditsPaise - totalDebitsPaise;
    const limit = account.amountLimitPaise || 0;
    const usedLimitPaise = Math.abs(totalCreditsPaise - totalDebitsPaise);
    const availableLimitPaise = limit > 0 ? limit - usedLimitPaise : 0;
    const limitExhausted = limit > 0 && usedLimitPaise >= limit;
    const limitUsageRatio = limit > 0 ? usedLimitPaise / limit : 0;

    return {
      account,
      entryCount,
      totalDebitsPaise,
      totalCreditsPaise,
      currentBalancePaise,
      usedLimitPaise,
      availableLimitPaise,
      limitExhausted,
      limitUsageRatio,
    };
  });
}

/**
 * Validates staged voucher lines before saving.
 * Returns array of plain-language error messages (empty array = valid).
 */
export function validateVoucherLines(
  lines: StagedVoucherLine[],
  accounts: Account[],
  allEntries: TransactionEntry[],
  editingVoucherGroupId?: string
): string[] {
  const errors: string[] = [];

  if (lines.length < 2) {
    errors.push('A voucher must have at least 2 lines (at least 1 Debit and 1 Credit).');
    return errors;
  }

  let debitCount = 0;
  let creditCount = 0;
  let totalDebit = 0;
  let totalCredit = 0;
  const accountMap = new Map(accounts.map((a) => [a.id, a]));

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const rowLabel = `Line ${i + 1}`;
    if (!line.accountId || !accountMap.has(line.accountId)) {
      errors.push(`${rowLabel}: Please select an account.`);
    }
    if (line.amountPaise === null || line.amountPaise <= 0) {
      errors.push(`${rowLabel}: Amount must be greater than ₹0.00.`);
    } else {
      if (line.type === TransactionType.Debit) {
        debitCount += 1;
        totalDebit += line.amountPaise;
      } else {
        creditCount += 1;
        totalCredit += line.amountPaise;
      }
    }
    if (!line.narration.trim()) {
      errors.push(`${rowLabel}: Narration is required for every entry line.`);
    }
  }

  if (debitCount === 0 || creditCount === 0) {
    errors.push('Voucher must include at least one Debit line and one Credit line.');
  }

  if (totalDebit !== totalCredit) {
    errors.push(
      `Total Debit (${formatINR(totalDebit)}) must equal Total Credit (${formatINR(totalCredit)}).`
    );
  }

  return errors;
}

/**
 * Groups individual transaction lines by voucherGroupId sorted newest-first.
 */
export function groupEntriesByVoucher(
  entries: TransactionEntry[],
  accountsById: Map<string, Account>
): VoucherGroup[] {
  const map = new Map<string, VoucherGroup>();

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const acc = accountsById.get(e.accountId);
    const enriched = {
      ...e,
      accountName: acc ? acc.name : 'Unknown Account',
      accountType: acc ? acc.type : AccountType.Asset,
    };
    const existing = map.get(e.voucherGroupId);
    if (!existing) {
      map.set(e.voucherGroupId, {
        voucherGroupId: e.voucherGroupId,
        dateMillis: e.dateMillis,
        createdAt: e.createdAt,
        entries: [enriched],
        totalAmountPaise: e.type === TransactionType.Debit ? e.amountPaise : 0,
        combinedNarration: e.narration,
        accountNames: [enriched.accountName],
        typesPresent: [e.type],
      });
    } else {
      existing.entries.push(enriched);
      if (e.type === TransactionType.Debit) {
        existing.totalAmountPaise += e.amountPaise;
      }
      if (!existing.accountNames.includes(enriched.accountName)) {
        existing.accountNames.push(enriched.accountName);
      }
      if (!existing.typesPresent.includes(e.type)) {
        existing.typesPresent.push(e.type);
      }
      if (e.createdAt < existing.createdAt) {
        existing.createdAt = e.createdAt;
      }
    }
  }

  const groups = Array.from(map.values());
  for (const g of groups) {
    // Keep Debit lines first, then Credit lines for crisp accounting readability
    g.entries.sort((a, b) => {
      if (a.type === b.type) return a.createdAt - b.createdAt;
      return a.type === TransactionType.Debit ? -1 : 1;
    });
    const uniqueNarrations = Array.from(
      new Set(g.entries.map((en) => en.narration.trim()).filter(Boolean))
    );
    g.combinedNarration = uniqueNarrations.join(' · ');
    if (g.totalAmountPaise === 0) {
      g.totalAmountPaise = g.entries
        .filter((en) => en.type === TransactionType.Credit)
        .reduce((sum, en) => sum + en.amountPaise, 0);
    }
  }

  groups.sort((a, b) => {
    if (b.dateMillis !== a.dateMillis) return b.dateMillis - a.dateMillis;
    return b.createdAt - a.createdAt;
  });

  return groups;
}

/**
 * Builds the Passbook Ledger rows for an account.
 * - Running balance starts from openingBalancePaise and updates row-by-row.
 * - When openingBalancePaise != 0, includes a highlighted Opening Balance row
 *   showing openingBalanceDateMillis (top row in oldest-first, bottom row in newest-first).
 */
export function buildLedgerRows(
  account: Account,
  allEntries: TransactionEntry[],
  sortOrder: 'oldest' | 'newest'
): LedgerRow[] {
  const accountEntries = allEntries
    .filter((e) => e.accountId === account.id)
    .sort((a, b) => {
      if (a.dateMillis !== b.dateMillis) return a.dateMillis - b.dateMillis;
      return a.createdAt - b.createdAt;
    });

  const opening = account.openingBalancePaise || 0;
  let running = opening;

  const chronoRows: LedgerRow[] = accountEntries.map((entry) => {
    const debitPaise = entry.type === TransactionType.Debit ? entry.amountPaise : 0;
    const creditPaise = entry.type === TransactionType.Credit ? entry.amountPaise : 0;
    running = running + creditPaise - debitPaise;
    return {
      kind: 'entry',
      id: entry.id,
      dateMillis: entry.dateMillis,
      particular: entry.narration,
      debitPaise,
      creditPaise,
      runningBalancePaise: running,
      entry,
      voucherGroupId: entry.voucherGroupId,
    };
  });

  const openingRow: LedgerRow | null =
    opening !== 0
      ? {
          kind: 'opening',
          id: `opening_${account.id}`,
          dateMillis: account.openingBalanceDateMillis || account.createdAt,
          particular: 'Opening Balance',
          debitPaise: opening < 0 ? Math.abs(opening) : 0,
          creditPaise: opening > 0 ? opening : 0,
          runningBalancePaise: opening,
        }
      : null;

  if (sortOrder === 'oldest') {
    return openingRow ? [openingRow, ...chronoRows] : chronoRows;
  }

  // Newest first: reverse chronological entries, Opening Balance row pinned to bottom
  const reversed = [...chronoRows].reverse();
  return openingRow ? [...reversed, openingRow] : reversed;
}

/**
 * Trial Balance Report:
 * netDebit = totalDebits - totalCredits - openingBalancePaise
 * If > 0 -> Debit Balance, If < 0 -> Credit Balance
 */
export function computeTrialBalance(
  accounts: Account[],
  entries: TransactionEntry[]
): TrialBalanceReport {
  const summaries = computeAllAccountSummaries(accounts, entries);
  const rows: TrialBalanceRow[] = [];
  let totalDebitPaise = 0;
  let totalCreditPaise = 0;

  for (const s of summaries) {
    const opening = s.account.openingBalancePaise || 0;
    const netDebitPaise = s.totalDebitsPaise - s.totalCreditsPaise - opening;
    const debitColumnPaise = netDebitPaise > 0 ? netDebitPaise : 0;
    const creditColumnPaise = netDebitPaise < 0 ? Math.abs(netDebitPaise) : 0;

    if (debitColumnPaise > 0 || creditColumnPaise > 0 || s.entryCount > 0 || opening !== 0) {
      rows.push({
        account: s.account,
        netDebitPaise,
        debitColumnPaise,
        creditColumnPaise,
      });
    }
    totalDebitPaise += debitColumnPaise;
    totalCreditPaise += creditColumnPaise;
  }

  rows.sort((a, b) => a.account.name.localeCompare(b.account.name));
  const differencePaise = totalDebitPaise - totalCreditPaise;

  return {
    rows,
    totalDebitPaise,
    totalCreditPaise,
    differencePaise,
    isTallied: differencePaise === 0,
  };
}

/**
 * Profit & Loss A/c:
 * Income = credits - debits + opening
 * Expense = debits - credits - opening
 * Net Profit / Loss = totalIncome - totalExpense
 */
export function computeProfitAndLoss(
  accounts: Account[],
  entries: TransactionEntry[]
): ProfitLossReport {
  const summaries = computeAllAccountSummaries(accounts, entries);
  const incomeRows: ProfitLossRow[] = [];
  const expenseRows: ProfitLossRow[] = [];
  let totalIncomePaise = 0;
  let totalExpensePaise = 0;

  for (const s of summaries) {
    const opening = s.account.openingBalancePaise || 0;
    if (s.account.type === AccountType.Income) {
      const amt = s.totalCreditsPaise - s.totalDebitsPaise + opening;
      if (amt !== 0 || s.entryCount > 0 || opening !== 0) {
        incomeRows.push({account: s.account, amountPaise: amt});
      }
      totalIncomePaise += amt;
    } else if (s.account.type === AccountType.Expense) {
      const amt = s.totalDebitsPaise - s.totalCreditsPaise - opening;
      if (amt !== 0 || s.entryCount > 0 || opening !== 0) {
        expenseRows.push({account: s.account, amountPaise: amt});
      }
      totalExpensePaise += amt;
    }
  }

  incomeRows.sort((a, b) => b.amountPaise - a.amountPaise);
  expenseRows.sort((a, b) => b.amountPaise - a.amountPaise);

  return {
    incomeRows,
    expenseRows,
    totalIncomePaise,
    totalExpensePaise,
    netProfitPaise: totalIncomePaise - totalExpensePaise,
  };
}

/**
 * Balance Sheet:
 * Assets = debits - credits - opening
 * Liabilities = credits - debits + opening
 * Tallied check: totalAssets === totalLiabilities + netProfit
 */
export function computeBalanceSheet(
  accounts: Account[],
  entries: TransactionEntry[]
): BalanceSheetReport {
  const summaries = computeAllAccountSummaries(accounts, entries);
  const pnl = computeProfitAndLoss(accounts, entries);
  const assetRows: BalanceSheetRow[] = [];
  const liabilityRows: BalanceSheetRow[] = [];
  let totalAssetsPaise = 0;
  let totalLiabilitiesPaise = 0;

  for (const s of summaries) {
    const opening = s.account.openingBalancePaise || 0;
    if (s.account.type === AccountType.Asset) {
      const amt = s.totalDebitsPaise - s.totalCreditsPaise - opening;
      if (amt !== 0 || s.entryCount > 0 || opening !== 0) {
        assetRows.push({account: s.account, amountPaise: amt});
      }
      totalAssetsPaise += amt;
    } else if (s.account.type === AccountType.Liability) {
      const amt = s.totalCreditsPaise - s.totalDebitsPaise + opening;
      if (amt !== 0 || s.entryCount > 0 || opening !== 0) {
        liabilityRows.push({account: s.account, amountPaise: amt});
      }
      totalLiabilitiesPaise += amt;
    }
  }

  assetRows.sort((a, b) => b.amountPaise - a.amountPaise);
  liabilityRows.sort((a, b) => b.amountPaise - a.amountPaise);

  const totalLiabilitiesAndProfitPaise = totalLiabilitiesPaise + pnl.netProfitPaise;
  const differencePaise = totalAssetsPaise - totalLiabilitiesAndProfitPaise;

  return {
    assetRows,
    liabilityRows,
    totalAssetsPaise,
    totalLiabilitiesPaise,
    netProfitPaise: pnl.netProfitPaise,
    totalLiabilitiesAndProfitPaise,
    differencePaise,
    isTallied: differencePaise === 0,
  };
}
