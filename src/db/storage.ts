import {Account, AccountType, TransactionEntry, TransactionType} from '../types/accounting';
import {startOfTodayMillis} from '../utils/currency';

const DB_NAME = 'folio360_ledger_db';
const DB_VERSION = 1;
const STORE_ACCOUNTS = 'accounts';
const STORE_TRANSACTIONS = 'transactions';
const STORE_META = 'meta';

const LS_FALLBACK_KEY = 'folio360_fallback_db_v1';

export interface DatabaseState {
  accounts: Account[];
  transactions: TransactionEntry[];
}

function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export {generateId};

function buildInitialSeedData(): DatabaseState {
  const now = Date.now();
  const today = startOfTodayMillis();
  const dayMs = 24 * 60 * 60 * 1000;

  const accHdfc: Account = {
    id: 'acc_hdfc_savings',
    name: 'HDFC Savings',
    type: AccountType.Asset,
    openingBalancePaise: 0,
    openingBalanceDateMillis: 0,
    amountLimitPaise: 0,
    createdAt: now - 30 * dayMs,
  };
  const accCash: Account = {
    id: 'acc_cash_hand',
    name: 'Cash in Hand',
    type: AccountType.Asset,
    openingBalancePaise: 0,
    openingBalanceDateMillis: 0,
    amountLimitPaise: 0,
    createdAt: now - 29 * dayMs,
  };
  const accMf: Account = {
    id: 'acc_mutual_funds',
    name: 'Mutual Funds SIP',
    type: AccountType.Asset,
    openingBalancePaise: 0,
    openingBalanceDateMillis: 0,
    amountLimitPaise: 0,
    createdAt: now - 28 * dayMs,
  };
  const accCard: Account = {
    id: 'acc_icici_card',
    name: 'ICICI Credit Card',
    type: AccountType.Liability,
    openingBalancePaise: 0,
    openingBalanceDateMillis: 0,
    amountLimitPaise: 0,
    createdAt: now - 27 * dayMs,
  };
  const accSalary: Account = {
    id: 'acc_salary',
    name: 'Salary Income',
    type: AccountType.Income,
    openingBalancePaise: 0,
    openingBalanceDateMillis: 0,
    amountLimitPaise: 0,
    createdAt: now - 26 * dayMs,
  };
  const accDividends: Account = {
    id: 'acc_dividends',
    name: 'Interest & Dividends',
    type: AccountType.Income,
    openingBalancePaise: 0,
    openingBalanceDateMillis: 0,
    amountLimitPaise: 0,
    createdAt: now - 25 * dayMs,
  };
  const accHousehold: Account = {
    id: 'acc_household',
    name: 'Household Expenses',
    type: AccountType.Expense,
    openingBalancePaise: 0,
    openingBalanceDateMillis: 0,
    amountLimitPaise: 0,
    createdAt: now - 24 * dayMs,
  };
  const accUtilities: Account = {
    id: 'acc_utilities',
    name: 'Utilities & Bills',
    type: AccountType.Expense,
    openingBalancePaise: 0,
    openingBalanceDateMillis: 0,
    amountLimitPaise: 0,
    createdAt: now - 23 * dayMs,
  };

  const accounts: Account[] = [
    accHdfc,
    accCash,
    accMf,
    accCard,
    accSalary,
    accDividends,
    accHousehold,
    accUtilities,
  ];

  // Strictly balanced double-entry starter vouchers
  const vouchers: Array<{
    id: string;
    dateMillis: number;
    createdAt: number;
    lines: Array<{accountId: string; type: TransactionType; amountPaise: number; narration: string}>;
  }> = [
    {
      id: 'vch_salary_01',
      dateMillis: today - 24 * dayMs,
      createdAt: now - 24 * dayMs,
      lines: [
        {
          accountId: accHdfc.id,
          type: TransactionType.Debit,
          amountPaise: 12500000,
          narration: 'Monthly salary credited to HDFC Savings',
        },
        {
          accountId: accSalary.id,
          type: TransactionType.Credit,
          amountPaise: 12500000,
          narration: 'Salary income received for December',
        },
      ],
    },
    {
      id: 'vch_sip_02',
      dateMillis: today - 19 * dayMs,
      createdAt: now - 19 * dayMs,
      lines: [
        {
          accountId: accMf.id,
          type: TransactionType.Debit,
          amountPaise: 2500000,
          narration: 'Nifty 50 Index Fund monthly SIP investment',
        },
        {
          accountId: accHdfc.id,
          type: TransactionType.Credit,
          amountPaise: 2500000,
          narration: 'Auto-debit from HDFC Savings for SIP',
        },
      ],
    },
    {
      id: 'vch_atm_03',
      dateMillis: today - 14 * dayMs,
      createdAt: now - 14 * dayMs,
      lines: [
        {
          accountId: accCash.id,
          type: TransactionType.Debit,
          amountPaise: 1000000,
          narration: 'Cash withdrawn from ATM for daily expenses',
        },
        {
          accountId: accHdfc.id,
          type: TransactionType.Credit,
          amountPaise: 1000000,
          narration: 'ATM withdrawal via debit card',
        },
      ],
    },
    {
      id: 'vch_groceries_04',
      dateMillis: today - 8 * dayMs,
      createdAt: now - 8 * dayMs,
      lines: [
        {
          accountId: accHousehold.id,
          type: TransactionType.Debit,
          amountPaise: 1425000,
          narration: 'Monthly groceries and pantry supplies',
        },
        {
          accountId: accCard.id,
          type: TransactionType.Credit,
          amountPaise: 1425000,
          narration: 'Paid via ICICI Credit Card',
        },
      ],
    },
    {
      id: 'vch_utilities_05',
      dateMillis: today - 4 * dayMs,
      createdAt: now - 4 * dayMs,
      lines: [
        {
          accountId: accUtilities.id,
          type: TransactionType.Debit,
          amountPaise: 485000,
          narration: 'Electricity and fiber broadband bill',
        },
        {
          accountId: accCard.id,
          type: TransactionType.Credit,
          amountPaise: 485000,
          narration: 'Utility bill charged to ICICI Credit Card',
        },
      ],
    },
    {
      id: 'vch_interest_06',
      dateMillis: today - 2 * dayMs,
      createdAt: now - 2 * dayMs,
      lines: [
        {
          accountId: accHdfc.id,
          type: TransactionType.Debit,
          amountPaise: 325000,
          narration: 'Quarterly savings bank interest credited',
        },
        {
          accountId: accDividends.id,
          type: TransactionType.Credit,
          amountPaise: 325000,
          narration: 'Savings account interest income',
        },
      ],
    },
    {
      id: 'vch_fresh_07',
      dateMillis: today,
      createdAt: now - 3600000,
      lines: [
        {
          accountId: accHousehold.id,
          type: TransactionType.Debit,
          amountPaise: 245000,
          narration: 'Fresh vegetables, dairy and bakery items',
        },
        {
          accountId: accCash.id,
          type: TransactionType.Credit,
          amountPaise: 245000,
          narration: 'Paid in cash at local market',
        },
      ],
    },
  ];

  const transactions: TransactionEntry[] = [];
  for (const v of vouchers) {
    v.lines.forEach((line, idx) => {
      transactions.push({
        id: `${v.id}_line_${idx + 1}`,
        voucherGroupId: v.id,
        accountId: line.accountId,
        type: line.type,
        amountPaise: line.amountPaise,
        narration: line.narration,
        dateMillis: v.dateMillis,
        createdAt: v.createdAt + idx,
      });
    });
  }

  return {accounts, transactions};
}

