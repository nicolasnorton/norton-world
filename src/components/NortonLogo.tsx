import { useId } from 'react'

interface NortonLogoProps {
  compact?: boolean
  size?: 'sm' | 'md' | 'lg'
  tone?: 'auto' | 'light' | 'dark'
  showWordmark?: boolean
}

/**
 * 01 // The Procedural Wireframe:
 * 45-degree NN vector geometry with terminal & vertex nodes.
 */
export function NortonLogo({
  compact = false,
  size = 'md',
  tone = 'auto',
  showWordmark = true,
}: NortonLogoProps) {
  const gradId = useId()
  const iconWidth = size === 'lg' ? 54 : size === 'sm' ? 30 : 38
  const iconHeight = Math.round((iconWidth * 80) / 120)

  const textSize =
    size === 'lg'
      ? 'text-[17px] sm:text-[19px]'
      : size === 'sm'
        ? 'text-[12px] sm:text-[13px]'
        : 'text-[14px] sm:text-[15px]'

  const isForceDarkSurface = tone === 'light' || tone === 'dark'
  const textColor = isForceDarkSurface ? '#F8FAFC' : 'var(--ink-primary, #F8FAFC)'

  return (
    <span className="inline-flex items-center gap-2.5 select-none" style={{ color: textColor }}>
      <svg
        width={iconWidth}
        height={iconHeight}
        viewBox="0 0 120 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient
            id={gradId}
            x1="16"
            y1="64"
            x2="104"
            y2="16"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="var(--accent-luminous, #2563EB)" />
            <stop offset="50%" stopColor="#16A394" />
            <stop offset="100%" stopColor="var(--accent-signal, #10B981)" />
          </linearGradient>
        </defs>
        <path
          d="M16 64V16L56 56V16"
          stroke={`url(#${gradId})`}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M64 64V24L104 64V16"
          stroke={`url(#${gradId})`}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="64" r="4.5" fill="var(--accent-luminous, #2563EB)" />
        <circle cx="56" cy="16" r="4.5" fill="#1D8FE1" />
        <circle cx="64" cy="64" r="4.5" fill="#16A394" />
        <circle cx="104" cy="16" r="4.5" fill="var(--accent-signal, #10B981)" />
      </svg>

      {showWordmark && (
        compact ? (
          <>
            <span
              className={`font-semibold uppercase tracking-[0.14em] leading-none sm:hidden ${textSize}`}
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              NORTON
            </span>
            <span
              className={`font-semibold uppercase tracking-[0.14em] leading-none hidden sm:inline ${textSize}`}
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              NICOLAS NORTON
            </span>
          </>
        ) : (
          <span
            className={`font-semibold uppercase tracking-[0.14em] leading-none ${textSize}`}
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            NICOLAS NORTON
          </span>
        )
      )}
    </span>
  )
}
