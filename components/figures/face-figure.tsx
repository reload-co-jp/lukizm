import { useId } from "react"
import type { FeatureValues } from "@/lib/domain/types"
import { formatFeature } from "@/lib/data/master"
import {
  buildFaceLandmarks,
  type Landmarks,
  type Point,
} from "@/lib/geometry/face"
import { at, smooth } from "@/lib/geometry/path"

const RIGHT = [10, 332, 284, 251, 454, 288, 397, 379, 378, 152]
const LEFT = [149, 150, 172, 58, 234, 21, 54, 103]

export const contourPath = (p: Landmarks) =>
  smooth(
    [...RIGHT, ...LEFT].map((i) => p[i]),
    true
  )

const quad = (a: Point, through: Point, b: Point) =>
  `Q${at({
    x: 2 * through.x - (a.x + b.x) / 2,
    y: 2 * through.y - (a.y + b.y) / 2,
  })} ${at(b)}`

const Eye = ({ p, ids }: { p: Landmarks; ids: number[] }) => {
  const clip = useId()
  const [inner, outer, upper, lower] = ids.map((i) => p[i])
  const center = { x: upper.x, y: (upper.y + lower.y) / 2 }
  const radius = Math.abs(outer.x - inner.x) * 0.22
  const lids = `M${at(inner)}${quad(inner, upper, outer)}${quad(outer, lower, inner)}Z`
  return (
    <>
      <clipPath id={clip}>
        <path d={lids} />
      </clipPath>
      <path d={lids} fill="var(--eye)" stroke="none" />
      <circle
        cx={center.x}
        cy={center.y}
        r={radius}
        fill="var(--iris)"
        stroke="none"
        clipPath={`url(#${clip})`}
      />
      <path d={lids} strokeWidth=".9" />
    </>
  )
}

type Dimension = { a: Point; b: Point; guides?: [Point, Point][] }
/** 特徴量ごとの寸法線。角度と左右差は角や対応点を結ぶ線で示す */
const dimension = (id: string, p: Landmarks): Dimension[] => {
  const [H, W] = [p[152].y, 62]
  const across = (l: number, r: number, y: number): Dimension => ({
    a: { x: p[l].x, y },
    b: { x: p[r].x, y },
    guides: [
      [p[l], { x: p[l].x, y }],
      [p[r], { x: p[r].x, y }],
    ],
  })
  const down = (t: number, b: number): Dimension => ({
    a: { x: W, y: p[t].y },
    b: { x: W, y: p[b].y },
    guides: [
      [p[t], { x: W, y: p[t].y }],
      [p[b], { x: W, y: p[b].y }],
    ],
  })
  switch (id) {
    case "faceAspect":
      return [down(10, 152), across(234, 454, H + 8)]
    case "foreheadRatio":
      return [across(54, 284, -8)]
    case "jawRatio":
      return [across(172, 397, H + 8)]
    case "jawAngle":
      return [
        { a: p[454], b: p[397] },
        { a: p[397], b: p[152] },
      ]
    case "chinHeight":
      return [down(17, 152)]
    case "eyeWidth":
      return [across(362, 263, p[374].y + 6), across(33, 133, p[374].y + 6)]
    case "eyeOpenness":
      return [down(386, 374)]
    case "eyeSpacing":
      return [across(133, 362, p[374].y + 6)]
    case "eyeTilt":
      return [
        { a: p[362], b: p[263] },
        { a: p[133], b: p[33] },
      ]
    case "browHeight":
      return [down(334, 386)]
    case "browTilt":
      return [
        { a: p[336], b: p[300] },
        { a: p[107], b: p[70] },
      ]
    case "noseWidth":
      return [across(129, 358, p[2].y + 4)]
    case "noseLength":
      return [down(168, 2)]
    case "mouthWidth":
      return [across(61, 291, p[17].y + 5)]
    case "lipThickness":
      return [down(0, 17)]
    case "asymmetry":
      return [
        { a: p[33], b: p[263] },
        { a: p[61], b: p[291] },
        { a: p[172], b: p[397] },
      ]
    default:
      return []
  }
}

const Tick = ({ a, b }: { a: Point; b: Point }) => {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
  const [nx, ny] = [(-(b.y - a.y) / length) * 2.2, ((b.x - a.x) / length) * 2.2]
  return (
    <path
      d={`M${at(a)}L${at(b)}M${at({ x: a.x - nx, y: a.y - ny })}L${at({ x: a.x + nx, y: a.y + ny })}M${at({ x: b.x - nx, y: b.y - ny })}L${at({ x: b.x + nx, y: b.y + ny })}`}
      strokeWidth="1.1"
    />
  )
}

