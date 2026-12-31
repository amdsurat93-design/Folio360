import express from 'express';
import type {Request, Response} from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {fileURLToPath} from 'url';

type AccountTypeValue = 'Asset' | 'Liability' | 'Income' | 'Expense';
type TransactionTypeValue = 'Debit' | 'Credit';

interface AccountRecord {
  id: string;
  name: string;
  type: AccountTypeValue;
  openingBalancePaise: number;
  openingBalanceDateMillis: number;
  amountLimitPaise: number;
  createdAt: number;
}

interface TransactionRecord {
  id: string;
  voucherGroupId: string;
  accountId: string;
  type: TransactionTypeValue;
  amountPaise: number;
  narration: string;
  dateMillis: number;
  createdAt: number;
}

interface DatabasePayload {
  accounts: AccountRecord[];
  transactions: TransactionRecord[];
  updatedAt: number;
}

const VALID_ACCOUNT_TYPES = new Set<string>(['Asset', 'Liability', 'Income', 'Expense']);
const VALID_TX_TYPES = new Set<string>(['Debit', 'Credit']);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const LOCAL_ONLY = process.env.LOCAL_ONLY === 'true';
const DATA_DIR = path.resolve(process.env.FOLIO360_DATA_DIR || path.join(__dirname, 'data'));
const DB_FILE = path.join(DATA_DIR, 'folio360-db.json');
const DB_BACKUP_FILE = path.join(DATA_DIR, 'folio360-db.backup.json');
const DB_TEMP_FILE = path.join(DATA_DIR, 'folio360-db.tmp.json');

