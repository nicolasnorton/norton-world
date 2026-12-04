interface NortonLogoProps {
  compact?: boolean
  size?: 'sm' | 'md' | 'lg'
  tone?: 'auto' | 'light'
}

/**
 * Geometric monogram + wordmark: a razor-sharp architectural N cut by a tilted
 * orbital trajectory referencing the drivable 3D planet.
 */
export function NortonLogo({ compact = false, size = 'md', tone = 'auto' }: NortonLogoProps) {
  const iconDim = size === 'lg' ? 36 : size === 'sm' ? 22 : 28
  const textSize =
    size === 'lg' ? 'text-xl sm:text-2xl' : size === 'sm' ? 'text-xs sm:text-sm' : 'text-base sm:text-[17px]'
  const colorStyle = tone === 'light' ? { color: '#f6f4ef' } : undefined

  return (
    <span className="inline-flex items-center gap-2.5 select-none" style={colorStyle}>
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer architectural square container */}
        <rect
          x="1.25"
          y="1.25"
          width="29.5"
          height="29.5"
          rx="8"
          fill={tone === 'light' ? '#0e1622' : 'var(--logo-bg, #0e1622)'}
          stroke={tone === 'light' ? 'rgba(255,255,255,0.18)' : 'var(--logo-stroke, rgba(255,255,255,0.18))'}
          strokeWidth="1.25"
        />
        {/* Crisp geometric N strokes */}
        <path
          d="M9.5 22.5V9.5L22.5 22.5V9.5"
          stroke={tone === 'light' ? '#f6f4ef' : 'var(--logo-fg, #f6f4ef)'}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Equatorial orbital trajectory arc */}
        <path
          d="M4.5 19.5C9.8 14.8 21.8 12.6 27.5 13.8"
          stroke="#e7a95b"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Orbital node */}
        <circle cx="24.2" cy="13.4" r="1.85" fill="#34d399" />
      </svg>

      {compact ? (
        <>
          <span className={`font-semibold tracking-[-0.03em] sm:hidden ${textSize}`}>norton</span>
          <span className={`font-semibold tracking-[-0.03em] hidden sm:inline ${textSize}`}>
            nicolás norton
          </span>
        </>
      ) : (
        <span className={`font-semibold tracking-[-0.03em] ${textSize}`}>nicolás norton</span>
      )}
    </span>
  )
}
