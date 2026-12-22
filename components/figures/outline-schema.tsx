import { smooth } from "@/lib/geometry/path"

/** Pöch分類の区分名を示す模式図。[右半分の点, 滑らかにつなぐか] */
const SHAPES: Record<string, [number, number][] | undefined> = {
  rectangular: [
    [30, 6],
    [34, 14],
    [34, 104],
    [26, 116],
  ],
  square: [
    [38, 16],
    [43, 24],
    [43, 92],
    [34, 104],
  ],
  rhombic: [
    [12, 4],
    [40, 56],
    [10, 116],
  ],
  trapezoidal: [
    [24, 8],
    [42, 96],
    [32, 112],
  ],
  "inverted-trapezoidal": [
    [34, 8],
    [42, 20],
    [20, 112],
  ],
  pentagonal: [
    [32, 6],
    [37, 14],
    [37, 80],
    [8, 116],
  ],
}
const CURVES: Record<string, [number, number][] | undefined> = {
  elliptical: [
    [26, 18],
    [35, 60],
    [26, 102],
  ],
  oval: [
    [32, 16],
    [39, 46],
    [24, 98],
  ],
  "inverted-oval": [
    [24, 22],
    [39, 74],
    [32, 104],
  ],
  round: [
    [36, 26],
    [48, 60],
    [36, 94],
  ],
}

export const OutlineSchema = ({ id, label }: { id: string; label: string }) => {
  const curve = CURVES[id]
  const line = SHAPES[id]
  const [top, bottom] = id === "round" ? [12, 108] : [2, 118]
  const right = (curve ?? line ?? []).map(([x, y]) => ({ x, y }))
  const left = right.map(({ x, y }) => ({ x: -x, y })).toReversed()
  const d = curve
    ? smooth([{ x: 0, y: top }, ...right, { x: 0, y: bottom }, ...left], true)
    : `M${[...right, ...left].map(({ x, y }) => `${x} ${y}`).join("L")}Z`
  return (
    <svg viewBox="-60 -4 120 128" role="img" aria-label={label}>
      <path
        d={d}
        fill="var(--figure)"
        stroke="var(--ink)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}
