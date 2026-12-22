import { features } from "@/lib/data/master"
import { featureValues, persons } from "@/lib/data/people"
import type {
  ComparisonType,
  FeatureDomain,
  FeatureValues,
} from "@/lib/domain/types"

export type Scale = Record<string, { mean: number; sd: number }>

export const scaleOf = (rows: FeatureValues[], ids: string[]): Scale =>
  Object.fromEntries(
    ids.map((id) => {
      const values = rows.map((r) => r[id])
      const mean = values.reduce((a, b) => a + b, 0) / values.length
      const variance =
        values.reduce((a, b) => a + (b - mean) ** 2, 0) / (values.length - 1)
      return [id, { mean, sd: Math.sqrt(variance) || 1 }]
    })
  )

const domainScale = (domain: FeatureDomain) =>
  scaleOf(
    persons.map((p) => featureValues(p.personId, domain)),
    features[domain].map((f) => f.id)
  )

/** 人物データセット内での平均と標準偏差。実在集団の値ではない */
export const datasetScale: Scale = {
  ...domainScale("face"),
  ...domainScale("body"),
}

export const domainsOf = (type: ComparisonType): FeatureDomain[] =>
  type === "full" ? ["face", "body"] : [type]

export const featureIdsOf = (type: ComparisonType) =>
  domainsOf(type).flatMap((d) => features[d].map((f) => f.id))

export const zScore = (id: string, value: number) =>
  (value - datasetScale[id].mean) / datasetScale[id].sd

/** 欠損値は NaN のまま返す。補完は行わない */
export const standardize = (values: FeatureValues, ids: string[]) =>
  ids.map((id) => (id in values ? zScore(id, values[id]) : NaN))

export const vectorOf = (id: string, type: ComparisonType) =>
  domainsOf(type).flatMap((d) =>
    standardize(
      featureValues(id, d),
      features[d].map((f) => f.id)
    )
  )