function startOfTodayMillis(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

function buildSeedDatabase(): DatabasePayload {
  const now = Date.now();
  const today = startOfTodayMillis();
  const dayMs = 24 * 60 * 60 * 1000;

  const accounts: AccountRecord[] = [
    {id: 'acc_hdfc_savings', name: 'HDFC Savings', type: 'Asset', openingBalancePaise: 0, openingBalanceDateMillis: 0, amountLimitPaise: 0, createdAt: now - 30 * dayMs},
    {id: 'acc_cash_hand', name: 'Cash in Hand', type: 'Asset', openingBalancePaise: 0, openingBalanceDateMillis: 0, amountLimitPaise: 0, createdAt: now - 29 * dayMs},
    {id: 'acc_mutual_funds', name: 'Mutual Funds SIP', type: 'Asset', openingBalancePaise: 0, openingBalanceDateMillis: 0, amountLimitPaise: 0, createdAt: now - 28 * dayMs},
    {id: 'acc_icici_card', name: 'ICICI Credit Card', type: 'Liability', openingBalancePaise: 0, openingBalanceDateMillis: 0, amountLimitPaise: 0, createdAt: now - 27 * dayMs},
    {id: 'acc_salary', name: 'Salary Income', type: 'Income', openingBalancePaise: 0, openingBalanceDateMillis: 0, amountLimitPaise: 0, createdAt: now - 26 * dayMs},
    {id: 'acc_dividends', name: 'Interest & Dividends', type: 'Income', openingBalancePaise: 0, openingBalanceDateMillis: 0, amountLimitPaise: 0, createdAt: now - 25 * dayMs},
    {id: 'acc_household', name: 'Household Expenses', type: 'Expense', openingBalancePaise: 0, openingBalanceDateMillis: 0, amountLimitPaise: 0, createdAt: now - 24 * dayMs},
    {id: 'acc_utilities', name: 'Utilities & Bills', type: 'Expense', openingBalancePaise: 0, openingBalanceDateMillis: 0, amountLimitPaise: 0, createdAt: now - 23 * dayMs},
  ];

  const vouchers: Array<{
    id: string;
    dateMillis: number;
    createdAt: number;
    lines: Array<{accountId: string; type: TransactionTypeValue; amountPaise: number; narration: string}>;
  }> = [
    {
      id: 'vch_salary_01',
      dateMillis: today - 24 * dayMs,
      createdAt: now - 24 * dayMs,
      lines: [
        {accountId: 'acc_hdfc_savings', type: 'Debit', amountPaise: 12500000, narration: 'Monthly salary credited to HDFC Savings'},
        {accountId: 'acc_salary', type: 'Credit', amountPaise: 12500000, narration: 'Salary income received for December'},
      ],
    },
    {
      id: 'vch_sip_02',
      dateMillis: today - 19 * dayMs,
      createdAt: now - 19 * dayMs,
      lines: [
        {accountId: 'acc_mutual_funds', type: 'Debit', amountPaise: 2500000, narration: 'Nifty 50 Index Fund monthly SIP investment'},
        {accountId: 'acc_hdfc_savings', type: 'Credit', amountPaise: 2500000, narration: 'Auto-debit from HDFC Savings for SIP'},
      ],
    },
    {
      id: 'vch_atm_03',
      dateMillis: today - 14 * dayMs,
      createdAt: now - 14 * dayMs,
      lines: [
        {accountId: 'acc_cash_hand', type: 'Debit', amountPaise: 1000000, narration: 'Cash withdrawn from ATM for daily expenses'},
        {accountId: 'acc_hdfc_savings', type: 'Credit', amountPaise: 1000000, narration: 'ATM withdrawal via debit card'},
      ],
    },
    {
      id: 'vch_groceries_04',
      dateMillis: today - 8 * dayMs,
      createdAt: now - 8 * dayMs,
      lines: [
        {accountId: 'acc_household', type: 'Debit', amountPaise: 1425000, narration: 'Monthly groceries and pantry supplies'},
        {accountId: 'acc_icici_card', type: 'Credit', amountPaise: 1425000, narration: 'Paid via ICICI Credit Card'},
      ],
    },
    {
      id: 'vch_utilities_05',
      dateMillis: today - 4 * dayMs,
      createdAt: now - 4 * dayMs,
      lines: [
        {accountId: 'acc_utilities', type: 'Debit', amountPaise: 485000, narration: 'Electricity and fiber broadband bill'},
        {accountId: 'acc_icici_card', type: 'Credit', amountPaise: 485000, narration: 'Utility bill charged to ICICI Credit Card'},
      ],
    },
    {
      id: 'vch_interest_06',
      dateMillis: today - 2 * dayMs,
      createdAt: now - 2 * dayMs,
      lines: [
        {accountId: 'acc_hdfc_savings', type: 'Debit', amountPaise: 325000, narration: 'Quarterly savings bank interest credited'},
        {accountId: 'acc_dividends', type: 'Credit', amountPaise: 325000, narration: 'Savings account interest income'},
      ],
    },
    {
      id: 'vch_fresh_07',
      dateMillis: today,
      createdAt: now - 3600000,
      lines: [
        {accountId: 'acc_household', type: 'Debit', amountPaise: 245000, narration: 'Fresh vegetables, dairy and bakery items'},
        {accountId: 'acc_cash_hand', type: 'Credit', amountPaise: 245000, narration: 'Paid in cash at local market'},
      ],
    },
  ];

  const transactions: TransactionRecord[] = [];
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

  return {accounts, transactions, updatedAt: now};
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
}

function sanitizeAccount(raw: unknown): AccountRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' ? obj.id.trim().slice(0, 128) : '';
  const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 200) : '';
  const type = typeof obj.type === 'string' ? obj.type : '';
  if (!id || !name || !VALID_ACCOUNT_TYPES.has(type)) return null;

  return {
    id,
    name,
    type: type as AccountTypeValue,
    openingBalancePaise: Number.isFinite(Number(obj.openingBalancePaise))
      ? Math.trunc(Number(obj.openingBalancePaise))
      : 0,
    openingBalanceDateMillis: Number.isFinite(Number(obj.openingBalanceDateMillis))
      ? Math.trunc(Number(obj.openingBalanceDateMillis))
      : 0,
    amountLimitPaise: 0,
    createdAt: Number.isFinite(Number(obj.createdAt))
      ? Math.trunc(Number(obj.createdAt))
      : Date.now(),
  };
}

