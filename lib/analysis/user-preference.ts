import { imageById, imagesFor, kindOf } from "@/lib/data/people"
import type {
  ComparisonType,
  PersonKind,
  PreferenceComparison,
} from "@/lib/domain/types"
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

export const poolOf = (type: ComparisonType, kind: PersonKind) =>
  imagesFor("preference", type, kind).map((image) => ({
    id: image.imageId,
    personId: image.personId,
    z: vectorOf(image.imageId, type),
  }))

/** 部位と、写真・図の区分ごとに別のモデルを推定する。データから消えた画像の回答は使わない */
export const analyzePreference = (
  comparisons: PreferenceComparison[],
  type: ComparisonType,
  kind: PersonKind
) => {
  const own = comparisons
    .filter(
      (c) => c.comparisonType === type && kindOf(c.leftPersonImageId) === kind
    )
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