export const FaceFigure = ({
  values,
  highlight,
  overlay,
  label,
}: {
  values: FeatureValues
  /** 寸法線を表示する特徴量のID */
  highlight?: string
  /** 輪郭とパーツの位置を重ねる、もう1つの顔 */
  overlay?: FeatureValues
  label: string
}) => {
  const p = buildFaceLandmarks(values)
  const H = p[152].y
  const lipLine = p[0].y + (p[17].y - p[0].y) * 0.44
  const mouth = (d: Landmarks) =>
    `M${at(d[61])}L${at({ x: -5, y: d[0].y })}L${at({ x: 0, y: d[0].y + 1 })}L${at({ x: 5, y: d[0].y })}L${at(d[291])}${quad(d[291], d[17], d[61])}Z`
  const other = overlay && buildFaceLandmarks(overlay)
  return (
    <svg
      viewBox="-78 -34 156 200"
      role="img"
      aria-label={label}
      fill="none"
      stroke="var(--ink)"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.2"
      style={{ width: "100%", height: "auto" }}
    >
      <g stroke="var(--control)" strokeWidth=".9">
        <path
          d={`M${at({ x: p[172].x * 0.72, y: p[172].y })}V${H + 20}Q${p[172].x * 0.8} ${H + 30} -74 ${H + 38}M${at({ x: p[397].x * 0.72, y: p[397].y })}V${H + 20}Q${p[397].x * 0.8} ${H + 30} 74 ${H + 38}`}
        />
        <path
          d={`M${at(p[234])}C-58 -8 -34 -27 0 -27C34 -27 58 -8 ${at(p[454])}`}
          fill="var(--figure-shade)"
        />
        <path
          d={`M-49 ${0.31 * H}c-9 -5 -10 8 -7 16c2 7 6 9 8 6M49 ${0.31 * H}c9 -5 10 8 7 16c-2 7 -6 9 -8 6`}
          fill="var(--figure)"
        />
      </g>
      <path d={contourPath(p)} fill="var(--figure)" />
      <Eye p={p} ids={[362, 263, 386, 374]} />
      <Eye p={p} ids={[133, 33, 159, 145]} />
      <path
        d={`${smooth([p[336], p[334], p[300]])}${smooth([p[107], p[105], p[70]])}`}
        strokeWidth="2.6"
      />
      <path
        d={`M${at(p[358])}q1.5 5 -4 4.5Q3 ${p[2].y + 1} 0 ${p[2].y}Q-3 ${p[2].y + 1} ${at({ x: p[129].x + 4, y: p[129].y + 4.5 })}q-5.5 .5 -4 -4.5`}
      />
      <path
        d={`M3.5 ${p[168].y + 3}Q2.5 ${(p[168].y + p[2].y) / 2} 5 ${p[2].y - 9}`}
        stroke="var(--control)"
        strokeWidth=".8"
      />
      <path d={mouth(p)} fill="var(--figure-shade)" strokeWidth=".9" />
      <path
        d={`M${at(p[61])}Q0 ${lipLine + 1.5} ${at(p[291])}`}
        strokeWidth=".9"
      />
      {other && (
        <g stroke="var(--morph)" strokeDasharray="3 2.4" strokeWidth="1.2">
          <path d={contourPath(other)} />
          <path
            d={`${smooth([other[336], other[334], other[300]])}${smooth([other[107], other[105], other[70]])}`}
          />
          {[
            [362, 263, 386, 374],
            [133, 33, 159, 145],
          ].map(([i, o, u, l]) => (
            <path
              key={i}
              d={`M${at(other[i])}${quad(other[i], other[u], other[o])}${quad(other[o], other[l], other[i])}Z`}
            />
          ))}
          <path d={mouth(other)} />
          <path d={`M${at(other[129])}L${at(other[2])}L${at(other[358])}`} />
        </g>
      )}
      {highlight && (
        <g stroke="var(--morph)">
          {dimension(highlight, p).map((d, i) => (
            <g key={i}>
              {d.guides?.map(([from, to], j) => (
                <path
                  key={j}
                  d={`M${at(from)}L${at(to)}`}
                  strokeWidth=".6"
                  strokeDasharray="1.5 2"
                />
              ))}
              <Tick {...d} />
            </g>
          ))}
          <text
            x="74"
            y="-22"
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