function sanitizeTransaction(raw: unknown): TransactionRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' ? obj.id.trim().slice(0, 128) : '';
  const voucherGroupId =
    typeof obj.voucherGroupId === 'string' ? obj.voucherGroupId.trim().slice(0, 128) : '';
  const accountId = typeof obj.accountId === 'string' ? obj.accountId.trim().slice(0, 128) : '';
  const type = typeof obj.type === 'string' ? obj.type : '';
  const amountPaise = Math.trunc(Number(obj.amountPaise));
  if (!id || !voucherGroupId || !accountId || !VALID_TX_TYPES.has(type)) return null;
  if (!Number.isFinite(amountPaise) || amountPaise <= 0) return null;

  return {
    id,
    voucherGroupId,
    accountId,
    type: type as TransactionTypeValue,
    amountPaise,
    narration: typeof obj.narration === 'string' ? obj.narration.trim().slice(0, 1000) : '',
    dateMillis: Number.isFinite(Number(obj.dateMillis))
      ? Math.trunc(Number(obj.dateMillis))
      : startOfTodayMillis(),
    createdAt: Number.isFinite(Number(obj.createdAt))
      ? Math.trunc(Number(obj.createdAt))
      : Date.now(),
  };
}

function writeDatabaseAtomic(payload: DatabasePayload): void {
  ensureDataDir();
  if (fs.existsSync(DB_FILE)) {
    fs.copyFileSync(DB_FILE, DB_BACKUP_FILE);
  }
  const nextPayload: DatabasePayload = {
    accounts: payload.accounts,
    transactions: payload.transactions,
    updatedAt: Date.now(),
  };
  fs.writeFileSync(DB_TEMP_FILE, JSON.stringify(nextPayload, null, 2), 'utf8');
  fs.renameSync(DB_TEMP_FILE, DB_FILE);
}

function readDatabase(): DatabasePayload {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    const seed = buildSeedDatabase();
    writeDatabaseAtomic(seed);
    return seed;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabasePayload>;
    const accounts = Array.isArray(parsed.accounts)
      ? parsed.accounts.map(sanitizeAccount).filter((a): a is AccountRecord => a !== null)
      : [];
    const transactions = Array.isArray(parsed.transactions)
      ? parsed.transactions
          .map(sanitizeTransaction)
          .filter((t): t is TransactionRecord => t !== null)
      : [];

    accounts.sort((a, b) => a.createdAt - b.createdAt);
    return {
      accounts,
      transactions,
      updatedAt: Number.isFinite(Number(parsed.updatedAt)) ? Number(parsed.updatedAt) : Date.now(),
    };
  } catch {
    if (fs.existsSync(DB_BACKUP_FILE)) {
      try {
        const raw = fs.readFileSync(DB_BACKUP_FILE, 'utf8');
        const parsed = JSON.parse(raw) as Partial<DatabasePayload>;
        const recovered: DatabasePayload = {
          accounts: Array.isArray(parsed.accounts)
            ? parsed.accounts.map(sanitizeAccount).filter((a): a is AccountRecord => a !== null)
            : [],
          transactions: Array.isArray(parsed.transactions)
            ? parsed.transactions
                .map(sanitizeTransaction)
                .filter((t): t is TransactionRecord => t !== null)
            : [],
          updatedAt: Date.now(),
        };
        writeDatabaseAtomic(recovered);
        return recovered;
      } catch {
        // Backup was also unreadable; fall back to clean seed below.
      }
    }
    const seed = buildSeedDatabase();
    writeDatabaseAtomic(seed);
    return seed;
  }
}

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    value = ((value << 8) | n) >>> 0;
  }
  return value >>> 0;
}

function isPrivateIpv4(ip: string): boolean {
  const n = ipv4ToInt(ip);
  if (n === null) return false;
  const a = (n >>> 24) & 255;
  const b = (n >>> 16) & 255;
  return (
    a === 10 ||
    a === 127 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254)
  );
}

function normalizeRemoteAddress(raw: string | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim().toLowerCase();
  if (trimmed.startsWith('::ffff:')) return trimmed.slice(7);
  return trimmed;
}

