import React, {useEffect, useMemo, useState} from 'react';

interface WelcomeOverlayProps {
  onComplete: () => void;
}

const NAME_TEXT = 'Priya Barhe';

/**
 * Exact 3000ms full-screen pure white welcome overlay:
 * 0ms    -  380ms: "Welcome" gently fades and slides up
 * 380ms  - 1530ms: "Priya Barhe" reveals letter-by-letter (fixed layout width, zero jitter) with subtle bright glint
 * 1530ms - 2480ms: glowing light shimmer sweeps left-to-right across "Priya Barhe"
 * 2480ms - 2780ms: brief settle
 * 2780ms - 3000ms: smooth fade-out
 * Clicking anywhere skips immediately.
 */
export const WelcomeOverlay: React.FC<WelcomeOverlayProps> = ({onComplete}) => {
  const [fadingOut, setFadingOut] = useState(false);

  const letters = useMemo(() => Array.from(NAME_TEXT), []);
  // Spread letter starts over ~920ms with each letter taking ~230ms so final letter settles right at 1530ms
  const letterStartBase = 380;
  const letterStepMs = letters.length > 1 ? 920 / (letters.length - 1) : 0;

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, 2780);

    const endTimer = window.setTimeout(() => {
      onComplete();
    }, 3000);

    const handleKeyDown = () => {
      onComplete();
    };
    window.addEventListener('keydown', handleKeyDown, {once: true});

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(endTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onComplete]);

  return (
    <div
      role="presentation"
      onClick={onComplete}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white cursor-pointer select-none transition-opacity duration-[220ms] ease-out ${
        fadingOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center justify-center px-6">
        <p
          className="text-[22px] sm:text-[26px] font-medium text-[#1A1C1E] tracking-[-0.01em] mb-1.5"
          style={{
            opacity: 0,
            animation: 'welcomeLineIn 380ms cubic-bezier(0.16, 1, 0.3, 1) 0ms forwards',
          }}
        >
          Welcome
        </p>

        <div className="relative inline-block overflow-hidden py-1">
          <h1
            className="text-[38px] sm:text-[52px] font-bold text-[#1E4E79] tracking-[-0.025em] leading-[1.12] whitespace-pre"
            aria-label={NAME_TEXT}
          >
            {letters.map((char, idx) => (
              <span
                key={idx}
                className="inline-block"
                style={{
                  opacity: 0,
                  animation: `letterGlintIn 230ms cubic-bezier(0.16, 1, 0.3, 1) ${Math.round(
                    letterStartBase + idx * letterStepMs
                  )}ms forwards`,
                }}
              >
                {char === ' ' ? '\u00A0' : char}
              </span>
            ))}
          </h1>

          {/* Glowing light shimmer sweep across the completed name */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-[42%]"
            style={{
              background:
                'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.82) 50%, rgba(255,255,255,0) 100%)',
              opacity: 0,
              animation: 'shimmerSweep 950ms cubic-bezier(0.25, 0.46, 0.45, 0.94) 1530ms forwards',
            }}
          />
        </div>
      </div>
    </div>
  );
};
