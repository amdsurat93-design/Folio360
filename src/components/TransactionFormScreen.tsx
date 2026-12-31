import React, {useMemo, useState} from 'react';
import {AlertCircle, ArrowLeft, Trash2} from 'lucide-react';
import {Account, TransactionEntry, TransactionType} from '../types/accounting';
import {StagedVoucherLine, validateVoucherLines} from '../utils/accounting';
import {
  formatINR,
  fromDateInputValue,
  paiseToInputString,
  parseRupeesToPaise,
  startOfTodayMillis,
  toDateInputValue,
} from '../utils/currency';
import {generateId} from '../db/storage';
import {RadioDotOption} from './RadioDot';
import {FinacleMenuCommand, MenuShortcutBar} from './MenuShortcutBar';

interface TransactionFormScreenProps {
  accounts: Account[];
  allEntries: TransactionEntry[];
  menuCommands: FinacleMenuCommand[];
  onUnknownMenuCode: (code: string) => void;
  editVoucherGroupId?: string;
  presetAccountId?: string;
  onCancel: () => void;
  onSaveVoucher: (entries: TransactionEntry[], replaceVoucherGroupId?: string) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
  statusBanner?: React.ReactNode;
}

function makeLine(
  accountId: string,
  type: TransactionType,
  amountPaise: number | null = null,
  narration = ''
): StagedVoucherLine {
  return {
    key: generateId('ln'),
    accountId,
    type,
    amountInput: amountPaise !== null ? paiseToInputString(amountPaise) : '',
    amountPaise,
    narration,
  };
}

