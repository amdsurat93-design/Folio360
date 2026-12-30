import React, {useRef, useState} from 'react';
import {AlertCircle, Download, UploadCloud, X} from 'lucide-react';
import {Account, BackupPayload, TransactionEntry} from '../types/accounting';
import {exportDatabaseBackup, parseAndValidateBackup} from '../utils/export';
import {formatTimestampReadable} from '../utils/currency';

interface BackupRestoreModalProps {
  open: boolean;
  accounts: Account[];
  transactions: TransactionEntry[];
  onClose: () => void;
  onRestore: (payload: BackupPayload) => void;
  onNotify: (text: string, tone: 'info' | 'success' | 'error') => void;
}

export const BackupRestoreModal: React.FC<BackupRestoreModalProps> = ({
  open,
  accounts,
  transactions,
  onClose,
  onRestore,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingRestore, setPendingRestore] = useState<BackupPayload | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  if (!open) return null;

  const handleClose = () => {
    setPendingRestore(null);
    setErrorMsg('');
    onClose();
  };

  const handleExport = () => {
    const filename = exportDatabaseBackup(accounts, transactions);
    onNotify(`Saved backup ${filename}`, 'success');
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setErrorMsg('');
    if (!file) return;
    try {
      const text = await file.text();
      const validated = parseAndValidateBackup(text);
      setPendingRestore(validated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to parse backup file.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 p-4 animate-fade-in"
      onClick={handleClose}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleFileSelected}
      />

      <div
        className="classic-2005-modal w-full max-w-md rounded-[2px] bg-white border border-[#D1D5DB] overflow-hidden animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-white border-b border-[#E5E7EB] flex items-center justify-between text-[#111827]">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10.5px] font-semibold px-1.5 py-0.5 rounded-[2px] bg-[#F3F4F6] border border-[#D1D5DB] text-[#374151]">
              Pbkp
            </span>
            <h2 className="text-[15.5px] font-bold">Backup &amp; Restore</h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="p-1.5 rounded-[2px] text-[#111827] hover:bg-[#DFDDD5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!pendingRestore ? (
          <div className="p-5 space-y-3">
            <div className="rounded-[2px] bg-[#F3F4F6] border border-[#D1D5DB] px-3.5 py-2.5 flex items-center justify-between text-[12.5px]">
              <span className="font-semibold text-[#111827]">Local Database</span>
              <span className="font-bold text-[#111827] tabular-nums">
                {accounts.length} accounts · {transactions.length} entries
              </span>
            </div>

            <button
              type="button"
              onClick={handleExport}
              className="w-full flex items-center gap-3 p-3.5 rounded-[2px] border border-[#D1D5DB] hover:border-[#374151] hover:bg-[#F3F4F6] text-left transition-colors cursor-pointer"
            >
              <span className="w-10 h-10 rounded-[2px] bg-[#F3F4F6] text-[#111827] flex items-center justify-center shrink-0">
                <Download className="w-5 h-5" />
              </span>
              <div>
                <span className="block text-[14px] font-bold text-[#111827]">
                  Export Database Backup
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center gap-3 p-3.5 rounded-[2px] border border-[#D1D5DB] hover:border-[#374151] hover:bg-[#F3F4F6] text-left transition-colors cursor-pointer"
            >
              <span className="w-10 h-10 rounded-[2px] bg-[#F3F4F6] text-[#111827] flex items-center justify-center shrink-0">
                <UploadCloud className="w-5 h-5" />
              </span>
              <div>
                <span className="block text-[14px] font-bold text-[#111827]">
                  Restore Database from File
                </span>
              </div>
            </button>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-[2px] bg-[#FCE8E8] border border-[#A61B1B]/35 p-2.5 text-[12.5px] font-semibold text-[#A61B1B]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="p-5">
            <h3 className="text-[15.5px] font-bold text-[#111827]">Confirm Database Restore</h3>
            <p className="text-[12.5px] text-[#4B5563] mt-1">
              This will replace all current local accounts and transactions atomically.
            </p>

            <div className="mt-3.5 rounded-[2px] bg-[#FAFAFA] border border-[#D1D5DB] divide-y divide-[#E5E7EB] text-[12.5px]">
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-[#4B5563]">Exported On</span>
                <span className="font-semibold text-[#111827]">
                  {formatTimestampReadable(pendingRestore.exportedAt)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-[#4B5563]">Accounts</span>
                <span className="font-bold text-[#111827] tabular-nums">
                  {pendingRestore.accounts.length}
                </span>
              </div>
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-[#4B5563]">Transaction Entries</span>
                <span className="font-bold text-[#111827] tabular-nums">
                  {pendingRestore.transactions.length}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="px-3.5 py-1.5 rounded-[2px] border border-[#D1D5DB] bg-white text-[13px] font-bold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onRestore(pendingRestore);
                  handleClose();
                }}
                className="px-4 py-1.5 rounded-[2px] bg-[#1F2937] hover:bg-[#374151] text-white text-[13px] font-bold cursor-pointer"
              >
                Restore Now
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
