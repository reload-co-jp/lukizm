import type { Point } from "./face"

const round = (n: number) => Math.round(n * 100) / 100
export const at = (p: Point) => `${round(p.x)} ${round(p.y)}`

/**
 * すべての点を通る滑らかな曲線(求心性Catmull-Rom)。
 * 点の間隔が不ぞろいでも、角やふくらみが生じにくい。
 */
export const smooth = (points: Point[], closed = false) => {
  const n = points.length
  const get = (i: number) =>
    closed ? points[(i + n) % n] : points[Math.min(Math.max(i, 0), n - 1)]
  /** 点間距離の平方根 */
  const gap = (a: Point, b: Point) =>
    Math.sqrt(Math.hypot(b.x - a.x, b.y - a.y))
  /** from側の制御点。prevは手前の点、toは区間の反対側の点 */
  const control = (prev: Point, from: Point, to: Point) => {
    const before = gap(prev, from)
    const span = gap(from, to)
    if (!before || !span) return from
    const weight = 3 * before * (before + span)
    const axis = (key: "x" | "y") =>
      (before ** 2 * to[key] -
        span ** 2 * prev[key] +
        (2 * before ** 2 + 3 * before * span + span ** 2) * from[key]) /
      weight
    return { x: axis("x"), y: axis("y") }
  }
  let d = `M${at(points[0])}`
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    d += `C${at(control(a, b, c))} ${at(control(e, c, b))} ${at(c)}`
  }
  return closed ? `${d}Z` : d
}
