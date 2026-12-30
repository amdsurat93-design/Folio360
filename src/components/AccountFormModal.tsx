import React, {useEffect, useState} from 'react';
import {X} from 'lucide-react';
import {Account, AccountType} from '../types/accounting';
import {RadioDotOption} from './RadioDot';

interface AccountFormModalProps {
  open: boolean;
  editingAccount: Account | null;
  existingAccounts: Account[];
  onClose: () => void;
  onSave: (data: {name: string; type: AccountType; amountLimitPaise: number}) => void;
}

export const AccountFormModal: React.FC<AccountFormModalProps> = ({
  open,
  editingAccount,
  existingAccounts,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>(AccountType.Asset);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingAccount) {
      setName(editingAccount.name);
      setType(editingAccount.type);
    } else {
      setName('');
      setType(AccountType.Asset);
    }
  }, [open, editingAccount]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Account name is required.');
      return;
    }

    const duplicate = existingAccounts.some(
      (a) =>
        a.name.trim().toLowerCase() === trimmed.toLowerCase() &&
        (!editingAccount || a.id !== editingAccount.id)
    );
    if (duplicate) {
      setError('An account with this name already exists.');
      return;
    }

    onSave({name: trimmed, type, amountLimitPaise: 0});
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 p-4 animate-fade-in"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="classic-2005-modal w-full max-w-md rounded-[2px] bg-white border border-[#D1D5DB] overflow-hidden animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-white border-b border-[#E5E7EB] flex items-center justify-between text-[#111827]">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10.5px] font-semibold px-1.5 py-0.5 rounded-[2px] bg-[#F3F4F6] border border-[#D1D5DB] text-[#374151]">
              Pca
            </span>
            <h2 className="text-[15.5px] font-bold">
              {editingAccount ? 'Modify Account' : 'Create Account'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-[2px] text-white/80 hover:text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <label className="block">
            <span className="block text-[11.5px] font-bold text-[#111827] mb-1">
              Account Name <span className="text-[#A61B1B]">*</span>
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder=""
              autoFocus
              className="w-full h-9 px-3 rounded-[2px] border border-[#D1D5DB] bg-white text-[13.5px] text-[#111827] focus:outline-none focus:border-[#374151] focus:ring-1 focus:ring-[#374151]"
            />
          </label>

          {/* Borderless circular radio category selector */}
          <div>
            <span className="block text-[11.5px] font-bold text-[#111827] mb-1">
              Account Category
            </span>
            <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
              {Object.values(AccountType).map((cat) => (
                <RadioDotOption
                  key={cat}
                  name="account_category"
                  value={cat}
                  label={cat}
                  checked={type === cat}
                  onChange={() => setType(cat)}
                  dotColor="#000000"
                  labelColorClass="text-black"
                />
              ))}
            </div>
          </div>

          {error && (
            <p role="alert" className="text-[12.5px] font-semibold text-[#A61B1B]">
              {error}
            </p>
          )}
        </div>

        <div className="px-5 py-3 bg-[#F3F4F6] border-t border-[#D1D5DB] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-[2px] border border-[#D1D5DB] bg-white text-[13px] font-bold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 rounded-[2px] bg-[#1F2937] hover:bg-[#374151] text-white text-[13px] font-bold cursor-pointer"
          >
            {editingAccount ? 'Save Changes' : 'Create Account'}
          </button>
        </div>
      </form>
    </div>
  );
};