let cachedDbPromise: Promise<IDBDatabase> | null = null;
let useFallbackOnly = false;

function openDB(): Promise<IDBDatabase> {
  if (useFallbackOnly || typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB unavailable'));
  }
  if (cachedDbPromise) return cachedDbPromise;

  cachedDbPromise = new Promise((resolve, reject) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_ACCOUNTS)) {
          db.createObjectStore(STORE_ACCOUNTS, {keyPath: 'id'});
        }
        if (!db.objectStoreNames.contains(STORE_TRANSACTIONS)) {
          const txStore = db.createObjectStore(STORE_TRANSACTIONS, {keyPath: 'id'});
          txStore.createIndex('by_account', 'accountId', {unique: false});
          txStore.createIndex('by_voucher', 'voucherGroupId', {unique: false});
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, {keyPath: 'key'});
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        useFallbackOnly = true;
        reject(request.error || new Error('IndexedDB open failed'));
      };
    } catch (err) {
      useFallbackOnly = true;
      reject(err);
    }
  });

  return cachedDbPromise;
}

function readFallback(): DatabaseState & {seeded?: boolean} {
  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (!raw) return {accounts: [], transactions: [], seeded: false};
    const parsed = JSON.parse(raw);
    return {
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      seeded: Boolean(parsed.seeded),
    };
  } catch {
    return {accounts: [], transactions: [], seeded: false};
  }
}

