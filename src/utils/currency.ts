/**
 * Strict integer paise currency utilities with Indian numbering system formatting.
 * No floating-point arithmetic is used on monetary balances.
 */

const indianIntFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

/**
 * Formats integer paise into Indian Rupee string, e.g.:
 *  12500000 -> "₹1,25,000.00"
 * -12500000 -> "-₹1,25,000.00"
 */
export function formatINR(paise: number, options?: {showPlus?: boolean; omitSymbol?: boolean}): string {
  const safePaise = Math.trunc(Number.isFinite(paise) ? paise : 0);
  const isNegative = safePaise < 0;
  const absPaise = Math.abs(safePaise);
  const rupees = Math.floor(absPaise / 100);
  const frac = absPaise % 100;
  const formattedInt = indianIntFormatter.format(rupees);
  const formattedFrac = frac.toString().padStart(2, '0');
  const symbol = options?.omitSymbol ? '' : '₹';

  if (isNegative) {
    return `-${symbol}${formattedInt}.${formattedFrac}`;
  }
  if (options?.showPlus && safePaise > 0) {
    return `+${symbol}${formattedInt}.${formattedFrac}`;
  }
  return `${symbol}${formattedInt}.${formattedFrac}`;
}

/**
 * Converts integer paise to editable plain decimal string (without commas or symbol).
 * e.g. 125050 -> "1250.50"
 */
export function paiseToInputString(paise: number): string {
  const safePaise = Math.trunc(Number.isFinite(paise) ? paise : 0);
  const isNegative = safePaise < 0;
  const abs = Math.abs(safePaise);
  const rupees = Math.floor(abs / 100);
  const frac = abs % 100;
  return `${isNegative ? '-' : ''}${rupees}.${frac.toString().padStart(2, '0')}`;
}

/**
 * Parses a user-entered rupee string (with optional commas, spaces, ₹ symbol)
 * strictly into integer paise without floating-point errors.
 * Returns null if invalid.
 */
export function parseRupeesToPaise(raw: string): number | null {
  const cleaned = raw.replace(/[₹,\s]/g, '').trim();
  if (!cleaned) return null;
  const match = /^([+-])?(\d+)(?:\.(\d*))?$/.exec(cleaned);
  if (!match) return null;

  const sign = match[1] === '-' ? -1 : 1;
  const intPart = match[2];
  const fracRaw = match[3] ?? '';

  if (intPart.length > 13) return null; // Prevent JS safe integer overflow

  const rupees = parseInt(intPart, 10);
  let paiseFrac = 0;
  if (fracRaw.length === 0) {
    paiseFrac = 0;
  } else if (fracRaw.length === 1) {
    paiseFrac = parseInt(fracRaw, 10) * 10;
  } else if (fracRaw.length === 2) {
    paiseFrac = parseInt(fracRaw, 10);
  } else {
    // Disallow more than 2 decimal places or round strictly by string digits
    const firstTwo = parseInt(fracRaw.slice(0, 2), 10);
    const third = parseInt(fracRaw[2], 10);
    paiseFrac = third >= 5 ? firstTwo + 1 : firstTwo;
  }

  const total = sign * (rupees * 100 + paiseFrac);
  if (!Number.isSafeInteger(total)) return null;
  return total;
}

/**
 * Formats epoch millis to dd/MM/yy (e.g. 29/12/26)
 */
export function formatDateShort(millis: number): string {
  if (!millis) return '—';
  const d = new Date(millis);
  if (Number.isNaN(d.getTime())) return '—';
  const dd = d.getDate().toString().padStart(2, '0');
  const mm = (d.getMonth() + 1).toString().padStart(2, '0');
  const yy = (d.getFullYear() % 100).toString().padStart(2, '0');
  return `${dd}/${mm}/${yy}`;
}

/**
 * Formats epoch millis to dd MMM yyyy (e.g. 29 Dec 2026)
 */
export function formatDateMedium(millis: number): string {
  if (!millis) return '—';
  const d = new Date(millis);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Formats epoch millis or Date to YYYY-MM-DD for <input type="date"> in local time
 */
export function toDateInputValue(millis: number): string {
  const d = new Date(millis);
  if (Number.isNaN(d.getTime())) return toDateInputValue(Date.now());
  const yyyy = d.getFullYear();
  const mm = (d.getMonth() + 1).toString().padStart(2, '0');
  const dd = d.getDate().toString().padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Parses YYYY-MM-DD string into local start-of-day epoch millis
 */
export function fromDateInputValue(value: string): number {
  const parts = value.split('-');
  if (parts.length !== 3) return startOfTodayMillis();
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  return new Date(y, m, d, 12, 0, 0, 0).getTime();
}

export function startOfTodayMillis(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0).getTime();
}

export function getStartOfDayMillis(millis: number): number {
  const d = new Date(millis);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime();
}

export function getEndOfDayMillis(millis: number): number {
  const d = new Date(millis);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();
}

export function makeFileTimestamp(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = (date.getMonth() + 1).toString().padStart(2, '0');
  const dd = date.getDate().toString().padStart(2, '0');
  const hh = date.getHours().toString().padStart(2, '0');
  const min = date.getMinutes().toString().padStart(2, '0');
  return `${yyyy}${mm}${dd}_${hh}${min}`;
}

export function formatTimestampReadable(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function sanitizeFileName(name: string): string {
  return name.trim().replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'Account';
}
