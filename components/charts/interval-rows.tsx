import type { ReactNode } from "react"
import { styled } from "@/lib/styled"

const List = styled(
  "ul",
  `display:grid;gap:.125rem;font-size:.875rem;
& li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.125rem 1rem;align-items:center;padding:.375rem 0}
& li>div{grid-column:1/-1;position:relative;height:1.25rem;background:linear-gradient(var(--line),var(--line)) center/100% 1px no-repeat}
& .zero{position:absolute;left:var(--z);top:0;bottom:0;width:1px;background:var(--control)}
& .range{position:absolute;left:var(--l);width:var(--w);top:calc(50% - 1px);height:2px;background:var(--c)}
& .dot{position:absolute;left:var(--p);top:calc(50% - .3125rem);width:.625rem;height:.625rem;margin-left:-.3125rem;border-radius:50%;background:var(--c);box-shadow:0 0 0 2px var(--surface)}
& b{font-weight:400;font-variant-numeric:tabular-nums;color:var(--muted)}
@media(min-width:40rem){& li{grid-template-columns:13rem minmax(0,1fr) 9rem}& li>div{grid-column:auto;grid-row:1;grid-column:2}& b{grid-column:3;text-align:end}}`
)

/** 推定値と95%区間を1行ずつ示す */
export const IntervalRows = ({
  rows,
  domain,
  zero,
  color,
}: {
  rows: {
    key: string
    label: ReactNode
    value: number
    low: number
    high: number
    text: string
  }[]
  domain: [number, number]
  zero?: number
  color: string
}) => {
  const at = (v: number) =>
    ((Math.min(Math.max(v, domain[0]), domain[1]) - domain[0]) /
      (domain[1] - domain[0])) *
    100
  return (
    <List style={{ "--c": color } as React.CSSProperties}>
      {rows.map((r) => (
        <li key={r.key}>
          <span>{r.label}</span>
          <b>{r.text}</b>
          <div aria-hidden="true">
            {zero !== undefined && (
              <span
                className="zero"
                style={{ "--z": `${at(zero)}%` } as React.CSSProperties}
              />
            )}
            <span
              className="range"
              style={
                {
                  "--l": `${at(r.low)}%`,
                  "--w": `${at(r.high) - at(r.low)}%`,
                } as React.CSSProperties
              }
            />
            <span
              className="dot"
              style={{ "--p": `${at(r.value)}%` } as React.CSSProperties}
            />
          </div>
        </li>
      ))}
    </List>
  )
}
