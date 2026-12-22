import { describe, expect, it } from "vitest"
import { features, referenceValues } from "@/lib/data/master"
import { featureValues, persons } from "@/lib/data/people"
import { buildFaceLandmarks, extractFaceFeatures, type Landmarks } from "./face"

const transform = (
  p: Landmarks,
  scale: number,
  angle: number,
  offset: number
): Landmarks =>
  Object.fromEntries(
    Object.entries(p).map(([i, { x, y }]) => [
      i,
      {
        x: scale * (x * Math.cos(angle) - y * Math.sin(angle)) + offset,
        y: scale * (x * Math.sin(angle) + y * Math.cos(angle)) + offset,
      },
    ])
  )

describe("顔の特徴量", () => {
  it("作図した顔を計測すると元の特徴量に戻る", () => {
    for (const { personId, kind } of persons) {
      if (kind !== "synthetic") continue
      const original = featureValues(personId, "face")
      const measured = extractFaceFeatures(buildFaceLandmarks(original))
      for (const { id, scale } of features.face) {
        const error = Math.abs(measured[id] - original[id]) / scale
        expect(error, `${personId} ${id}`).toBeLessThan(0.15)
      }
    }
  })

  it("画像の拡大・回転・移動に影響されない", () => {
    const points = buildFaceLandmarks(referenceValues("face"))
    const base = extractFaceFeatures(points)
    const moved = extractFaceFeatures(transform(points, 3.7, 0.3, 250))
    for (const { id } of features.face) {
      expect(moved[id], id).toBeCloseTo(base[id], 6)
    }
  })
})
