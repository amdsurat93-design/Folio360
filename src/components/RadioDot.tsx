import React from 'react';

interface RadioDotOptionProps {
  name: string;
  value: string;
  label: string;
  checked: boolean;
  onChange: () => void;
  dotColor?: string;
  labelColorClass?: string;
}

/**
 * Clean borderless circular radio button — ONLY the circular dot selects.
 * No bordered or tinted box wraps the option.
 */
export const RadioDotOption: React.FC<RadioDotOptionProps> = ({
  name,
  value,
  label,
  checked,
  onChange,
  dotColor = '#111827',
  labelColorClass = 'text-[#1A1C1E]',
}) => {
  return (
    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none py-1.5 min-h-[40px] focus-within:outline-none">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="sr-only peer"
      />
      <span
        aria-hidden="true"
        className="relative flex items-center justify-center w-[20px] h-[20px] rounded-full border-2 transition-colors duration-150 shrink-0 peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-[#374151]"
        style={{
          borderColor: dotColor,
        }}
      >
        <span
          className="w-[10px] h-[10px] rounded-full transition-transform duration-150"
          style={{
            backgroundColor: dotColor,
            transform: checked ? 'scale(1)' : 'scale(0)',
          }}
        />
      </span>
      <span className={`text-[14px] ${checked ? 'font-semibold' : 'font-medium'} ${labelColorClass}`}>
        {label}
      </span>
    </label>
  );
};
