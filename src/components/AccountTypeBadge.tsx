import React from 'react';
import {AccountType} from '../types/accounting';

const TYPE_TEXT_COLORS: Record<AccountType, string> = {
  [AccountType.Asset]: 'text-[#111827]',
  [AccountType.Liability]: 'text-[#374151]',
  [AccountType.Income]: 'text-[#374151]',
  [AccountType.Expense]: 'text-[#A61B1B]',
};

interface AccountTypeBadgeProps {
  type: AccountType;
  subtle?: boolean;
}

/**
 * Simple classic plain-text label (no glossy capsule pills) matching classic Finacle CBS rows.
 */
export const AccountTypeBadge: React.FC<AccountTypeBadgeProps> = ({type, subtle = false}) => {
  if (subtle) {
    return (
      <span className={`text-[11px] font-medium ${TYPE_TEXT_COLORS[type]}`}>
        {type}
      </span>
    );
  }

  return (
    <span
      className={`inline-block text-[11px] font-semibold px-1.5 py-[1px] border border-[#D1D5DB] bg-[#FAFAFA] rounded-[2px] whitespace-nowrap shrink-0 ${TYPE_TEXT_COLORS[type]}`}
    >
      {type}
    </span>
  );
};
