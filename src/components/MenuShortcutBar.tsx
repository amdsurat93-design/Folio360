import React, {useEffect, useRef, useState} from 'react';

export interface FinacleMenuCommand {
  code: string;
  label: string;
  keywords: string[];
  action: () => void;
}

interface MenuShortcutBarProps {
  commands: FinacleMenuCommand[];
  compact?: boolean;
  onUnknownCode?: (code: string) => void;
}

/**
 * Plain Classic Finacle Menu Code input + 2005 raised Go button (no dropdown).
 * Only executes exact menu codes.
 */
export const MenuShortcutBar: React.FC<MenuShortcutBarProps> = ({
  commands,
  compact = false,
  onUnknownCode,
}) => {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.altKey && e.key.toLowerCase() === 'm') || (!inField && e.key === '/')) {
        if (inputRef.current && inputRef.current.offsetParent !== null) {
          e.preventDefault();
          inputRef.current.focus();
        }
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

  const execute = () => {
    const trimmed = value.trim().toUpperCase();
    if (!trimmed) return;

    const chosen = commands.find((c) => c.code.toUpperCase() === trimmed);
    if (chosen) {
      chosen.action();
      setValue('');
      inputRef.current?.blur();
    } else if (onUnknownCode) {
      onUnknownCode(trimmed);
    }
  };

  return (
    <div className={compact ? 'w-full' : 'w-full max-w-[300px]'}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          execute();
        }}
        className="flex items-stretch h-[28px] border border-[#8FA1B3] bg-white rounded-[2px]"
      >
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              inputRef.current?.blur();
            }
          }}
          placeholder="Menu Shortcut"
          aria-label="Menu code"
          autoComplete="off"
          className="flex-1 min-w-0 bg-white text-[12px] text-[#111827] placeholder:text-[#6B7280] focus:outline-none px-2"
        />
        <button
          type="submit"
          className="classic-2005-btn px-2.5 text-[12px] cursor-pointer shrink-0"
        >
          Go
        </button>
      </form>
    </div>
  );
};