function writeFallback(state: DatabaseState, seeded = true): void {
  try {
    localStorage.setItem(
      LS_FALLBACK_KEY,
      JSON.stringify({accounts: state.accounts, transactions: state.transactions, seeded})
    );
  } catch {
    // Ignore storage quota errors silently
  }
}

function reqPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

let serverAvailableCache: boolean | null = null;

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {'Content-Type': 'application/json', ...(init?.headers || {})},
    ...init,
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(
      typeof (errBody as {error?: unknown}).error === 'string'
        ? (errBody as {error: string}).error
        : `Request failed (${res.status})`
    );
  }
  return (await res.json()) as T;
}

async function isServerReachable(): Promise<boolean> {
  if (serverAvailableCache !== null) return serverAvailableCache;
  try {
    const res = await fetch('/api/health', {cache: 'no-store'});
    if (!res.ok) {
      serverAvailableCache = false;
      return false;
    }
    const data = (await res.json()) as {ok?: boolean};
    serverAvailableCache = Boolean(data.ok);
    return serverAvailableCache;
  } catch {
    serverAvailableCache = false;
    return false;
  }
}

async function saveLocalMirror(state: DatabaseState): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction([STORE_ACCOUNTS, STORE_TRANSACTIONS, STORE_META], 'readwrite');
    const accStore = tx.objectStore(STORE_ACCOUNTS);
    const entryStore = tx.objectStore(STORE_TRANSACTIONS);
    const metaStore = tx.objectStore(STORE_META);

    accStore.clear();
    entryStore.clear();

    for (const acc of state.accounts) {
      accStore.put(acc);
    }
    for (const entry of state.transactions) {
      entryStore.put(entry);
    }
    metaStore.put({key: 'seeded', value: true, updatedAt: Date.now()});

    await txDone(tx);
  } catch {
    writeFallback(state, true);
  }
}

export async function loadDatabase(): Promise<DatabaseState> {
  if (await isServerReachable()) {
    const remote = await fetchJson<DatabaseState>('/api/db', {cache: 'no-store'});
    const state: DatabaseState = {
      accounts: Array.isArray(remote.accounts)
        ? remote.accounts.sort((a, b) => a.createdAt - b.createdAt)
        : [],
      transactions: Array.isArray(remote.transactions) ? remote.transactions : [],
    };
    await saveLocalMirror(state);
    return state;
  }

  try {
    const db = await openDB();
    const tx = db.transaction([STORE_ACCOUNTS, STORE_TRANSACTIONS, STORE_META], 'readonly');
    const seededRecord = await reqPromise(tx.objectStore(STORE_META).get('seeded'));
    const accounts = (await reqPromise(tx.objectStore(STORE_ACCOUNTS).getAll())) as Account[];
    const transactions = (await reqPromise(
      tx.objectStore(STORE_TRANSACTIONS).getAll()
    )) as TransactionEntry[];

    if (!seededRecord && accounts.length === 0 && transactions.length === 0) {
      const seed = buildInitialSeedData();
      await saveLocalMirror(seed);
      return seed;
    }

    return {
      accounts: accounts.sort((a, b) => a.createdAt - b.createdAt),
      transactions,
    };
  } catch {
    const fb = readFallback();
    if (!fb.seeded && fb.accounts.length === 0 && fb.transactions.length === 0) {
      const seed = buildInitialSeedData();
      writeFallback(seed, true);
      return seed;
    }
    return {accounts: fb.accounts, transactions: fb.transactions};
  }
}