function isSameLocalNetwork(rawRemote: string | undefined): boolean {
  const ip = normalizeRemoteAddress(rawRemote);
  if (!ip) return false;

  // Always allow the server phone itself
  if (ip === '127.0.0.1' || ip === '::1' || ip.startsWith('127.')) {
    return true;
  }

  // IPv4: must be private AND inside one of this phone's active local subnets
  const clientInt = ipv4ToInt(ip);
  if (clientInt !== null) {
    if (!isPrivateIpv4(ip)) return false;

    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
      const list = interfaces[name];
      if (!list) continue;
      for (const info of list) {
        if (info.family !== 'IPv4' || info.internal) continue;
        if (!isPrivateIpv4(info.address)) continue;
        const ifaceInt = ipv4ToInt(info.address);
        const maskInt = ipv4ToInt(info.netmask);
        if (ifaceInt !== null && maskInt !== null) {
          if ((clientInt & maskInt) === (ifaceInt & maskInt)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  // IPv6: allow only link-local (fe80::/10) or unique-local (fc00::/7)
  const cleanV6 = ip.split('%')[0];
  return (
    /^fe[89ab][0-9a-f]:/.test(cleanV6) ||
    /^f[cd][0-9a-f]{2}:/.test(cleanV6)
  );
}

function getLocalLanAddresses(): string[] {
  const urls: string[] = [];
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    const list = interfaces[name];
    if (!list) continue;
    for (const info of list) {
      if (info.family === 'IPv4' && !info.internal) {
        if (LOCAL_ONLY && !isPrivateIpv4(info.address)) continue;
        urls.push(`http://${info.address}:${PORT}`);
      }
    }
  }
  return Array.from(new Set(urls)).sort();
}

function getSafePublicUrl(): string | null {
  if (LOCAL_ONLY) return null;
  const raw = (process.env.PUBLIC_URL || '').trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().replace(/\/$/, '');
    }
    return null;
  } catch {
    return null;
  }
}

async function startServer(): Promise<void> {
  const app = express();
  if (!LOCAL_ONLY) {
    app.set('trust proxy', 1);
  }

  if (LOCAL_ONLY) {
    app.use((req: Request, res: Response, next) => {
      const hasProxyHeader = Boolean(
        req.headers['cf-connecting-ip'] ||
          req.headers['true-client-ip'] ||
          req.headers['x-forwarded-for']
      );
      if (hasProxyHeader || !isSameLocalNetwork(req.socket.remoteAddress)) {
        res.status(403).json({
          error: 'Access blocked: sirf same Wi-Fi / Hotspot network ke devices allowed hain.',
        });
        return;
      }
      next();
    });
  }

  app.use(express.json({limit: '10mb'}));

  // Ensure DB file exists immediately on boot
  readDatabase();

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ok: true, dbFile: path.basename(DB_FILE)});
  });

  app.get('/api/server-info', (_req: Request, res: Response) => {
    res.json({
      port: PORT,
      localUrls: getLocalLanAddresses(),
      publicUrl: getSafePublicUrl(),
      dynamicIpWatch: true,
      localOnly: LOCAL_ONLY,
    });
  });

  app.get('/api/db', (_req: Request, res: Response) => {
    const db = readDatabase();
    res.json({accounts: db.accounts, transactions: db.transactions});
  });

  app.put('/api/accounts/:id', (req: Request, res: Response) => {
    const paramId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    const candidate = sanitizeAccount({...req.body, id: paramId});
    if (!candidate) {
      res.status(400).json({error: 'Invalid account data.'});
      return;
    }

    const db = readDatabase();
    const idx = db.accounts.findIndex((a) => a.id === candidate.id);
    if (idx >= 0) db.accounts[idx] = candidate;
    else db.accounts.push(candidate);

    writeDatabaseAtomic(db);
    res.json({ok: true, account: candidate});
  });

  app.delete('/api/accounts/:id', (req: Request, res: Response) => {
    const paramId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!paramId) {
      res.status(400).json({error: 'Account id is required.'});
      return;
    }

    const db = readDatabase();
    const hasTx = db.transactions.some((t) => t.accountId === paramId);
    if (hasTx) {
      res.status(409).json({error: 'Cannot delete account with linked transactions.'});
      return;
    }

    db.accounts = db.accounts.filter((a) => a.id !== paramId);
    writeDatabaseAtomic(db);
    res.json({ok: true});
  });

  app.post('/api/vouchers', (req: Request, res: Response) => {
    const body = req.body as {entries?: unknown[]; replaceVoucherGroupId?: unknown};
    if (!Array.isArray(body.entries) || body.entries.length === 0) {
      res.status(400).json({error: 'Voucher entries are required.'});
      return;
    }

    const sanitized = body.entries
      .map(sanitizeTransaction)
      .filter((t): t is TransactionRecord => t !== null);
    if (sanitized.length !== body.entries.length) {
      res.status(400).json({error: 'One or more voucher entries are invalid.'});
      return;
    }

    const replaceId =
      typeof body.replaceVoucherGroupId === 'string' && body.replaceVoucherGroupId.trim()
        ? body.replaceVoucherGroupId.trim()
        : undefined;

    const db = readDatabase();
    const base = replaceId
      ? db.transactions.filter((t) => t.voucherGroupId !== replaceId)
      : db.transactions;
    db.transactions = [...base, ...sanitized];
    writeDatabaseAtomic(db);
    res.json({ok: true});
  });

  app.post('/api/vouchers/delete', (req: Request, res: Response) => {
    const body = req.body as {voucherGroupIds?: unknown[]};
    if (!Array.isArray(body.voucherGroupIds)) {
      res.status(400).json({error: 'voucherGroupIds array is required.'});
      return;
    }

    const idSet = new Set(
      body.voucherGroupIds.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    );
    if (idSet.size === 0) {
      res.json({ok: true});
      return;
    }

    const db = readDatabase();
    db.transactions = db.transactions.filter((t) => !idSet.has(t.voucherGroupId));
    writeDatabaseAtomic(db);
    res.json({ok: true});
  });

  app.post('/api/db/replace', (req: Request, res: Response) => {
    const body = req.body as {accounts?: unknown[]; transactions?: unknown[]};
    if (!Array.isArray(body.accounts) || !Array.isArray(body.transactions)) {
      res.status(400).json({error: 'accounts and transactions arrays are required.'});
      return;
    }

    const accounts = body.accounts
      .map(sanitizeAccount)
      .filter((a): a is AccountRecord => a !== null);
    const transactions = body.transactions
      .map(sanitizeTransaction)
      .filter((t): t is TransactionRecord => t !== null);

    writeDatabaseAtomic({accounts, transactions, updatedAt: Date.now()});
    res.json({ok: true, accounts: accounts.length, transactions: transactions.length});
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.join(__dirname, 'dist');

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    app.get('/', (_req: Request, res: Response) => {
      res.status(503).send('Build missing. Run "npm run build" first.');
    });
  }

  app.listen(PORT, HOST, () => {
    const publicUrl = getSafePublicUrl();
    let lastLanUrls = getLocalLanAddresses();

    console.log(`\nfolio360° server chal raha hai!`);
    console.log(`Database file: ${DB_FILE}`);
    console.log(`Local browser: http://localhost:${PORT}`);
    if (LOCAL_ONLY) {
      console.log(`Same-Network Lock: ON (sirf isi Wi-Fi / Hotspot ke devices open kar sakte hain).`);
    }
    if (publicUrl) {
      console.log(`Fixed / Tunnel link: ${publicUrl}`);
    }
    if (lastLanUrls.length === 0) {
      console.log(`Network IP abhi nahi mila (Wi-Fi / Hotspot on karein).`);
    } else {
      for (const url of lastLanUrls) {
        console.log(`Dusre mobile/PC se kholein: ${url}`);
      }
    }
    console.log(`Dynamic IP monitor chalu hai (IP change hone par naya link yahan dikhega).\n`);

    const watcher = setInterval(() => {
      const currentLanUrls = getLocalLanAddresses();
      if (currentLanUrls.join('|') !== lastLanUrls.join('|')) {
        lastLanUrls = currentLanUrls;
        const stamp = new Date().toLocaleTimeString();
        console.log(`[${stamp}] Phone ka IP change hua!`);
        if (currentLanUrls.length === 0) {
          console.log('  Abhi koi Wi-Fi / Hotspot IP active nahi hai.');
        } else {
          for (const url of currentLanUrls) {
            console.log(`  Naya link: ${url}`);
          }
        }
      }
    }, 15000);
    watcher.unref();
  });
}

startServer().catch((err) => {
  console.error('Server start error:', err);
  process.exit(1);
});
