import type {
  ComparisonType,
  PreferenceComparison,
  PreferenceProfile,
} from "@/lib/domain/types"
import { dot, invert, multiply } from "./matrix"

/**
 * 特徴量つきBradley-Terryモデル。research/lukizm_research/preference.py と同じ定義。
 * P(左 > 右) = σ(w・(x左 − x右))、w の事前分布は N(0, PRIOR_SD²)。
 * 「両方好み」「両方好みではない」は引き分け(0.5)、「判断できない」は除外する。
 * 好みの強さは記録するが、重みの妥当性が未検証のため推定には使わない。
 */
export const PREFERENCE_VERSION = "preference-bt-0.1.0"
const PRIOR_SD = 0.5

/** これ未満の回答数では推薦や特徴量の傾向を表示しない */
export const MIN_ANSWERS = 10
/** この回答数から適応的比較に切り替える */
export const ADAPTIVE_FROM = 20

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x))

export type Observation = { x: number[]; y: number }

export const outcomeOf = (option: PreferenceComparison["selectedOption"]) =>
  ({ left: 1, right: 0, both: 0.5, neither: 0.5, unsure: null })[option]

export const toObservations = (
  comparisons: PreferenceComparison[],
  vector: (imageId: string) => number[] | null
): Observation[] =>
  comparisons.flatMap((c) => {
    const y = outcomeOf(c.selectedOption)
    const left = vector(c.leftPersonImageId)
    const right = vector(c.rightPersonImageId)
    if (y === null || !left || !right) return []
    return [{ x: left.map((v, i) => v - right[i]), y }]
  })

export const fitWeights = (data: Observation[], dims: number) => {
  let w = Array<number>(dims).fill(0)
  let covariance: number[][] = []
  for (let step = 0; step < 50; step++) {
    const gradient = w.map((v) => -v / PRIOR_SD ** 2)
    const hessian = w.map((_, i) =>
      w.map((_, j) => (i === j ? 1 / PRIOR_SD ** 2 : 0))
    )
    for (const { x, y } of data) {
      const p = sigmoid(dot(w, x))
      for (let i = 0; i < dims; i++) {
        gradient[i] += (y - p) * x[i]
        for (let j = 0; j < dims; j++) {
          hessian[i][j] += p * (1 - p) * x[i] * x[j]
        }
      }
    }
    covariance = invert(hessian)
    const delta = multiply(covariance, gradient)
    w = w.map((v, i) => v + delta[i])
    if (Math.max(...delta.map(Math.abs)) < 1e-8) break
  }
  return { weights: w, covariance }
}

export const buildProfile = (
  data: Observation[],
  comparisonType: ComparisonType,
  featureIds: string[]
): PreferenceProfile => {
  const { weights, covariance } = fitWeights(data, featureIds.length)
  return {
    comparisonType,
    featureIds,
    featureWeights: weights,
    covariance,
    modelVersion: PREFERENCE_VERSION,
    sampleCount: data.length,
  }
}

export type PreferenceScore = {
  /** 線形予測子。データセット平均の人物が0 */
  score: number
  sd: number
  /** 平均的な人物との比較で選ばれる確率の推定値と95%区間 */
  probability: number
  interval: [number, number]
  /** 影響の大きい順 */
  contributions: { id: string; value: number; z: number }[]
}

export const scoreVector = (
  profile: PreferenceProfile,
  z: number[]
): PreferenceScore => {
  const score = dot(profile.featureWeights, z)
  const sd = Math.sqrt(Math.max(dot(z, multiply(profile.covariance, z)), 0))
  return {
    score,
    sd,
    probability: sigmoid(score),
    interval: [sigmoid(score - 1.96 * sd), sigmoid(score + 1.96 * sd)],
    contributions: profile.featureIds
      .map((id, i) => ({
        id,
        value: profile.featureWeights[i] * z[i],
        z: z[i],
      }))
      .toSorted((a, b) => Math.abs(b.value) - Math.abs(a.value)),
  }
}

/** 回答単位の5分割交差検証。引き分けは評価から除く */
export const crossValidate = (data: Observation[], dims: number) => {
  const folds = 5
  if (data.length < 20) return null
  let loss = 0
  let correct = 0
  let count = 0
  for (let f = 0; f < folds; f++) {
    const { weights } = fitWeights(
      data.filter((_, i) => i % folds !== f),
      dims
    )
    for (const { x, y } of data.filter((_, i) => i % folds === f)) {
      if (y === 0.5) continue
      const p = Math.min(Math.max(sigmoid(dot(weights, x)), 1e-9), 1 - 1e-9)
      loss -= y ? Math.log(p) : Math.log(1 - p)
      if (p > 0.5 === (y === 1)) correct++
      count++
    }
  }
  return count
    ? { accuracy: correct / count, logLoss: loss / count, count }
    : null
}

type Candidate = { id: string; personId: string; z: number[] }

/**
 * 次に比べる2枚を選ぶ。profileがなければ無作為、あれば
 * 結果が最も情報を持つ(予測が割れ、かつ不確実な)組を選ぶ。
 */
export const choosePair = (
  pool: Candidate[],
  seen: Set<string>,
  profile: PreferenceProfile | null,
  random: () => number = Math.random
): [Candidate, Candidate] => {
  const draw = (): [Candidate, Candidate] => {
    for (;;) {
      const a = pool[Math.floor(random() * pool.length)]
      const b = pool[Math.floor(random() * pool.length)]
      if (a.personId !== b.personId) return [a, b]
    }
  }
  const candidates = Array.from({ length: 60 }, draw)
  const unseen = candidates.filter(([a, b]) => !seen.has(pairKey(a.id, b.id)))
  const usable = unseen.length ? unseen : candidates
  if (!profile) return usable[0]
  const information = ([a, b]: [Candidate, Candidate]) => {
    const d = a.z.map((v, i) => v - b.z[i])
    const p = sigmoid(dot(profile.featureWeights, d))
    return p * (1 - p) * dot(d, multiply(profile.covariance, d))
  }
  return usable
    .map((pair) => ({ pair, value: information(pair) }))
    .reduce((best, c) => (c.value > best.value ? c : best)).pair
}

export const pairKey = (a: string, b: string) => [a, b].toSorted().join("|")
