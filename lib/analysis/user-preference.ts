import { imageById, imagesOfType } from "@/lib/data/people"
import type { ComparisonType, PreferenceComparison } from "@/lib/domain/types"
import { buildProfile, toObservations } from "./preference"
import { featureIdsOf, vectorOf } from "./standardize"

export const COMPARISON_LABELS: Record<ComparisonType, string> = {
  face: "顔だけ",
  body: "身体だけ",
  full: "顔と身体",
}
export const COMPARISON_OPTIONS = Object.entries(COMPARISON_LABELS) as [
  ComparisonType,
  string,
][]

export const poolOf = (type: ComparisonType) =>
  imagesOfType(type).map((image) => ({
    id: image.imageId,
    personId: image.personId,
    z: vectorOf(image.imageId, type),
  }))

/** 部位ごとに別のモデルを推定する。データから消えた画像の回答は使わない */
export const analyzePreference = (
  comparisons: PreferenceComparison[],
  type: ComparisonType
) => {
  const own = comparisons
    .filter((c) => c.comparisonType === type)
    .toSorted((a, b) => a.createdAt.localeCompare(b.createdAt))
  const observations = toObservations(own, (id) =>
    imageById(id) ? vectorOf(id, type) : null
  )
  return {
    comparisons: own,
    observations,
    profile: buildProfile(observations, type, featureIdsOf(type)),
  }
}
