import type { FeatureValues } from "@/lib/domain/types"

/**
 * 顔の特徴点と特徴量の相互変換。
 * 特徴点の番号はMediaPipe Face Landmarker(478点)に合わせている。
 * extractFaceFeatures は写真解析と作図の両方で使う唯一の計算式。
 */
export type Point = { x: number; y: number }
export type Landmarks = Record<number, Point>

/** 左右対応点 [画像の左側, 画像の右側] */
export const PAIRS: [number, number][] = [
  [234, 454],
  [54, 284],
  [103, 332],
  [21, 251],
  [58, 288],
  [172, 397],
  [150, 379],
  [149, 378],
  [33, 263],
  [133, 362],
  [159, 386],
  [145, 374],
  [70, 300],
  [105, 334],
  [107, 336],
  [129, 358],
  [61, 291],
]
const MIDLINE = [10, 168, 2, 0, 17, 152]
export const REQUIRED_LANDMARKS = [...MIDLINE, ...PAIRS.flat()]

const degrees = (rad: number) => (rad * 180) / Math.PI
const average = (...values: number[]) =>
  values.reduce((a, b) => a + b, 0) / values.length

/** 額上部(10)からオトガイ(152)への線が垂直になるよう回転する */
const upright = (p: Landmarks): Landmarks => {
  const angle = Math.atan2(p[152].x - p[10].x, p[152].y - p[10].y)
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  return Object.fromEntries(
    REQUIRED_LANDMARKS.map((i) => [
      i,
      { x: p[i].x * cos - p[i].y * sin, y: p[i].x * sin + p[i].y * cos },
    ])
  )
}

const angleAt = (a: Point, vertex: Point, b: Point) => {
  const u = Math.atan2(a.y - vertex.y, a.x - vertex.x)
  const v = Math.atan2(b.y - vertex.y, b.x - vertex.x)
  const d = Math.abs(degrees(u - v))
  return d > 180 ? 360 - d : d
}

export const extractFaceFeatures = (landmarks: Landmarks): FeatureValues => {
  const p = upright(landmarks)
  const dx = (a: number, b: number) => Math.abs(p[a].x - p[b].x)
  const dy = (a: number, b: number) => Math.abs(p[a].y - p[b].y)
  const width = dx(234, 454)
  const height = dy(10, 152)
  const eye = average(dx(33, 133), dx(362, 263))
  const mouth = dx(61, 291)
  /** 内側から外側への傾き。外側が高いと正 */
  const tilt = (inner: number, outer: number) =>
    degrees(Math.atan2(p[inner].y - p[outer].y, dx(inner, outer)))
  const middle = average(p[10].x, p[152].x, p[168].x, p[2].x)
  const deviation = average(
    ...PAIRS.map(([l, r]) =>
      Math.hypot(p[l].x + p[r].x - 2 * middle, p[l].y - p[r].y)
    )
  )
  return {
    faceAspect: height / width,
    foreheadRatio: dx(54, 284) / width,
    jawRatio: dx(172, 397) / width,
    jawAngle: average(
      angleAt(p[234], p[172], p[152]),
      angleAt(p[454], p[397], p[152])
    ),
    chinHeight: dy(17, 152) / height,
    eyeWidth: eye / width,
    eyeOpenness: average(dy(159, 145), dy(386, 374)) / eye,
    eyeSpacing: dx(133, 362) / width,
    eyeTilt: average(tilt(133, 33), tilt(362, 263)),
    browHeight: average(dy(105, 159), dy(334, 386)) / height,
    browTilt: average(tilt(107, 70), tilt(336, 300)),
    noseWidth: dx(129, 358) / width,
    noseLength: dy(168, 2) / height,
    mouthWidth: mouth / width,
    lipThickness: dy(0, 17) / mouth,
    asymmetry: deviation / width,
  }
}

const radians = (deg: number) => (deg * Math.PI) / 180

/** 目標の顎角になる下顎角の高さを二分法で求める */
const solveJawY = (
  jaw: number,
  zygoma: Point,
  chin: Point,
  target: number,
  shift: number
) => {
  let [low, high] = [zygoma.y + (chin.y - zygoma.y) * 0.3, chin.y * 0.96]
  const side = (y: number, d: number) =>
    angleAt({ x: zygoma.x, y: zygoma.y + d }, { x: jaw, y: y + d }, chin)
  const angle = (y: number) => average(side(y, 0), side(y, shift))
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2
    // 下げるほど角度は小さくなる
    if (angle(mid) > target) low = mid
    else high = mid
  }
  return (low + high) / 2
}

/** 特徴量から特徴点を組み立てる。顔幅100、上端y=0、正中線x=0 */
export const buildFaceLandmarks = (f: FeatureValues): Landmarks => {
  const W = 100
  const H = f.faceAspect * W
  const shift = f.asymmetry * W
  const forehead = (f.foreheadRatio * W) / 2
  const jaw = (f.jawRatio * W) / 2
  const chin = { x: 0, y: H }
  const zygoma = { x: W / 2, y: 0.43 * H }
  const jawY = solveJawY(jaw, zygoma, chin, f.jawAngle, shift)
  const eyeY = 0.319 * H
  const eyeW = f.eyeWidth * W
  const inner = (f.eyeSpacing * W) / 2
  const outer = inner + eyeW
  const eyeRise = Math.tan(radians(f.eyeTilt)) * eyeW
  const open = f.eyeOpenness * eyeW
  const lidX = inner + eyeW / 2
  const lidY = eyeY - eyeRise / 2 - open * 0.55
  const browY = lidY - f.browHeight * H
  const [browIn, browOut] = [inner * 0.75, outer * 1.08]
  const browRise = Math.tan(radians(f.browTilt)) * (browOut - browIn)
  const noseTop = 0.2826 * H
  const mouthHalf = (f.mouthWidth * W) / 2
  const lipBottom = H * (1 - f.chinHeight)
  const lip = f.lipThickness * f.mouthWidth * W

  const right: Record<number, Point> = {
    454: zygoma,
    284: { x: forehead, y: 0.093 * H },
    332: { x: forehead * 0.817, y: 0.044 * H },
    251: { x: forehead * 0.42 + 50 * 0.58, y: 0.16 * H },
    288: {
      x: jaw + (50 - jaw) * 0.45,
      y: jawY - (jawY - zygoma.y) * 0.21,
    },
    397: { x: jaw, y: jawY },
    379: { x: jaw * 0.685, y: jawY + (H - jawY) * 0.56 },
    378: { x: jaw * 0.54, y: jawY + (H - jawY) * 0.73 },
    362: { x: inner, y: eyeY },
    263: { x: outer, y: eyeY - eyeRise },
    386: { x: lidX, y: lidY },
    374: { x: lidX, y: lidY + open },
    336: { x: browIn, y: browY + 1 },
    334: { x: browIn + (browOut - browIn) * 0.6, y: browY },
    300: { x: browOut, y: browY + 1 - browRise },
    358: { x: (f.noseWidth * W) / 2, y: noseTop + f.noseLength * H * 0.8 },
    291: { x: mouthHalf, y: lipBottom - lip * 0.53 },
  }
  const points: Landmarks = {
    10: { x: 0, y: 0 },
    168: { x: 0, y: noseTop },
    2: { x: 0, y: noseTop + f.noseLength * H },
    0: { x: 0, y: lipBottom - lip },
    17: { x: 0, y: lipBottom },
    152: chin,
  }
  for (const [l, r] of PAIRS) {
    points[r] = right[r]
    // 左右差は片側の上下のずれとして描く
    points[l] = { x: -right[r].x, y: right[r].y + shift }
  }
  return points
}
