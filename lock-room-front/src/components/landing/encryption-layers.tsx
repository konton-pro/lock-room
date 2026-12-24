import { useId } from 'react'
import { useI18n } from '@/lib/i18n'

const layers = [
  {
    id: 'server',
    labelKey: 'landing.arch.layer.server',
    detailKey: 'landing.arch.layer.serverDetail',
    y: 314,
  },
  {
    id: 'browser',
    labelKey: 'landing.arch.layer.browser',
    detailKey: 'landing.arch.layer.browserDetail',
    y: 209,
  },
  {
    id: 'entry',
    labelKey: 'landing.arch.layer.entry',
    detailKey: 'landing.arch.layer.entryDetail',
    y: 104,
  },
] as const

// The three faces share a projection so their corners stay aligned as the focus moves.
const face =
  'M-183 -4 -9 -81 Q0 -85 9 -81 L183 -4 Q192 0 183 4 L9 81 Q0 85 -9 81 L-183 4 Q-192 0 -183 -4Z'
const edge =
  'M-187 0V11 Q-187 13 -183 15 L-9 92 Q0 96 9 92 L183 15 Q187 13 187 11V0'

export function EncryptionLayers({
  layer,
}: {
  layer: (typeof layers)[number]['id']
}) {
  const uid = useId()
  const { t } = useI18n()
  const activeLayer = layers.find(({ id }) => id === layer)!
  return (
    <svg className="encryption-layers" viewBox="0 0 660 430" aria-hidden="true">
      <defs>
        <pattern
          id={uid + 'dots'}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2.5" cy="2.5" r=".85" fill="currentColor" />
        </pattern>
        <pattern
          id={uid + 'hatch'}
          width="4"
          height="4"
          patternUnits="userSpaceOnUse"
          patternTransform="skewX(-28)"
        >
          <path d="M0 0V4" stroke="currentColor" strokeWidth="1.5" />
        </pattern>
        <pattern
          id={uid + 'code'}
          width="146"
          height="24"
          patternUnits="userSpaceOnUse"
          patternTransform="matrix(1 .44 -1 .44 0 0)"
        >
          <text fill="currentColor" fontSize="10" letterSpacing="2">
            <tspan x="0" y="10">
              1F 6A 04 B9 2D 0A
            </tspan>
            <tspan x="0" y="22">
              C3 F2 87 0E 9C 51
            </tspan>
          </text>
        </pattern>
        <linearGradient id={uid + 'metal'} x1="0" y1="0" x2="1" y2=".4">
          <stop stopColor="#aaa" />
          <stop offset=".45" stopColor="#fff" />
          <stop offset="1" stopColor="#c5c5c5" />
        </linearGradient>
        <clipPath id={uid + 'surface'}>
          <path d={face} />
        </clipPath>
        <linearGradient id={uid + 'shine'}>
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".52" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform="translate(271 0)">
        <path
          d="M-187 97V323 M187 97V323 M0 23V400"
          stroke="#666"
          strokeDasharray="3 6"
        />
        {layers.map(({ id, labelKey, detailKey, y }) => {
          const selected = id === layer
          const entry = id === 'entry'
          return (
            <g
              key={id}
              data-layer={id}
              transform={`translate(0 ${y})`}
              className={selected ? 'lit' : ''}
            >
              <g className="plate">
                <path d={edge} fill="#101010" stroke="currentColor" />
                <path d={edge} fill={`url(#${uid}hatch)`} />
                <path
                  d={face}
                  fill="#0c0c0c"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  className="plate-light"
                  d={face}
                  fill={`url(#${uid}metal)`}
                />
                <g className="plate-etching">
                  <path
                    d={face}
                    transform="scale(.94)"
                    fill={`url(#${uid}${entry ? 'dots' : 'code'})`}
                    opacity={entry ? 0.5 : 0.84}
                  />
                  {entry && (
                    <g transform="scale(1 .55)" fill="currentColor">
                      <circle
                        r="87"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeDasharray="1 5"
                      />
                      <circle r="78" fill="none" stroke="currentColor" />
                      <path d="M-13 1a31 31 0 1 1 26 0l12 52h-50z" />
                    </g>
                  )}
                  <path
                    d="M-160 0h12m-6 -6v12M148 0h12m-6 -6v12"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                </g>
                <g clipPath={`url(#${uid}surface)`}>
                  <path
                    className="layer-flash"
                    d="M-16 -84h114L16 84H-98Z"
                    fill={`url(#${uid}shine)`}
                  />
                </g>
              </g>
              <g className="layer-caption">
                <path
                  d="M195 0h24l22 -22h18"
                  fill="none"
                  stroke="currentColor"
                />
                <circle cx="195" r="3" fill="currentColor" />
                <text
                  x="270"
                  y="-17"
                  fill="currentColor"
                  fontSize="15"
                  letterSpacing="1"
                >
                  {t(labelKey)}
                </text>
                <text
                  x="270"
                  y="3"
                  fill="currentColor"
                  opacity=".8"
                  fontSize="12"
                  letterSpacing="1"
                >
                  {t(detailKey)}
                </text>
              </g>
            </g>
          )
        })}
        <g
          className="layer-signal"
          style={{ transform: `translate(-187px, ${activeLayer.y - 5}px)` }}
        >
          <circle r="5" fill="white" stroke="#050505" strokeWidth="1.5" />
          <circle
            key={layer}
            className="signal-ring"
            r="7"
            stroke="white"
            fill="none"
          />
        </g>
      </g>
    </svg>
  )
}
