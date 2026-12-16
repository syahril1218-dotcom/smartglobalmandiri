'use client'

/**
 * SiteLogo3D — logo 3D elegan yang berputar 360° (rotateY, continuous) untuk sub-site.
 *
 * - 2-face "coin/medal": front = monogram (C/O/R), back = nama site.
 * - Continuous spin 8s linear infinite (kelas .logo-3d-inner di globals.css); hover → 4s (lebih cepat).
 * - Themed gradient per-site (sub-sites.ts gradient[0..1]) + ring + gloss highlight + drop shadow.
 * - respect prefers-reduced-motion (spin disabled — tetap tampil statis).
 * - PURE client — import hanya SubSiteTheme type dari sub-sites.ts (pure, no db).
 *
 * Dipakai di header + hero landing CariRuang / OtoHub / Ruang Iklan (SiteLandingClient).
 */
import type { SubSiteTheme } from '@/lib/sub-sites'

/** Per-site rotation phase — supaya logo tiap site TIDAK sync (CariRuang 0°, OtoHub ~90°,
 *  Ruang Iklan ~180°). Negative animation-delay = start mid-cycle (8s spin → -2s ≈ 90°, -4s ≈ 180°).
 *  Efek: logo tiap site di fase berbeda → terkesan putaran elegan & berkelas, bukan seragam. */
const LOGO_PHASE: Record<string, number> = {
  cariruang: 0,
  otohub: -2,
  ruangiklan: -4,
}
function logoPhase(slug: string): number {
  return LOGO_PHASE[slug] ?? 0
}

export function SiteLogo3D({
  site,
  size = 56,
  className = '',
  opposite = false,
}: {
  site: Pick<SubSiteTheme, 'slug' | 'name' | 'monogram' | 'gradient'>
  size?: number
  className?: string
  /** 180° out-of-phase (untuk "logo bawah" / hero — saat atas tampil monogram, bawah tampil nama). */
  opposite?: boolean
}) {
  const radius = Math.round(size * 0.22)
  const ring = Math.max(2, Math.round(size * 0.045))
  const frontSize = Math.round(size * 0.5)
  const backSize = Math.round(size * 0.26)
  const shadow = `0 ${Math.round(size * 0.08)}px ${Math.round(size * 0.18)}px rgba(0,0,0,0.38)`

  return (
    <div
      className={`logo-3d-scene ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Logo ${site.name}`}
    >
      <div className="logo-3d-inner" style={{ width: size, height: size, animationDelay: `${logoPhase(site.slug) - (opposite ? 4 : 0)}s` }}>
        {/* Front face — monogram + gradient + gloss */}
        <div
          className="logo-3d-face logo-3d-front"
          style={{
            borderRadius: radius,
            background: `linear-gradient(135deg, ${site.gradient[0]}, ${site.gradient[1]})`,
            color: '#fff',
            fontWeight: 900,
            fontSize: frontSize,
            boxShadow: `${shadow}, inset 0 0 ${Math.round(size * 0.12)}px rgba(255,255,255,0.35), inset 0 ${Math.round(-size * 0.06)}px ${Math.round(size * 0.1)}px rgba(0,0,0,0.25)`,
            border: `${ring}px solid rgba(255,255,255,0.45)`,
            textShadow: `0 ${Math.round(size * 0.02)}px ${Math.round(size * 0.04)}px rgba(0,0,0,0.35)`,
            lineHeight: 1,
          }}
        >
          {/* Gloss highlight overlay */}
          <span
            aria-hidden
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: radius,
              background: 'linear-gradient(160deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 45%, rgba(0,0,0,0.12) 100%)',
              pointerEvents: 'none',
            }}
          />
          <span style={{ position: 'relative' }}>{site.monogram}</span>
        </div>

        {/* Back face — nama site (terbalik → rotateY 180) */}
        <div
          className="logo-3d-face logo-3d-back"
          style={{
            borderRadius: radius,
            background: `linear-gradient(135deg, ${site.gradient[1]}, ${site.gradient[0]})`,
            color: 'rgba(255,255,255,0.92)',
            fontWeight: 800,
            fontSize: backSize,
            boxShadow: `${shadow}, inset 0 0 ${Math.round(size * 0.1)}px rgba(255,255,255,0.18)`,
            border: `${ring}px solid rgba(255,255,255,0.3)`,
            letterSpacing: 0.4,
            lineHeight: 1,
            padding: `0 ${Math.round(size * 0.06)}px`,
            textAlign: 'center',
          }}
        >
          <span
            aria-hidden
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: radius,
              background: 'linear-gradient(160deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) 50%)',
              pointerEvents: 'none',
            }}
          />
          <span style={{ position: 'relative' }}>{site.name}</span>
        </div>
      </div>
    </div>
  )
}
