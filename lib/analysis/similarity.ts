import { features } from "@/lib/data/master"
import type { FeatureValues, PersonKind } from "@/lib/domain/types"
import { zScore } from "./standardize"

export const SIMILARITY_VERSION = "similarity-0.1.0"

export type SimilarityScope =
  "face" | "contour" | "eyes" | "brows" | "nose" | "mouth" | "body" | "full"

export const SCOPE_LABELS: Record<SimilarityScope, string> = {
  face: "顔全体",
  contour: "輪郭",
  eyes: "目",
  brows: "眉",
  nose: "鼻",
  mouth: "口",
  body: "身体",
  full: "全体の造形",
}

export const scopeFeatureIds = (scope: SimilarityScope): string[] => {
  const ids = (list: { id: string }[]) => list.map((f) => f.id)
  if (scope === "full") return [...ids(features.face), ...ids(features.body)]
  if (scope === "face" || scope === "body") return ids(features[scope])
  return ids(features.face.filter((f) => f.part === scope))
}

/** 特徴量の重み。初期値はすべて1で、検証後に変更できるよう分離している */
export type Weights = Record<string, number>

export type SimilarityResult = {
  /** 標準化した差の重み付き二乗平均平方根。0が一致 */
  distance: number
  /** exp(-distance² / 2) を0〜100にした表示用の値。確率ではない */
  score: number
  /** 差の小さい順 */
  details: { id: string; difference: number }[]
}

export const compareFeatures = (
  a: FeatureValues,
  b: FeatureValues,
  scope: SimilarityScope,
  weights: Weights = {},
  kind: PersonKind = "synthetic"
): SimilarityResult | null => {
  const details = scopeFeatureIds(scope)
    .filter((id) => id in a && id in b)
    .map((id) => ({
      id,
      difference: zScore(id, a[id], kind) - zScore(id, b[id], kind),
    }))
  const total = details.reduce((sum, d) => sum + (weights[d.id] ?? 1), 0)
  if (!total) return null
  const distance = Math.sqrt(
    details.reduce(
      (sum, d) => sum + (weights[d.id] ?? 1) * d.difference ** 2,
      0
    ) / total
  )
  return {
    distance,
    score: 100 * Math.exp((-distance * distance) / 2),
    details: details.toSorted(
      (x, y) => Math.abs(x.difference) - Math.abs(y.difference)
    ),
  }
}

export const rankSimilar = <T>(
  target: FeatureValues,
  candidates: T[],
  valuesOf: (candidate: T) => FeatureValues,
  scope: SimilarityScope,
  kind: PersonKind = "synthetic"
) =>
  candidates
    .flatMap((candidate) => {
      const result = compareFeatures(
        target,
        valuesOf(candidate),
        scope,
        {},
        kind
      )
      return result ? [{ candidate, ...result }] : []
    })
    .toSorted((a, b) => a.distance - b.distance)
