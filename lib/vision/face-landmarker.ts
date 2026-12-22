import type { FaceLandmarker } from "@mediapipe/tasks-vision"
import {
  extractFaceFeatures,
  REQUIRED_LANDMARKS,
  type Landmarks,
} from "@/lib/geometry/face"
import { qualityWarnings } from "@/lib/geometry/quality"
import type { FeatureValues } from "@/lib/domain/types"

export const VISION_MODEL_VERSION = "mediapipe-face-landmarker-float16-1"

let instance: Promise<FaceLandmarker> | null = null
const load = () => {
  instance ??= (async () => {
    const { FaceLandmarker } = await import("@mediapipe/tasks-vision")
    return FaceLandmarker.createFromOptions(
      {
        wasmLoaderPath: "/mediapipe/vision_wasm_internal.js",
        wasmBinaryPath: "/mediapipe/vision_wasm_internal.wasm",
      },
      {
        baseOptions: {
          modelAssetPath: "/models/face_landmarker.task",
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
