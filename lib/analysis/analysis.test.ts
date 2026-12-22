import { describe, expect, it } from "vitest"
import { features, referenceValues } from "@/lib/data/master"
import { featureValues, images, persons as allPersons } from "@/lib/data/people"
import type { PreferenceComparison } from "@/lib/domain/types"
import {
  bodyFeatures,
  clusterMembership,
  ffit,
  heathCarter,
  outlineMembership,
} from "./classify"
import {
  buildProfile,
  choosePair,
  crossValidate,
  outcomeOf,
  pairKey,
  scoreVector,
  toObservations,
} from "./preference"
import { compareFeatures, rankSimilar } from "./similarity"
import { featureIdsOf, vectorOf } from "./standardize"

const persons = allPersons.filter((p) => p.kind === "synthetic")

/** 再現可能な乱数 */
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}

describe("heathCarter", () => {
  it("計測値がそろった指標だけを計算する", () => {
    const result = heathCarter({ height: 170, weight: 60 })
    expect(result.ectomorphy).toBeCloseTo(
      0.732 * (170 / Math.cbrt(60)) - 28.58,
      6
    )
    expect(result.endomorphy).toBeNull()
    expect(result.mesomorphy).toBeNull()
  })

  it("身長170.18cm・皮下脂肪厚の合計30mmの内胚葉型", () => {
    const { endomorphy } = heathCarter({
      height: 170.18,
      triceps: 10,
      subscapular: 10,
      supraspinale: 10,
    })
    expect(endomorphy).toBeCloseTo(-0.7182 + 4.353 - 0.612 + 0.0378, 4)
  })

  it("HWRの境界で式を切り替え、下限は0.1", () => {
    const at = (hwr: number) =>
      heathCarter({ height: hwr * 4, weight: 64 }).ectomorphy
    expect(at(40.75)).toBeCloseTo(1.249, 3)
    expect(at(40)).toBeCloseTo(0.89, 3)
    expect(at(38.25)).toBe(0.1)
  })
})

describe("ffit", () => {
  const inches = (bust: number, waist: number, highHip: number, hip: number) =>
    ffit({
      bust: bust * 2.54,
      waist: waist * 2.54,
      highHip: highHip * 2.54,
      hip: hip * 2.54,
    })

  it.each([
    [[36, 26, 33, 37], "hourglass"],
    [[34, 28, 32, 39], "bottom-hourglass"],
    [[40, 30, 34, 37], "top-hourglass"],
    [[34, 28, 36, 38], "spoon"],
    [[34, 32, 35, 38], "triangle"],
    [[40, 33, 34, 35], "inverted-triangle"],
    [[35, 31, 33, 36], "rectangle"],
  ] as const)("%j は %s を含む", (values, expected) => {
    const [bust, waist, highHip, hip] = values
    expect(inches(bust, waist, highHip, hip)).toContain(expected)
  })

  it("計測値が欠けていれば判定しない", () => {
    expect(ffit({ bust: 80, waist: 60, hip: 85 })).toBeNull()
  })
})

describe("分類への所属度", () => {
  it("合計が1になり、基準値は均整に最も近い", () => {
    const result = outlineMembership(referenceValues("face"))
    expect(result[0].id).toBe("balanced")
    expect(result.reduce((s, m) => s + m.share, 0)).toBeCloseTo(1)
    const clusters = clusterMembership(referenceValues("face"))
    expect(clusters.reduce((s, m) => s + m.share, 0)).toBeCloseTo(1)
  })
})

describe("bodyFeatures", () => {
  it("入力のない項目を補完しない", () => {
    expect(bodyFeatures({ height: 160, waist: 72 })).toEqual({
      waistToHeight: 0.45,
    })
    expect(bodyFeatures({ waist: 72 })).toEqual({})
  })
})

