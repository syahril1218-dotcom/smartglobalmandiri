'use client'

interface LogoProps {
  size?: number
  className?: string
  showText?: boolean
  variant?: 'full' | 'icon-only'
}

/**
 * SGM Logo - PT. Smart Global Mandiri
 * Elegant + Futuristic: layered hexagon, gold + cyan accents, 3D depth
 */
export function Logo({ size = 36, className = '', showText = false, variant = 'icon-only' }: LogoProps) {
  if (variant === 'full' || showText) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <LogoIcon size={size} />
        <div className="leading-tight">
          <div className="font-bold text-base tracking-tight">
            <span className="bg-gradient-to-r from-amber-500 via-yellow-600 to-amber-700 bg-clip-text text-transparent">SGM</span>
          </div>
          <div className="text-[9px] text-gray-500 tracking-wider uppercase">Smart Global Mandiri</div>
        </div>
      </div>
    )
  }
  return <LogoIcon size={size} className={className} />
}

function LogoIcon({ size = 36, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size * (200 / 240)}
      viewBox="0 0 240 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="SGM Logo - PT. Smart Global Mandiri"
    >
      <defs>
        <linearGradient id="sgm-base-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0a1628" />
          <stop offset="40%" stopColor="#0f2a5c" />
          <stop offset="80%" stopColor="#1e40af" />
          <stop offset="100%" stopColor="#0e7490" />
        </linearGradient>
        <linearGradient id="sgm-gold-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id="sgm-cyan-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
        <linearGradient id="sgm-shine-grad" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.15" />
        </linearGradient>
      </defs>

      {/* Outer hexagon */}
      <polygon
        points="120,8 215,55 215,145 120,192 25,145 25,55"
        fill="url(#sgm-base-grad)"
      />
      {/* Gold accent border */}
      <polygon
        points="120,16 208,60 208,140 120,184 32,140 32,60"
        fill="none"
        stroke="url(#sgm-gold-grad)"
        strokeWidth="2.5"
        strokeLinejoin="round"
        opacity="0.95"
      />
      {/* Inner subtle border */}
      <polygon
        points="120,24 201,63 201,137 120,176 39,137 39,63"
        fill="none"
        stroke="#ffffff"
        strokeWidth="0.6"
        strokeLinejoin="round"
        opacity="0.18"
      />

      {/* Corner accent dots */}
      <circle cx="120" cy="16" r="2.5" fill="url(#sgm-gold-grad)" opacity="0.9" />
      <circle cx="208" cy="60" r="1.8" fill="url(#sgm-gold-grad)" opacity="0.7" />
      <circle cx="208" cy="140" r="1.8" fill="url(#sgm-gold-grad)" opacity="0.7" />
      <circle cx="120" cy="184" r="2.5" fill="url(#sgm-gold-grad)" opacity="0.9" />
      <circle cx="32" cy="140" r="1.8" fill="url(#sgm-gold-grad)" opacity="0.7" />
      <circle cx="32" cy="60" r="1.8" fill="url(#sgm-gold-grad)" opacity="0.7" />

      {/* Cyan tech accent lines */}
      <line x1="48" y1="78" x2="56" y2="78" stroke="url(#sgm-cyan-grad)" strokeWidth="1.5" opacity="0.7" />
      <line x1="48" y1="100" x2="58" y2="100" stroke="url(#sgm-cyan-grad)" strokeWidth="1" opacity="0.5" />
      <line x1="48" y1="122" x2="56" y2="122" stroke="url(#sgm-cyan-grad)" strokeWidth="1.5" opacity="0.7" />
      <line x1="192" y1="78" x2="184" y2="78" stroke="url(#sgm-cyan-grad)" strokeWidth="1.5" opacity="0.7" />
      <line x1="192" y1="100" x2="182" y2="100" stroke="url(#sgm-cyan-grad)" strokeWidth="1" opacity="0.5" />
      <line x1="192" y1="122" x2="184" y2="122" stroke="url(#sgm-cyan-grad)" strokeWidth="1.5" opacity="0.7" />

      {/* S Monogram - gold */}
      <path
        d="M 92 72 Q 92 62 102 62 L 138 62 Q 148 62 148 72 Q 148 82 138 82 L 102 82 Q 92 82 92 92 Q 92 102 102 102 L 138 102 Q 148 102 148 112 L 148 122 Q 148 132 138 132 L 102 132 Q 92 132 92 122"
        stroke="url(#sgm-gold-grad)"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Inner highlight */}
      <path
        d="M 94 74 Q 94 64 104 64 L 136 64"
        stroke="#fde68a"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.6"
      />

      {/* Digital nodes */}
      <circle cx="120" cy="48" r="1.5" fill="#22d3ee" opacity="0.8" />
      <circle cx="120" cy="152" r="1.5" fill="#22d3ee" opacity="0.8" />

      {/* 3D shine */}
      <polygon
        points="120,16 208,60 208,140 120,184 32,140 32,60"
        fill="url(#sgm-shine-grad)"
        opacity="0.5"
      />
    </svg>
  )
}
