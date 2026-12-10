import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', showTagline = false }) => {
  const sizeClass =
    size === 'sm' ? 'text-2xl' : size === 'lg' ? 'text-4xl' : 'text-3xl';

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0 select-none">
      <div
        className="w-8 h-8 rounded-lg bg-[#A78BFA]/15 border border-[#A78BFA]/30 flex items-center justify-center shrink-0"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5 text-[#A78BFA]" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z" />
          <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className={`font-brand font-bold tracking-tight text-[#F4F4F5] dark:text-[#F4F4F5] light-brand-text whitespace-nowrap ${sizeClass}`}>
          Brainlyst
        </span>
        {showTagline && (
          <span className="text-[11px] text-[#92929F] tracking-wide whitespace-nowrap mt-0.5">
            Learn smarter. Think deeper.
          </span>
        )}
      </div>
    </div>
  );
};
