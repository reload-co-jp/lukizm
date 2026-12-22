import { faceClusterModel, features, taxonomyById } from "@/lib/data/master"
import type { BodyMeasurements, FeatureValues } from "@/lib/domain/types"

export type Membership = { id: string; label: string; share: number }

const softShares = (items: { id: string; label: string; d2: number }[]) => {
  const min = Math.min(...items.map((i) => i.d2))
  const raw = items.map((i) => Math.exp(-(i.d2 - min) / 2))
  const total = raw.reduce((a, b) => a + b, 0)
  return items
    .map(({ id, label }, i) => ({ id, label, share: raw[i] / total }))
    .toSorted((a, b) => b.share - a.share)
}

/** 6原型の中での相対的な近さ。確率ではない */
export const outlineMembership = (values: FeatureValues): Membership[] => {
  const scale = Object.fromEntries(features.face.map((f) => [f.id, f.scale]))
  return softShares(
    taxonomyById("lk-outline").categories.map((c) => ({
      id: c.id,
      label: c.nameJa,
      d2: Object.entries(c.prototype ?? {}).reduce(
        (sum, [id, v]) => sum + ((values[id] - v) / scale[id]) ** 2,
        0
      ),
    }))
  )
}

export const clusterMembership = (values: FeatureValues): Membership[] => {
  const { clusters, mean, scale } = faceClusterModel
  return softShares(
    clusters.map((c) => ({
      id: c.id,
      label: c.nameJa,
      d2: Object.entries(c.center).reduce(
        (sum, [id, center]) =>
          sum + ((values[id] - mean[id]) / scale[id] - center) ** 2,
        0
      ),
    }))
  )
}

export type Somatotype = {
  endomorphy: number | null
  mesomorphy: number | null
  ectomorphy: number | null
}

/** 指標は0.1未満にならない(マニュアルの規定) */
const rating = (value: number) => Math.max(value, 0.1)

export const heathCarter = (m: BodyMeasurements): Somatotype => {
  const { height, weight, triceps, subscapular, supraspinale } = m
  const { medialCalf, humerus, femur, armGirth, calfGirth } = m

  let endomorphy: number | null = null
  if (height && triceps && subscapular && supraspinale) {
    const x = ((triceps + subscapular + supraspinale) * 170.18) / height
    endomorphy = rating(
      -0.7182 + 0.1451 * x - 0.00068 * x ** 2 + 0.0000014 * x ** 3
    )
  }

  let mesomorphy: number | null = null
  if (
    height &&
    humerus &&
    femur &&
    armGirth &&
    calfGirth &&
    triceps &&
    medialCalf
  ) {
    mesomorphy = rating(
      0.858 * humerus +
        0.601 * femur +
        0.188 * (armGirth - triceps / 10) +
        0.161 * (calfGirth - medialCalf / 10) -
        0.131 * height +
        4.5
    )
  }

  let ectomorphy: number | null = null
  if (height && weight) {
    const hwr = height / Math.cbrt(weight)
    if (hwr >= 40.75) ectomorphy = 0.732 * hwr - 28.58
    else if (hwr > 38.25) ectomorphy = 0.463 * hwr - 17.63
    else ectomorphy = 0.1
    ectomorphy = rating(ectomorphy)
  }
  return { endomorphy, mesomorphy, ectomorphy }
}

/** 当てはまるFFITカテゴリーのID。計測値が足りなければ null */
export const ffit = (m: BodyMeasurements): string[] | null => {
  if (!m.bust || !m.waist || !m.highHip || !m.hip) return null
  const bust = m.bust / 2.54
  const waist = m.waist / 2.54
  const hip = m.hip / 2.54
  const highHipRatio = m.highHip / m.waist
  const bh = bust - hip
  const hb = hip - bust
  const bw = bust - waist
  const hw = hip - waist
  const rules: [string, boolean][] = [
    ["hourglass", bh <= 1 && hb < 3.6 && (bw >= 9 || hw >= 10)],
    [
      "bottom-hourglass",
      hb >= 3.6 && hb < 10 && hw >= 9 && highHipRatio < 1.193,
    ],
    ["top-hourglass", bh > 1 && bh < 10 && bw >= 9],
    ["spoon", hb > 2 && hw >= 7 && highHipRatio >= 1.193],
    ["triangle", hb >= 3.6 && hw < 9],
    ["inverted-triangle", bh >= 3.6 && bw < 9],
    ["rectangle", hb < 3.6 && bh < 3.6 && bw < 9 && hw < 10],
  ]
  return rules.filter(([, match]) => match).map(([id]) => id)
}

const BODY_RATIOS: [string, keyof BodyMeasurements][] = [
  ["shoulderToHeight", "shoulder"],
  ["bustToHeight", "bust"],
  ["waistToHeight", "waist"],
  ["highHipToHeight", "highHip"],
  ["hipToHeight", "hip"],
  ["legToHeight", "inseam"],
]

/** 入力のない項目は結果に含めない */
export const bodyFeatures = (m: BodyMeasurements): FeatureValues => {
  const { height } = m
  if (!height) return {}
  return Object.fromEntries(
    BODY_RATIOS.flatMap(([id, key]) => {
      const value = m[key]
      return value ? [[id, value / height]] : []
    })
  )
}
