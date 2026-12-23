interface BrandMarkProps {
  inverted?: boolean;
  compact?: boolean;
}

export function BrandMark({ inverted = false, compact = false }: BrandMarkProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`flex items-center justify-center rounded-2xl shrink-0 ${
          compact ? 'w-9 h-9' : 'w-11 h-11'
        } ${inverted ? 'bg-white/18 text-white' : 'bg-[#4A6FA5] text-white'}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 40 40" className={compact ? 'w-6 h-6' : 'w-7 h-7'} fill="none">
          <circle cx="17.5" cy="17.5" r="7.5" stroke="currentColor" strokeWidth="3.2" />
          <circle cx="17.5" cy="17.5" r="2.3" fill="#E88D72" />
          <path d="M23.2 23.2L28 28" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="29" cy="29" r="5.5" fill="#E88D72" />
          <path
            d="M26.8 29.1L28.4 30.7L31.4 27.6"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div
        className={`font-bold leading-[1.02] tracking-tight whitespace-nowrap ${
          compact ? 'text-[15px]' : 'text-[19px]'
        } ${inverted ? 'text-white' : 'text-[#172230] dark:text-slate-100'}`}
      >
        <span className="block">Lost &amp;</span>
        <span className={`block ${inverted ? 'text-[#FAD5C8]' : 'text-[#4A6FA5] dark:text-[#7AA2D6]'}`}>
          Found
        </span>
      </div>
    </div>
  );
}