export const TransactionFormScreen: React.FC<TransactionFormScreenProps> = ({
  accounts,
  allEntries,
  menuCommands,
  onUnknownMenuCode,
  editVoucherGroupId,
  presetAccountId,
  onCancel,
  onSaveVoucher,
  onNotify,
  statusBanner,
}) => {
  const isEditing = Boolean(editVoucherGroupId);

  const initialData = useMemo(() => {
    if (editVoucherGroupId) {
      const existing = allEntries
        .filter((e) => e.voucherGroupId === editVoucherGroupId)
        .sort((a, b) => {
          if (a.type === b.type) return a.createdAt - b.createdAt;
          return a.type === TransactionType.Debit ? -1 : 1;
        });
      if (existing.length > 0) {
        return {
          dateValue: toDateInputValue(existing[0].dateMillis),
          lines: existing.map((e) =>
            makeLine(e.accountId, e.type, e.amountPaise, e.narration)
          ),
        };
      }
    }
    const firstAcc =
      presetAccountId && accounts.some((a) => a.id === presetAccountId)
        ? presetAccountId
        : accounts[0]?.id || '';
    const secondAcc = accounts.find((a) => a.id !== firstAcc)?.id || '';
    return {
      dateValue: toDateInputValue(startOfTodayMillis()),
      lines: [
        makeLine(firstAcc, TransactionType.Debit),
        makeLine(secondAcc, TransactionType.Credit),
      ],
    };
  }, [editVoucherGroupId, allEntries, presetAccountId, accounts]);

  const [dateValue, setDateValue] = useState(initialData.dateValue);
  const [lines, setLines] = useState<StagedVoucherLine[]>(initialData.lines);
  const [errors, setErrors] = useState<string[]>([]);
  const [statusMsg, setStatusMsg] = useState('');

  const totals = useMemo(() => {
    let debit = 0;
    let credit = 0;
    for (const line of lines) {
      if (line.amountPaise && line.amountPaise > 0) {
        if (line.type === TransactionType.Debit) debit += line.amountPaise;
        else credit += line.amountPaise;
      }
    }
    return {debit, credit, diff: debit - credit};
  }, [lines]);

  const updateLine = (key: string, patch: Partial<StagedVoucherLine>) => {
    setLines((prev) => prev.map((l) => (l.key === key ? {...l, ...patch} : l)));
    if (errors.length > 0) setErrors([]);
    if (statusMsg) setStatusMsg('');
  };

  const addLine = () => {
    const nextType =
      totals.debit > totals.credit ? TransactionType.Credit : TransactionType.Debit;
    const defaultDiff = Math.abs(totals.debit - totals.credit);
    const line = makeLine('', nextType, defaultDiff > 0 ? defaultDiff : null, '');
    setLines((prev) => [...prev, line]);
  };

  const removeLine = (key: string) => {
    if (lines.length <= 2) return;
    setLines((prev) => prev.filter((l) => l.key !== key));
    if (errors.length > 0) setErrors([]);
    setStatusMsg('');
    onNotify('Transaction line deleted successfully.', 'info');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateVoucherLines(
      lines,
      accounts,
      allEntries,
      editVoucherGroupId
    );
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      setStatusMsg('');
      return;
    }

    const voucherGroupId = editVoucherGroupId || generateId('vch');
    const dateMillis = fromDateInputValue(dateValue);
    const baseCreatedAt = Date.now();

    const newEntries: TransactionEntry[] = lines.map((line, idx) => ({
      id: generateId('tx'),
      voucherGroupId,
      accountId: line.accountId,
      type: line.type,
      amountPaise: line.amountPaise as number,
      narration: line.narration.trim(),
      dateMillis,
      createdAt: baseCreatedAt + idx,
    }));

    onSaveVoucher(newEntries, editVoucherGroupId);
    setErrors([]);
    setStatusMsg(
      isEditing
        ? 'Transaction updated successfully.'
        : 'Transaction created successfully.'
    );

    if (!isEditing) {
      const firstAcc =
        presetAccountId && accounts.some((a) => a.id === presetAccountId)
          ? presetAccountId
          : accounts[0]?.id || '';
      const secondAcc = accounts.find((a) => a.id !== firstAcc)?.id || '';
      setLines([
        makeLine(firstAcc, TransactionType.Debit),
        makeLine(secondAcc, TransactionType.Credit),
      ]);
    }
  };

  return (
    <div className="min-h-full flex flex-col bg-[#F1F1EE]">
      {/* Classic Finacle Navy Header */}
      <header className="sticky top-0 z-30 bg-[#1E4E79] border-b border-[#163B5C] pt-safe">
        <div className="max-w-4xl mx-auto px-2 sm:px-5 h-13 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={onCancel}
              aria-label="Go back"
              className="p-2 rounded-[2px] text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 min-w-[38px] min-h-[38px] flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-[10.5px] font-bold px-1.5 py-0.5 rounded-[2px] bg-[#1E4E79] text-white shrink-0">
                Ptm
              </span>
              <h1 className="text-[16px] sm:text-[17px] font-bold text-white truncate">
                {isEditing ? 'Modify Transaction' : 'Add Transaction'}
              </h1>
            </div>
          </div>

          <div className="hidden md:flex flex-1 justify-end px-2">
            <MenuShortcutBar commands={menuCommands} onUnknownCode={onUnknownMenuCode} />
          </div>
        </div>

        <div className="md:hidden px-3 pb-2.5">
          <MenuShortcutBar
            commands={menuCommands}
            compact
            onUnknownCode={onUnknownMenuCode}
          />
        </div>
      </header>

      {/* Finacle Function Header Strip */}
      <div className="classic-2005-subbar">
        <div className="max-w-4xl mx-auto px-3 sm:px-5 py-2 flex items-center justify-between gap-3 flex-wrap text-[12px]">
          <div className="flex items-center gap-4">
            <span>
              <span className="text-[#4B5563] font-semibold">Function: </span>
              <span className="font-bold text-[#111827]">
                {isEditing ? 'M - Modify' : 'A - Add'}
              </span>
            </span>
            <span>
              <span className="text-[#4B5563] font-semibold">Lines: </span>
              <span className="font-bold text-[#111827] tabular-nums">{lines.length}</span>
            </span>
          </div>
        </div>
      </div>

      {statusBanner && (
        <div className="bg-[#F1F1EE] border-b border-[#D1D5DB]">
          <div className="max-w-4xl mx-auto px-3 sm:px-5 py-1">{statusBanner}</div>
        </div>
      )}

      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-5 pt-3.5 pb-16">
        <form id="voucher-form" onSubmit={handleSubmit} className="space-y-3">
          {/* Voucher Date Panel */}
          <div className="rounded-[2px] border border-[#D1D5DB] bg-white p-3.5 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2.5">
              <span className="text-[12px] font-bold text-[#111827] whitespace-nowrap">
                Voucher Date <span className="text-[#A61B1B]">*</span>
              </span>
              <input
                type="date"
                value={dateValue}
                onChange={(e) => setDateValue(e.target.value)}
                required
                className="h-9 px-2.5 rounded-[2px] border border-[#D1D5DB] bg-white text-[13px] font-medium text-[#111827] focus:outline-none focus:border-[#374151] focus:ring-1 focus:ring-[#374151]"
              />
            </label>
          </div>

          {/* Staged Voucher Lines */}
          <div className="space-y-2.5">
            {lines.map((line, index) => {
              const isDebit = line.type === TransactionType.Debit;
              return (
                <section
                  key={line.key}
                  className="rounded-[2px] border border-[#D1D5DB] bg-white overflow-hidden"
                >
                  <div className="px-3.5 py-2 classic-2005-subbar flex items-center justify-between gap-2">
                    <span className="text-[12px] font-bold text-[#111827]">
                      Part Tran #{index + 1}
                    </span>
                    {lines.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeLine(line.key)}
                        aria-label={`Remove line ${index + 1}`}
                        className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#A61B1B] hover:bg-[#FCE8E8]/60 px-2 py-0.5 rounded-[2px] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="p-3.5 space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                      {/* Account Selector */}
                      <label className="block md:col-span-5">
                        <span className="block text-[11.5px] font-bold text-[#111827] mb-1">
                          Account <span className="text-[#A61B1B]">*</span>
                        </span>
                        <select
                          value={line.accountId}
                          onChange={(e) => updateLine(line.key, {accountId: e.target.value})}
                          className="w-full h-9 px-2.5 rounded-[2px] border border-[#D1D5DB] bg-white text-[13px] text-[#111827] focus:outline-none focus:border-[#374151] focus:ring-1 focus:ring-[#374151]"
                        >
                          <option value=""></option>
                          {accounts.map((acc) => (
                            <option key={acc.id} value={acc.id}>
                              {acc.name} ({acc.type})
                            </option>
                          ))}
                        </select>
                      </label>

                      {/* Borderless Circular Radio Dots for Debit vs Credit */}
                      <div className="md:col-span-4">
                        <span className="block text-[11.5px] font-bold text-[#111827] mb-0.5">
                          Part Tran Type
                        </span>
                        <div className="flex items-center gap-5">
                          <RadioDotOption
                            name={`type_${line.key}`}
                            value={TransactionType.Debit}
                            label="Debit"
                            checked={isDebit}
                            onChange={() => updateLine(line.key, {type: TransactionType.Debit})}
                            dotColor="#000000"
                            labelColorClass="text-black"
                          />
                          <RadioDotOption
                            name={`type_${line.key}`}
                            value={TransactionType.Credit}
                            label="Credit"
                            checked={!isDebit}
                            onChange={() => updateLine(line.key, {type: TransactionType.Credit})}
                            dotColor="#000000"
                            labelColorClass="text-black"
                          />
                        </div>
                      </div>

                      {/* Amount Input */}
                      <label className="block md:col-span-3">
                        <span className="block text-[11.5px] font-bold text-[#111827] mb-1">
                          Amount (₹) <span className="text-[#A61B1B]">*</span>
                        </span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={line.amountInput}
                          onChange={(e) => {
                            const raw = e.target.value;
                            const paise = parseRupeesToPaise(raw);
                            updateLine(line.key, {amountInput: raw, amountPaise: paise});
                          }}
                          placeholder=""
                          className="w-full h-9 px-2.5 rounded-[2px] border border-[#D1D5DB] bg-white text-[13.5px] font-normal text-right text-black tabular-nums focus:outline-none focus:border-[#374151] focus:ring-1 focus:ring-[#374151]"
                        />
                      </label>
                    </div>

                    {/* Compulsory Narration */}
                    <label className="block">
                      <span className="block text-[11.5px] font-bold text-[#111827] mb-1">
                        Narration / Particulars <span className="text-[#A61B1B]">*</span>
                      </span>
                      <input
                        type="text"
                        value={line.narration}
                        onChange={(e) => updateLine(line.key, {narration: e.target.value})}
                        placeholder=""
                        className="w-full h-9 px-2.5 rounded-[2px] border border-[#D1D5DB] bg-white text-[13px] text-[#111827] placeholder:text-[#64748B] focus:outline-none focus:border-[#374151] focus:ring-1 focus:ring-[#374151]"
                      />
                    </label>
                  </div>
                </section>
              );
            })}
          </div>

          {/* Difference Summary Strip */}
          <div className="rounded-[2px] border border-[#D1D5DB] bg-white">
            <div className="p-3 text-left bg-[#FAFAFA]">
              <span className="block text-[10.5px] font-bold text-[#4B5563]">
                Difference
              </span>
              <span className="block text-[14.5px] sm:text-[16px] font-normal text-black tabular-nums mt-0.5">
                {formatINR(Math.abs(totals.diff))}
              </span>
            </div>
          </div>

          {errors.length > 0 && (
            <div
              role="alert"
              className="rounded-[2px] bg-[#FCE8E8] border border-[#A61B1B]/40 p-3 text-[#A61B1B]"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <ul className="space-y-0.5 text-[12.5px] font-semibold">
                  {errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Classic Finacle Submit / Add Line / Cancel Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={addLine}
              className="inline-flex items-center px-3.5 py-2 rounded-[2px] border border-[#374151] bg-white hover:bg-[#F3F4F6] text-[13px] font-bold text-[#111827] transition-colors cursor-pointer"
            >
              Add Line
            </button>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 rounded-[2px] border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-[13px] font-bold text-[#111827] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-[2px] bg-[#1F2937] hover:bg-[#374151] text-white text-[13px] font-bold transition-colors cursor-pointer"
              >
                {isEditing ? 'Update Transaction' : 'Create Transaction'}
              </button>
            </div>
          </div>

          {statusMsg && (
            <p
              role="status"
              className="text-[12.5px] font-bold text-[#CC0000] text-left pt-1"
            >
              {statusMsg}
            </p>
          )}
        </form>
      </main>
    </div>
  );
};
