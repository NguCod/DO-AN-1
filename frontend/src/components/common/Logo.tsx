import type { SVGProps } from 'react';

interface LogoProps extends SVGProps<SVGSVGElement> {
  variant?: 'full' | 'compact' | 'symbol';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showTagline?: boolean;
}

export function AceBadmintonSymbol({ className = '', style, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
      {...props}
    >
      <defs>
        {/* Core Flame Clay Gradient */}
        <linearGradient id="ace-clay-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FF9F43" />
          <stop offset="100%" stopColor="#E86C00" />
        </linearGradient>

        {/* Accent Glow */}
        <linearGradient id="ace-glow-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFF" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#FFD8B5" stopOpacity="0.7" />
        </linearGradient>

        {/* Shuttlecock Feather Mesh Filter */}
        <filter id="ace-shadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#E86C00" floodOpacity="0.3" />
        </filter>
      </defs>

      {/* Background Rounded Shield Tile */}
      <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#ace-clay-grad)" filter="url(#ace-shadow)" />

      {/* Aerodynamic Badminton Racket Frame forming letter 'A' */}
      <path
        d="M24 7L38 34C38 34 32.5 40 24 40C15.5 40 10 34 10 34L24 7Z"
        stroke="white"
        strokeWidth="2.5"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Cross String Network Lines */}
      <path d="M16 26H32" stroke="white" strokeWidth="1.5" strokeOpacity="0.5" strokeDasharray="1 1" />
      <path d="M19 20H29" stroke="white" strokeWidth="1.5" strokeOpacity="0.5" strokeDasharray="1 1" />
      <path d="M21 15H27" stroke="white" strokeWidth="1.5" strokeOpacity="0.5" strokeDasharray="1 1" />

      {/* Flying Shuttlecock Apex Symbol */}
      <path
        d="M24 10L27.5 19H20.5L24 10Z"
        fill="url(#ace-glow-grad)"
      />

      {/* Shuttlecock Cork Base */}
      <circle cx="24" cy="30" r="3.5" fill="white" />
      <circle cx="24" cy="30" r="1.8" fill="#E86C00" />

      {/* Speed Motion Flares (Left & Right Wings) */}
      <path d="M6 22L12 24L7 28" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
      <path d="M42 22L36 24L41 28" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
    </svg>
  );
}

export function Logo({
  variant = 'full',
  size = 'md',
  showTagline = true,
  className = '',
  ...props
}: LogoProps) {
  const symbolSizes = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-11 h-11',
    xl: 'w-14 h-14',
  };

  if (variant === 'symbol') {
    return <AceBadmintonSymbol className={`${symbolSizes[size]} ${className}`} {...props} />;
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <AceBadmintonSymbol className={symbolSizes[size]} />
      <div className="flex flex-col">
        <div className="flex items-baseline gap-1.5 leading-none">
          <span className="font-display font-black tracking-tight text-white uppercase text-xl sm:text-2xl">
            ACE
          </span>
          <span className={`font-display font-extrabold tracking-tight text-clay-400 uppercase text-xl sm:text-2xl ${variant === 'compact' ? 'hidden min-[400px]:inline' : ''}`}>
            BADMINTON
          </span>
        </div>
        {variant === 'full' && showTagline && (
          <span className="text-[10px] sm:text-[11px] font-semibold text-zinc-400 tracking-wider uppercase mt-0.5">
            Đẳng Cấp Chuyên Nghiệp
          </span>
        )}
      </div>
    </div>
  );
}
