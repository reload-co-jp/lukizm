import type { Landmarks } from "./face"

/** 横向き・傾き・解像度を調べ、計測に影響する点を文章で返す */
export const qualityWarnings = (p: Landmarks): string[] => {
  const warnings: string[] = []
  const left = Math.abs(p[2].x - p[234].x)
  const right = Math.abs(p[454].x - p[2].x)
  const turn = Math.abs(left - right) / (left + right)
  if (turn > 0.12) {
    warnings.push(
      "顔が横を向いています。幅と左右差の値が実際とずれている可能性があります。"
    )
  }
  if (Math.hypot(p[454].x - p[234].x, p[454].y - p[234].y) < 200) {
    warnings.push(
      "顔が小さく写っています。目や唇など細かい部分の誤差が大きくなります。"
    )
  }
  return warnings
}
