import "fake-indexeddb/auto"
import { beforeEach, describe, expect, it } from "vitest"
import type {
  MorphologyAnalysis,
  PreferenceComparison,
} from "@/lib/domain/types"
import {
  all,
  put,
  removeEverything,
  removeImageWithAnalyses,
  subscribe,
} from "./db"
import { ensureProfile, NO_CONSENT, updateConsent } from "./profile"
import { buildResearchExport } from "./research-export"

const analysis = (id: string, imageId: string | null): MorphologyAnalysis => ({
  analysisId: id,
  featureType: "face",
  source: "estimated",
  imageId,
  featureValues: {},
  measurements: null,
  method: "m",
  modelVersion: "v",
  featureVersion: "v",
  warnings: [],
  createdAt: "2026-01-01",
})

const comparison: PreferenceComparison = {
  comparisonId: "c1",
  userId: "secret-user",
  leftPersonImageId: "a",
  rightPersonImageId: "b",
  selectedOption: "left",
  preferenceStrength: 2,
  comparisonType: "face",
  strategy: "random",
  datasetVersion: "d",
  experimentId: null,
  createdAt: "2026-01-02T03:04:05Z",
}

beforeEach(removeEverything)

describe("端末内の保存", () => {
  it("写真を消すと、その写真の分析結果も消える", async () => {
    await put("images", { imageId: "i1", blob: new Blob(), createdAt: "" })
    await put("analyses", analysis("a1", "i1"))
    await put("analyses", analysis("a2", null))
    await removeImageWithAnalyses("i1")
    expect(await all("images")).toEqual([])
    expect((await all("analyses")).map((a) => a.analysisId)).toEqual(["a2"])
  })

  it("変更を通知する", async () => {
    const changed: string[] = []
    const stop = subscribe((name) => changed.push(name))
    await put("comparisons", comparison)
    stop()
    expect(changed).toEqual(["comparisons"])
  })

  it("同時に呼んでもプロフィールは1つ", async () => {
    const [a, b] = await Promise.all([ensureProfile(), ensureProfile()])
    expect(a.userId).toBe(b.userId)
    expect(await all("profile")).toHaveLength(1)
  })
})

describe("同意", () => {
  const current = async () => (await ensureProfile()).consent

  it("分析・研究・公開の同意は互いに独立している", async () => {
    await updateConsent({ analysis: true })
    expect(await current()).toMatchObject({
      analysis: true,
      research: false,
      publication: false,
      researchId: null,
    })
  })

  it("撤回して再同意すると研究用の番号が変わる", async () => {
    await updateConsent({ research: true })
    const first = (await current()).researchId
    await updateConsent({ research: false })
    expect((await current()).researchId).toBeNull()
    await updateConsent({ research: true })
    expect((await current()).researchId).not.toBe(first)
  })
})

describe("研究用の書き出し", () => {
  it("同意がなければ作らない", () => {
    expect(() => buildResearchExport(NO_CONSENT, [comparison], [])).toThrow()
  })

  it("userIdと時刻を含めない", () => {
    const text = JSON.stringify(
      buildResearchExport(
        { ...NO_CONSENT, research: true, researchId: "r1" },
        [comparison],
        []
      )
    )
    expect(text).toContain("r1")
    expect(text).not.toContain("secret-user")
    expect(text).not.toContain("03:04")
  })
})