describe("類似度", () => {
  const values = (id: string) => featureValues(id, "face")

  it("同じ造形は距離0・スコア100", () => {
    const result = compareFeatures(values("syn-001"), values("syn-001"), "face")
    expect(result).toMatchObject({ distance: 0, score: 100 })
  })

  it("共通する特徴量がなければ比較しない", () => {
    expect(compareFeatures(values("syn-001"), {}, "face")).toBeNull()
  })

  it("重み0の特徴量は距離に影響しない", () => {
    const a = values("syn-001")
    const b = { ...a, eyeTilt: a.eyeTilt + 10 }
    expect(compareFeatures(a, b, "eyes")?.distance).toBeGreaterThan(1)
    expect(compareFeatures(a, b, "eyes", { eyeTilt: 0 })?.distance).toBe(0)
  })

  it("本人が最上位になる", () => {
    const ranked = rankSimilar(
      values("syn-007"),
      persons,
      (p) => values(p.personId),
      "face"
    )
    expect(ranked[0].candidate.personId).toBe("syn-007")
  })
})

describe("好みの推定", () => {
  const ids = featureIdsOf("face")
  const faces = images.filter(
    (i) => i.imageType === "face" && i.personId.startsWith("syn-")
  )
  const pool = faces.map((i) => ({
    id: i.imageId,
    personId: i.personId,
    z: vectorOf(i.imageId, "face"),
  }))
  const target = ids.indexOf("eyeOpenness")

  const answer = (count: number): PreferenceComparison[] => {
    const random = seeded(1)
    return Array.from({ length: count }, (_, n) => {
      const [a, b] = choosePair(pool, new Set(), null, random)
      return {
        comparisonId: String(n),
        userId: "u",
        leftPersonImageId: a.id,
        rightPersonImageId: b.id,
        selectedOption: a.z[target] > b.z[target] ? "left" : "right",
        preferenceStrength: null,
        comparisonType: "face",
        strategy: "random",
        datasetVersion: "test",
        experimentId: null,
        createdAt: "",
      }
    })
  }
  const vector = (id: string) => vectorOf(id, "face")

  it("回答を決めている特徴量を最も重く推定する", () => {
    const profile = buildProfile(
      toObservations(answer(60), vector),
      "face",
      ids
    )
    expect(Math.max(...profile.featureWeights)).toBe(
      profile.featureWeights[target]
    )
    expect(profile.sampleCount).toBe(60)
  })

  it("同じ回答から同じ結果を再現する", () => {
    const build = () =>
      buildProfile(toObservations(answer(30), vector), "face", ids)
    expect(build()).toEqual(build())
  })

  it("回答が増えると不確実性が下がる", () => {
    const sd = (count: number) =>
      scoreVector(
        buildProfile(toObservations(answer(count), vector), "face", ids),
        pool[0].z
      ).sd
    expect(sd(60)).toBeLessThan(sd(10))
  })

  it("引き分けは0.5、判断できないは除外", () => {
    expect(outcomeOf("both")).toBe(0.5)
    expect(outcomeOf("neither")).toBe(0.5)
    const unsure = answer(3).map((c) => ({
      ...c,
      selectedOption: "unsure" as const,
    }))
    expect(toObservations(unsure, vector)).toEqual([])
  })

  it("回答が少なければ交差検証を行わない", () => {
    expect(
      crossValidate(toObservations(answer(19), vector), ids.length)
    ).toBeNull()
    const result = crossValidate(toObservations(answer(80), vector), ids.length)
    expect(result?.accuracy).toBeGreaterThan(0.6)
  })

  it("同じ人物どうし・回答済みの組を避ける", () => {
    const random = seeded(3)
    const seen = new Set<string>()
    const profile = buildProfile(
      toObservations(answer(20), vector),
      "face",
      ids
    )
    for (let i = 0; i < 40; i++) {
      const [a, b] = choosePair(pool, seen, i % 2 ? profile : null, random)
      expect(a.personId).not.toBe(b.personId)
      expect(seen.has(pairKey(a.id, b.id))).toBe(false)
      seen.add(pairKey(a.id, b.id))
    }
  })
})

describe("マスターデータ", () => {
  it("すべての人物に定義済みの特徴量がそろう", () => {
    for (const { personId } of persons) {
      for (const domain of ["face", "body"] as const) {
        expect(Object.keys(featureValues(personId, domain)).sort()).toEqual(
          features[domain].map((f) => f.id).sort()
        )
      }
    }
  })
})
