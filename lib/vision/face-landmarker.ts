import type { FaceLandmarker } from "@mediapipe/tasks-vision"
import {
  extractFaceFeatures,
  REQUIRED_LANDMARKS,
  type Landmarks,
} from "@/lib/geometry/face"
import type { FeatureValues } from "@/lib/domain/types"

export const VISION_MODEL_VERSION = "mediapipe-face-landmarker-float16-1"

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ""

let instance: Promise<FaceLandmarker> | null = null
const load = () => {
  instance ??= (async () => {
    const { FaceLandmarker } = await import("@mediapipe/tasks-vision")
    return FaceLandmarker.createFromOptions(
      {
        wasmLoaderPath: `${BASE}/mediapipe/vision_wasm_internal.js`,
        wasmBinaryPath: `${BASE}/mediapipe/vision_wasm_internal.wasm`,
      },
      {
        baseOptions: {
          modelAssetPath: `${BASE}/models/face_landmarker.task`,
          delegate: "CPU",
        },
        runningMode: "IMAGE",
        numFaces: 2,
      }
    )
  })()
  // 通信の失敗などの後に、もう一度試せるようにする
  instance.catch(() => {
    instance = null
  })
  return instance
}

export type FaceAnalysis =
  | { ok: false; reason: "no-face" | "multiple-faces" }
  | {
      ok: true
      values: FeatureValues
      /** 画像の幅・高さに対する割合 */
      points: Landmarks
      warnings: string[]
    }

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

export const analyzeFace = async (
  image: ImageBitmap
): Promise<FaceAnalysis> => {
  const landmarker = await load()
  const { faceLandmarks } = landmarker.detect(image)
  if (!faceLandmarks.length) return { ok: false, reason: "no-face" }
  if (faceLandmarks.length > 1) return { ok: false, reason: "multiple-faces" }
  const [found] = faceLandmarks
  const pixels: Landmarks = {}
  const points: Landmarks = {}
  for (const i of REQUIRED_LANDMARKS) {
    const { x, y } = found[i]
    points[i] = { x, y }
    pixels[i] = { x: x * image.width, y: y * image.height }
  }
  return {
    ok: true,
    values: extractFaceFeatures(pixels),
    points,
    warnings: qualityWarnings(pixels),
  }
}
