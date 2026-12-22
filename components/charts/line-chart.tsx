"use client"

import { useState } from "react"
import { styled } from "@/lib/styled"

type Series = {
  name: string
  color: string
  values: number[]
  errors: number[]
}

const Box = styled(
  "div",
  `position:relative;max-width:40rem;
& ul{display:flex;gap:1.25rem;font-size:.8125rem;margin-bottom:.5rem}
& li{display:flex;align-items:center;gap:.5rem}
& li i{width:1rem;height:2px;background:var(--c)}
& .tip{position:absolute;top:2.5rem;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:.5rem .75rem;font-size:.8125rem;line-height:1.6;pointer-events:none;white-space:nowrap}
& .tip b{font-variant-numeric:tabular-nums}`
)
const [W, H, L, R, T, B] = [600, 300, 44, 16, 12, 44]

export const LineChart = ({
  x,
  xLabel,
  yLabel,
  domain,
  ticks,
  series,
}: {
  x: number[]
  xLabel: string
  yLabel: string
  domain: [number, number]
  ticks: number[]
  series: Series[]
}) => {
  const [active, setActive] = useState<number | null>(null)
  const px = (i: number) => L + 16 + ((W - L - R - 32) * i) / (x.length - 1)
  const py = (v: number) =>
    T + ((H - T - B) * (domain[1] - v)) / (domain[1] - domain[0])
  return (
    <Box onPointerLeave={() => setActive(null)}>
      <ul>
        {series.map((s) => (
          <li key={s.name}>
            <i style={{ "--c": s.color } as React.CSSProperties} />
            {s.name}
          </li>
        ))}
      </ul>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${xLabel}ごとの${yLabel}。値は下の表にもあります`}
        fontSize="13"
        fill="var(--muted)"
      >
        {ticks.map((t) => (
          <g key={t}>
            <path d={`M${L} ${py(t)}H${W - R}`} stroke="var(--line)" />
            <text x={L - 8} y={py(t) + 4} textAnchor="end">
              {t.toFixed(1)}
            </text>
          </g>
        ))}
        {x.map((v, i) => (
          <text key={v} x={px(i)} y={H - B + 20} textAnchor="middle">
            {v}
          </text>
        ))}
        <text x={(W + L) / 2} y={H - 4} textAnchor="middle">
          {xLabel}
        </text>
        {active !== null && (
          <path d={`M${px(active)} ${T}V${H - B}`} stroke="var(--control)" />
        )}
        {series.map((s) => (
          <g key={s.name}>
            <path
              d={`M${s.values.map((v, i) => `${px(i)} ${py(v + s.errors[i])}`).join("L")}L${s.values
                .map((v, i) => `${px(i)} ${py(v - s.errors[i])}`)
                .toReversed()
                .join("L")}Z`}
              fill={s.color}
              opacity=".12"
            />
            <path
              d={`M${s.values.map((v, i) => `${px(i)} ${py(v)}`).join("L")}`}
              fill="none"
              stroke={s.color}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {s.values.map((v, i) => (
              <circle
                key={i}
                cx={px(i)}
                cy={py(v)}
                r="4.5"
                fill={s.color}
                stroke="var(--surface)"
                strokeWidth="2"
              />
            ))}
          </g>
        ))}
        {x.map((v, i) => (
          <rect
            key={v}
            x={px(i) - 50}
            y={T}
            width="100"
            height={H - T - B}
            fill="transparent"
            onPointerEnter={() => setActive(i)}
          />
        ))}
      </svg>
      {active !== null && (
        <div
          className="tip"
          style={
            active < x.length / 2
              ? { left: `${(px(active) / W) * 100 + 2}%` }
              : { right: `${100 - (px(active) / W) * 100 + 2}%` }
          }
        >
          {xLabel} {x[active]}
          {series.map((s) => (
            <div key={s.name}>
              <b>{s.values[active].toFixed(2)}</b> ±
              {s.errors[active].toFixed(2)} {s.name}
            </div>
          ))}
        </div>
      )}
    </Box>
  )
}
