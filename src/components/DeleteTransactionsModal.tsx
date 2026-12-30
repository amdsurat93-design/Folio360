import React, {useEffect, useMemo, useState} from 'react';
import {Check, Trash2, X} from 'lucide-react';
import {AccountSummary, TransactionEntry} from '../types/accounting';
import {AccountTypeBadge} from './AccountTypeBadge';

interface DeleteTransactionsModalProps {
  open: boolean;
  summaries: AccountSummary[];
  allEntries: TransactionEntry[];
  onClose: () => void;
  onConfirmDeleteVoucherGroups: (voucherGroupIds: string[], affectedAccountCount: number) => void;
}

export const DeleteTransactionsModal: React.FC<DeleteTransactionsModalProps> = ({
  open,
  summaries,
  allEntries,
  onClose,
  onConfirmDeleteVoucherGroups,
}) => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmStep, setConfirmStep] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedIds(new Set());
      setConfirmStep(false);
    }
  }, [open]);

  const affectedVoucherIds = useMemo(() => {
    if (selectedIds.size === 0) return [];
    const set = new Set<string>();
    for (const e of allEntries) {
      if (selectedIds.has(e.accountId)) {
        set.add(e.voucherGroupId);
      }
    }
    return Array.from(set);
  }, [allEntries, selectedIds]);

  if (!open) return null;

  const allSelected =
    summaries.length > 0 && summaries.every((s) => selectedIds.has(s.account.id));

  const toggleAll = () => {
    if (allSelected) setSelectedIds(new Set());
    else setSelectedIds(new Set(summaries.map((s) => s.account.id)));
  };

  const toggleAccount = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="classic-2005-modal w-full max-w-md max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {!confirmStep ? (
          <>
            <div className="px-4 py-3 bg-white border-b border-[#E5E7EB] flex items-center justify-between text-[#111827]">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10.5px] font-semibold px-1.5 py-0.5 rounded-[2px] bg-[#FCE8E8] border border-[#A61B1B]/30 text-[#A61B1B]">
                  Pdel
                </span>
                <h2 className="text-[15.5px] font-bold">Delete Transactions</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 text-[#111827] hover:bg-[#DFDDD5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 py-2 border-b border-[#D1D5DB] bg-[#F3F4F6]">
              <button
                type="button"
                onClick={toggleAll}
                className="w-full flex items-center justify-between gap-3 py-1 cursor-pointer text-left"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-4 h-4 rounded-[2px] border flex items-center justify-center transition-colors ${
                      allSelected
                        ? 'bg-[#A61B1B] border-[#A61B1B] text-white'
                        : 'bg-white border-[#64748B]'
                    }`}
                  >
                    {allSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <span className="text-[13px] font-bold text-[#111827]">All Accounts</span>
                </div>
                <span className="text-[11.5px] font-semibold text-[#4B5563] tabular-nums">
                  {allEntries.length} total entries
                </span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#E5E7EB]">
              {summaries.map((s) => {
                const checked = selectedIds.has(s.account.id);
                return (
                  <button
                    key={s.account.id}
                    type="button"
                    onClick={() => toggleAccount(s.account.id)}
                    className="w-full px-4 py-2.5 odd:bg-white even:bg-[#FAFAFA] hover:bg-[#F3F4F6] flex items-center justify-between gap-3 cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-4 h-4 rounded-[2px] border flex items-center justify-center transition-colors shrink-0 ${
                          checked
                            ? 'bg-[#A61B1B] border-[#A61B1B] text-white'
                            : 'bg-white border-[#64748B]'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <div className="min-w-0">
                        <span className="block text-[13px] font-semibold text-[#111827] truncate">
                          {s.account.name}
                        </span>
                        <AccountTypeBadge type={s.account.type} subtle />
                      </div>
                    </div>
                    <span className="text-[11.5px] font-semibold text-[#4B5563] tabular-nums whitespace-nowrap shrink-0">
                      {s.entryCount} {s.entryCount === 1 ? 'entry' : 'entries'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="px-4 py-3 bg-[#F3F4F6] border-t border-[#D1D5DB] flex items-center justify-between gap-3">
              <span className="text-[12px] font-bold text-[#111827] tabular-nums">
                {affectedVoucherIds.length} {affectedVoucherIds.length === 1 ? 'voucher' : 'vouchers'} matched
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-1.5 rounded-[2px] border border-[#D1D5DB] bg-white text-[12.5px] font-bold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={affectedVoucherIds.length === 0}
                  onClick={() => setConfirmStep(true)}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-[2px] bg-[#A61B1B] hover:bg-[#931e18] disabled:opacity-40 disabled:cursor-not-allowed text-white text-[12.5px] font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Continue
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="px-4 py-3 bg-[#A61B1B] text-white">
              <h3 className="text-[15.5px] font-bold">Confirm Permanent Deletion</h3>
            </div>
            <div className="p-5">
              <p className="text-[13px] text-[#4B5563] leading-relaxed">
                This will permanently delete <strong className="text-[#111827]">{affectedVoucherIds.length}</strong>{' '}
                {affectedVoucherIds.length === 1 ? 'voucher' : 'vouchers'} (including matching counter-entries so your Trial Balance stays balanced) linked to the{' '}
                <strong className="text-[#111827]">{selectedIds.size}</strong> selected account{selectedIds.size === 1 ? '' : 's'}.
              </p>
              <p className="mt-2 text-[12.5px] font-bold text-[#111827]">
                All accounts themselves will remain safe.
              </p>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmStep(false)}
                  className="px-3.5 py-1.5 rounded-[2px] border border-[#D1D5DB] bg-white text-[13px] font-bold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onConfirmDeleteVoucherGroups(affectedVoucherIds, selectedIds.size);
                    onClose();
                  }}
                  className="px-4 py-1.5 rounded-[2px] bg-[#A61B1B] hover:bg-[#931e18] text-white text-[13px] font-bold cursor-pointer"
                >
                  Delete Vouchers
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