export async function putAccount(account: Account): Promise<void> {
  if (await isServerReachable()) {
    await fetchJson(`/api/accounts/${encodeURIComponent(account.id)}`, {
      method: 'PUT',
      body: JSON.stringify(account),
    });
  }

  try {
    const db = await openDB();
    const tx = db.transaction(STORE_ACCOUNTS, 'readwrite');
    tx.objectStore(STORE_ACCOUNTS).put(account);
    await txDone(tx);
  } catch {
    const fb = readFallback();
    const idx = fb.accounts.findIndex((a) => a.id === account.id);
    if (idx >= 0) fb.accounts[idx] = account;
    else fb.accounts.push(account);
    writeFallback(fb, true);
  }
}

export async function removeAccount(accountId: string): Promise<void> {
  if (await isServerReachable()) {
    await fetchJson(`/api/accounts/${encodeURIComponent(accountId)}`, {
      method: 'DELETE',
    });
  }

  try {
    const db = await openDB();
    const tx = db.transaction(STORE_ACCOUNTS, 'readwrite');
    tx.objectStore(STORE_ACCOUNTS).delete(accountId);
    await txDone(tx);
  } catch {
    const fb = readFallback();
    fb.accounts = fb.accounts.filter((a) => a.id !== accountId);
    writeFallback(fb, true);
  }
}

export async function saveVoucherAtomic(
  newEntries: TransactionEntry[],
  replaceVoucherGroupId?: string
): Promise<void> {
  if (await isServerReachable()) {
    await fetchJson('/api/vouchers', {
      method: 'POST',
      body: JSON.stringify({entries: newEntries, replaceVoucherGroupId}),
    });
  }

  try {
    const db = await openDB();
    const tx = db.transaction(STORE_TRANSACTIONS, 'readwrite');
    const store = tx.objectStore(STORE_TRANSACTIONS);

    if (replaceVoucherGroupId) {
      const idx = store.index('by_voucher');
      const existing = (await reqPromise(idx.getAllKeys(replaceVoucherGroupId))) as IDBValidKey[];
      for (const k of existing) {
        store.delete(k);
      }
    }

    for (const entry of newEntries) {
      store.put(entry);
    }

    await txDone(tx);
  } catch {
    const fb = readFallback();
    if (replaceVoucherGroupId) {
      fb.transactions = fb.transactions.filter(
        (t) => t.voucherGroupId !== replaceVoucherGroupId
      );
    }
    fb.transactions.push(...newEntries);
    writeFallback(fb, true);
  }
}

export async function deleteVoucherGroupsAtomic(voucherGroupIds: string[]): Promise<void> {
  const idSet = new Set(voucherGroupIds);
  if (idSet.size === 0) return;

  if (await isServerReachable()) {
    await fetchJson('/api/vouchers/delete', {
      method: 'POST',
      body: JSON.stringify({voucherGroupIds}),
    });
  }

  try {
    const db = await openDB();
    const tx = db.transaction(STORE_TRANSACTIONS, 'readwrite');
    const store = tx.objectStore(STORE_TRANSACTIONS);
    const all = (await reqPromise(store.getAll())) as TransactionEntry[];
    for (const e of all) {
      if (idSet.has(e.voucherGroupId)) {
        store.delete(e.id);
      }
    }
    await txDone(tx);
  } catch {
    const fb = readFallback();
    fb.transactions = fb.transactions.filter((t) => !idSet.has(t.voucherGroupId));
    writeFallback(fb, true);
  }
}

export async function replaceDatabase(state: DatabaseState): Promise<void> {
  if (await isServerReachable()) {
    await fetchJson('/api/db/replace', {
      method: 'POST',
      body: JSON.stringify(state),
    });
  }

  await saveLocalMirror(state);
}

