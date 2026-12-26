import type { ReactNode } from 'react'

const FISH = [
  [127, 41, 1.1, 0],
  [98, 57, .72, 1],
  [117, 68, .56, 2],
  [401, 71, -1.2, 3],
  [430, 56, -.78, 4],
] as const

const SPARKS = [
  { d: 'M192 16h3v5h5v3h-5v5h-3v-5h-5v-3h5z', idx: 0 },
  { d: 'M350 87h2v4h4v2h-4v4h-2v-4h-4v-2h4z', idx: 1 },
] as const

const BUBBLES = [
  { d: 'M370 30h5v5h-5z', idx: 0 },
  { d: 'M152 83h4v4h-4z', idx: 1 },
  { d: 'M208 71h3v3h-3z', idx: 2 },
  { d: 'M392 20h3v3h-3z', idx: 3 },
  { d: 'M316 8h3v3h-3z', idx: 4 },
] as const

// Only decorate an empty conversation. Keep the selected avatar as its identity.
export function WelcomeTide({ children }: { children: ReactNode }) {
  return (
    <div className="cete_tide">
      <svg aria-hidden="true" viewBox="0 0 560 124" fill="none">
        <g className="cete_tide_waves" stroke="currentColor" strokeWidth=".9">
          {Array.from({ length: 7 }, (_, i) => (
            <path key={i} className="cete_tide_wave" style={{ '--i': i } as React.CSSProperties} opacity={0.24 - i * 0.027}
              d={`M0 ${72 + 4 * i} C110 ${-30 + i * 15} 180 ${152 - i * 5} 290 65 S440 ${130 + i * 8} 560 ${42 + i * 5}`} />
          ))}
        </g>
        <g fill="currentColor" shapeRendering="crispEdges">
          {FISH.map(([x, y, s, idx]) => (
            <g key={x} className="cete_tide_fish" data-dir={s > 0 ? 'right' : 'left'} style={{ '--i': idx } as React.CSSProperties}>
              <path transform={`translate(${x} ${y}) scale(${s} ${Math.abs(s)})`} opacity=".78"
                d="M0 0h3v2h3V0h3v-2h7v2h3v2h2v3h-2v2h-3v2H9V7H6V5H3v2H0z" />
            </g>
          ))}
          {SPARKS.map(({ d, idx }) => (
            <path key={idx} className="cete_tide_spark" style={{ '--i': idx } as React.CSSProperties} d={d} />
          ))}
          {BUBBLES.map(({ d, idx }) => (
            <path key={idx} className="cete_tide_bubble" style={{ '--i': idx } as React.CSSProperties} opacity=".65" d={d} />
          ))}
        </g>
      </svg>
      {children}
    </div>
  )
}
