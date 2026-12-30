import React from 'react';

interface BrandIconProps {
  className?: string;
}

export const BrandIcon: React.FC<BrandIconProps> = ({className = 'w-7 h-7'}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="64" height="64" rx="4" fill="#163B5C" stroke="#8FB4D9" strokeWidth="2" />
    <path
      d="M21 19.5C21 17.567 22.567 16 24.5 16H41C42.1046 16 43 16.8954 43 18C43 19.1046 42.1046 20 41 20H26.5C25.6716 20 25 20.6716 25 21.5V29H39C40.1046 29 41 29.8954 41 31C41 32.1046 40.1046 33 39 33H25V46C25 47.1046 24.1046 48 23 48C21.8954 48 21 47.1046 21 46V19.5Z"
      fill="#FFFFFF"
    />
    <circle cx="44" cy="43" r="6" stroke="#C5DCF2" strokeWidth="3.5" />
    <circle cx="44" cy="43" r="2" fill="#FFFFFF" />
  </svg>
);

interface WordmarkProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'dark' | 'light';
  className?: string;
}

export const BrandWordmark: React.FC<WordmarkProps> = ({
  size = 'md',
  variant = 'dark',
  className = '',
}) => {
  const sizeClass =
    size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-[16px]' : 'text-[17px]';

  return (
    <span
      className={`font-bold tracking-normal inline-flex items-baseline whitespace-nowrap shrink-0 ${sizeClass} ${className}`}
    >
      <span className={variant === 'light' ? 'text-white' : 'text-[#111827]'}>folio</span>
      <span className={variant === 'light' ? 'text-[#C5DCF2]' : 'text-[#1E4E79]'}>360</span>
      <sup
        className={`font-bold text-[0.68em] -top-[0.42em] relative ml-[0.5px] ${
          variant === 'light' ? 'text-[#C5DCF2]' : 'text-[#1E4E79]'
        }`}
      >
        °
      </sup>
    </span>
  );
};
