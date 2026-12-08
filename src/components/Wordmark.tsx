// The footer's full-width name: crisp at the top, softening into a blur towards the baseline, in a sky-to-sun
// gradient. Live SVG text in Outfit, stretched to the full width with textLength.
export function Wordmark({ word }: { word: string }) {
  return (
    <svg className="wordmark" viewBox="0 0 1000 268" role="img" aria-label={word}>
      <defs>
        <linearGradient id="wordmark-color" x1="0" y1="0" x2="0" y2="268" gradientUnits="userSpaceOnUse">
          <stop offset=".1" stopColor="#bfe7ff" />
          <stop offset=".38" stopColor="#44b4e4" />
          <stop offset=".62" stopColor="#2c64cc" />
          <stop offset=".8" stopColor="#7d8fd8" />
          <stop offset=".92" stopColor="#face17" />
        </linearGradient>
        <linearGradient id="wordmark-fade" x1="0" y1="0" x2="0" y2="268" gradientUnits="userSpaceOnUse">
          <stop offset=".3" stopColor="#fff" />
          <stop offset=".82" stopColor="#000" />
        </linearGradient>
        <linearGradient id="wordmark-rise" x1="0" y1="0" x2="0" y2="268" gradientUnits="userSpaceOnUse">
          <stop offset=".3" stopColor="#000" />
          <stop offset=".82" stopColor="#fff" />
        </linearGradient>
        <mask id="wordmark-crisp" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="268">
          <rect width="1000" height="268" fill="url(#wordmark-fade)" />
        </mask>
        <mask id="wordmark-soft" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="268">
          <rect width="1000" height="268" fill="url(#wordmark-rise)" />
        </mask>
        <filter id="wordmark-blur" x="-5%" y="-20%" width="110%" height="140%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <g fill="url(#wordmark-color)" fontFamily="Outfit, sans-serif" fontWeight="600" fontSize="292" letterSpacing="-14">
        <text x="6" y="214" textLength="988" lengthAdjust="spacingAndGlyphs" mask="url(#wordmark-crisp)">{word}</text>
        <g mask="url(#wordmark-soft)">
          <text x="6" y="214" textLength="988" lengthAdjust="spacingAndGlyphs" filter="url(#wordmark-blur)">{word}</text>
        </g>
      </g>
    </svg>
  )
}
