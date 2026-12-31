import React from 'react';
import {FolderOpen} from 'lucide-react';
import {FinacleMenuCommand, MenuShortcutBar} from './MenuShortcutBar';

interface HomeScreenProps {
  menuCommands: FinacleMenuCommand[];
  onUnknownMenuCode: (code: string) => void;
  statusBanner?: React.ReactNode;
}

/**
 * Clean starting page with top header preserved, scrolling red marquee above
 * "Welcome Priya Barhe!", menu table below, and inline status messages directly under the table.
 */
export const HomeScreen: React.FC<HomeScreenProps> = ({
  menuCommands,
  onUnknownMenuCode,
  statusBanner,
}) => {
  return (
    <div className="min-h-full flex-1 flex flex-col bg-[#F1F1EE]">
      <header className="sticky top-0 z-30 bg-[#1E4E79] border-b border-[#163B5C] pt-safe">
        <div className="px-4 sm:px-5 h-13 flex items-center justify-between gap-3">
          <span className="text-[17px] sm:text-[18px] font-bold tracking-[-0.015em] text-white whitespace-nowrap">
            folio360°
          </span>

          <div className="hidden md:flex flex-1 justify-center px-2">
            <MenuShortcutBar commands={menuCommands} onUnknownCode={onUnknownMenuCode} />
          </div>

          <div className="hidden md:block w-16 shrink-0" aria-hidden="true" />
        </div>

        <div className="md:hidden px-3 pb-2.5">
          <MenuShortcutBar
            commands={menuCommands}
            compact
            onUnknownCode={onUnknownMenuCode}
          />
        </div>
      </header>

      <div className="home-marquee-bar w-full overflow-hidden border-b border-[#ACA899] bg-[#F1F1EE] py-1.5 no-print">
        <div className="home-marquee-track text-[13px] text-[#CC0000] whitespace-nowrap font-[Tahoma,Arial,sans-serif]">
          &ldquo;Educate, agitate, and organize, treating struggle for dignity as a core duty.&rdquo;-Dr B. R. Ambedkar.
        </div>
      </div>

      <main className="flex-1 w-full max-w-2xl px-3 sm:px-5 pt-3 pb-6 space-y-2.5">
        <h2 className="home-welcome-bold text-[17px] sm:text-[19px] text-black text-left">
          Welcome Priya Barhe!
        </h2>

        {statusBanner}

        <section className="overflow-hidden bg-white">
          <table className="w-full table-fixed border-collapse text-left">
            <thead>
              <tr>
                <th className="w-[68px] sm:w-[88px]">Code</th>
                <th>Menu Name</th>
              </tr>
            </thead>
            <tbody>
              {menuCommands.map((cmd) => (
                <tr
                  key={cmd.code}
                  onClick={cmd.action}
                  className="cursor-pointer"
                >
                  <td className="font-mono font-bold text-[#003366]">
                    {cmd.code}
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        cmd.action();
                      }}
                      className="classic-2005-link inline-flex items-center gap-1.5 text-left cursor-pointer bg-transparent border-0 p-0"
                    >
                      <FolderOpen
                        className="w-3.5 h-3.5 shrink-0 text-[#1E4E79] fill-[#DCE6F2]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>{cmd.label}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
};

