import { describe, expect, it } from "vitest"
import type {
  ImagePermission,
  PeopleDataset,
  PermissionStatus,
} from "@/lib/domain/types"
import { features } from "@/lib/data/master"
import { images, persons } from "./people"
import {
  allows,
  assertPublishable,
  isExpired,
  todayInJapan,
  withoutExpired,
} from "./permission"

const permission: ImagePermission = {
  subjectRecordId: "S-1",
  copyrightRecordId: "C-1",
  measurement: true,
  uses: ["profile"],
  grantedAt: "2026-01-01",
  expiresAt: "2026-12-31",
}
const photo = {
  ...images[0],
  personId: persons[0].personId,
  imagePath: "/people/x.jpg",
  permissionStatus: "granted" as PermissionStatus,
  permission,
}
const dataset = (change: object): PeopleDataset => ({
  datasetVersion: "t",
  kind: "real",
  note: "",
  persons: [persons[0]],
  images: [{ ...photo, ...change }],
  features: [],
})

describe("画像の公開条件", () => {
  it("許諾の記録がそろった写真は公開できる", () => {
    expect(() => assertPublishable(dataset({}))).not.toThrow()
  })

  it.each([
    ["確認中", { permissionStatus: "pending" }],
    ["不許可", { permissionStatus: "denied" }],
    ["許諾の記録なし", { permission: undefined }],
    ["許諾不要とされた写真", { permissionStatus: "not-required" }],
    ["利用条件が空", { license: "" }],
    ["帰属表示が空", { attribution: "" }],
    [
      "本人の許諾なし",
      { permission: { ...permission, subjectRecordId: "" } },
    ],
    [
      "著作権者の許諾なし",
      { permission: { ...permission, copyrightRecordId: "" } },
    ],
    ["計測の許諾なし", { permission: { ...permission, measurement: false } }],
    [
      "人物ページへの許諾なし",
      { permission: { ...permission, uses: ["preference"] } },
    ],
  ])("%s ならビルドを止める", (_, change) => {
    expect(() => assertPublishable(dataset(change))).toThrow()
  })

  it("許諾された用途だけに使える", () => {
    expect(allows(photo, "profile")).toBe(true)
    expect(allows(photo, "preference")).toBe(false)
  })
})

describe("許諾の期限", () => {
  it("日本時間の最終日までは有効", () => {
    expect(isExpired(photo, "2026-12-31")).toBe(false)
    expect(isExpired(photo, "2027-01-01")).toBe(true)
    expect(todayInJapan(new Date("2026-12-31T15:00:00Z"))).toBe("2027-01-01")
  })

  it("期限切れの写真を除き、残りで平均を計算し直す", () => {
    const { personId } = persons[0]
    const later = {
      ...photo,
      imageId: "later",
      permission: { ...permission, expiresAt: null },
    }
    const values = (v: number) =>
      Object.fromEntries(features.face.map((f) => [f.id, v]))
    const feature = (imageId: string | null, v: number) => ({
      personId,
      imageId,
      featureType: "face" as const,
      featureValues: values(v),
      method: "",
      modelVersion: "",
      featureVersion: "",
      confidence: null,
      createdAt: "",
    })
    const data = {
      ...dataset({}),
      images: [photo, later],
      features: [
        feature(photo.imageId, 1),
        feature("later", 3),
        feature(null, 2),
      ],
    }
    const result = withoutExpired(data, "2027-01-01")
    expect(result.images.map((i) => i.imageId)).toEqual(["later"])
    expect(result.features).toHaveLength(2)
    expect(result.features[1].featureValues.faceAspect).toBe(3)
    const none = withoutExpired(dataset({}), "2027-01-01")
    expect(none.persons).toEqual([])
  })
})
