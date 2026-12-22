import { features } from "@/lib/data/master"
import {
  featureRecord,
  featureValues,
  kindOf,
  persons,
} from "@/lib/data/people"
import type {
  ComparisonType,
  FeatureDomain,
  FeatureValues,
  PersonKind,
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

/** 写真の人物がこの人数に満たない間は、合成データの尺度で代用する */
const MIN_FOR_SCALE = 10

const domainScale = (domain: FeatureDomain, kind: PersonKind): Scale => {
  const rows = persons.flatMap((p) => {
    const record = p.kind === kind && featureRecord(p.personId, domain)
    return record ? [record.featureValues] : []
  })
  if (kind === "real" && rows.length < MIN_FOR_SCALE) {
    return domainScale(domain, "synthetic")
  }
  return scaleOf(
    rows,
    features[domain].map((f) => f.id)
  )
}

/**
 * 区分ごとの平均と標準偏差。計測方法が違うため、写真と合成データを混ぜない。
 * どちらも掲載中の人物の中での値で、実在集団の値ではない。
 */
const scales: Record<PersonKind, Scale> = {
  synthetic: {
    ...domainScale("face", "synthetic"),
    ...domainScale("body", "synthetic"),
  },
  real: { ...domainScale("face", "real"), ...domainScale("body", "real") },
}

export const domainsOf = (type: ComparisonType): FeatureDomain[] =>
  type === "full" ? ["face", "body"] : [type]

export const featureIdsOf = (type: ComparisonType) =>
  domainsOf(type).flatMap((d) => features[d].map((f) => f.id))

export const zScore = (
  id: string,
  value: number,
  kind: PersonKind = "synthetic"
) => (value - scales[kind][id].mean) / scales[kind][id].sd

/** 人物または画像の、標準化した特徴量。尺度はその人物の区分のものを使う */
export const vectorOf = (id: string, type: ComparisonType) =>
  domainsOf(type).flatMap((d) => {
    const values = featureValues(id, d)
    return features[d].map((f) => zScore(f.id, values[f.id], kindOf(id)))
  })
