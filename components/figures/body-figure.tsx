import type { FeatureValues } from "@/lib/domain/types"
import { features, formatFeature } from "@/lib/data/master"
import type { Point } from "@/lib/geometry/face"
import { smooth } from "@/lib/geometry/path"

const HEIGHT = 200
/** 周径から正面の半幅への換算。断面を縦横比1.35の楕円とみなした作図上の近似 */
const halfWidth = (ratio: number) =>
  (ratio * HEIGHT) / (Math.PI * (1 + 1 / 1.35))

const mirror = (points: Point[]) =>
  points.map(({ x, y }) => ({ x: -x, y })).toReversed()

export const canDrawBody = (values: FeatureValues) =>
  features.body.every((f) => Number.isFinite(values[f.id]))

const levels = (values: FeatureValues) => {
  const crotch = HEIGHT * (1 - values.legToHeight)
  const atTorso = (t: number) => 36 + (crotch - 36) * t
  return {
    crotch,
    shoulder: { x: (values.shoulderToHeight * HEIGHT) / 2, y: 36 },
    bust: { x: halfWidth(values.bustToHeight), y: atTorso(0.28) },
    waist: { x: halfWidth(values.waistToHeight), y: atTorso(0.57) },
    highHip: { x: halfWidth(values.highHipToHeight), y: atTorso(0.75) },
    hip: { x: halfWidth(values.hipToHeight), y: atTorso(0.94) },
  }
}

export const BodyFigure = ({
  values,
  highlight,
  overlay,
  label,
}: {
  values: FeatureValues
  highlight?: string
  overlay?: FeatureValues
  label: string
}) => {
  const outline = (v: FeatureValues) => {
    const l = levels(v)
    const leg = HEIGHT - l.crotch
    const right: Point[] = [
      { x: 5.5, y: 27 },
      { x: 7, y: 31.5 },
      { x: l.shoulder.x * 0.72, y: 34 },
      { x: l.shoulder.x + 1.5, y: 39 },
      { x: (l.shoulder.x + l.bust.x) / 2 - 1, y: 47 },
      l.bust,
      l.waist,
      l.highHip,
      l.hip,
      { x: l.hip.x * 0.86, y: l.crotch + leg * 0.2 },
      { x: l.hip.x * 0.62, y: l.crotch + leg * 0.47 },
      { x: l.hip.x * 0.64, y: l.crotch + leg * 0.62 },
      { x: l.hip.x * 0.42, y: l.crotch + leg * 0.93 },
      { x: l.hip.x * 0.5, y: HEIGHT },
    ]
    const inner: Point[] = [
      { x: 2.6, y: HEIGHT },
      { x: 3.2, y: l.crotch + leg * 0.9 },
      { x: 2, y: l.crotch + leg * 0.6 },
      { x: 2.4, y: l.crotch + leg * 0.47 },
      { x: 0.8, y: l.crotch + leg * 0.1 },
      { x: 0, y: l.crotch },
    ]
    return `${smooth(right)}L${smooth(inner).slice(1)}L${smooth(mirror(inner)).slice(1)}L${smooth(mirror(right)).slice(1)}`
  }
  const l = levels(values)
  const arm = (side: 1 | -1) => {
    const s = l.shoulder.x
    const hand = Math.max(l.hip.x, s) + 8
    const points = [
      { x: s - 3, y: 37 },
      { x: s + 3, y: 42 },
      { x: (s + hand) / 2 + 3.5, y: 68 },
      { x: hand + 2, y: 94 },
      { x: hand + 2.5, y: 108 },
      { x: hand - 1, y: 108 },
      { x: hand - 3, y: 94 },
      { x: (s + hand) / 2 - 2.5, y: 68 },
      { x: s - 4, y: 48 },
    ]
    return smooth(
      points.map(({ x, y }) => ({ x: x * side, y })),
      true
    )
  }
  const mark: Record<string, Point> = {
    shoulderToHeight: l.shoulder,
    bustToHeight: l.bust,
    waistToHeight: l.waist,
    highHipToHeight: l.highHip,
    hipToHeight: l.hip,
  }
  const level = highlight ? mark[highlight] : undefined
  return (
    <svg
      viewBox="-78 -6 156 214"
      role="img"
      aria-label={label}
      fill="none"
      stroke="var(--ink)"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="1.1"
      style={{ width: "100%", height: "auto" }}
    >
      <path d={arm(1)} fill="var(--figure-shade)" stroke="var(--control)" />
      <path d={arm(-1)} fill="var(--figure-shade)" stroke="var(--control)" />
      <path d={outline(values)} fill="var(--figure)" />
      <ellipse cx="0" cy="14.5" rx="9.6" ry="13.6" fill="var(--figure)" />
      {overlay && (
        <path
          d={outline(overlay)}
          stroke="var(--morph)"
          strokeDasharray="3 2.4"
          strokeWidth="1.2"
        />
      )}
      {highlight && (
        <g stroke="var(--morph)" strokeWidth="1.2">
          {level && (
            <path
              d={`M${-level.x} ${level.y}H${level.x}M${-level.x} ${level.y - 3}v6M${level.x} ${level.y - 3}v6`}
            />
          )}
          {highlight === "legToHeight" && (
            <path d={`M44 ${l.crotch}V200M41 ${l.crotch}h6M41 200h6`} />
          )}
          <text
            x="74"
            y="8"
            textAnchor="end"
            fontSize="10"
            fontWeight="600"
            fill="var(--morph-text)"
            stroke="none"
          >
            {formatFeature(highlight, values[highlight])}
          </text>
        </g>
      )}
    </svg>
  )
}
