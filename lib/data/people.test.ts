import { describe, expect, it } from "vitest"
import type { PeopleDataset, PermissionStatus } from "@/lib/domain/types"
import { assertPublishable, images, persons } from "./people"

const dataset = (change: object): PeopleDataset => ({
  datasetVersion: "t",
  kind: "real",
  note: "",
  persons: [persons[0]],
  images: [{ ...images[0], ...change }],
  features: [],
})

describe("画像の公開条件", () => {
  it.each<PermissionStatus>(["pending", "denied", "expired"])(
    "許諾状態が %s の画像があればビルドを止める",
    (permissionStatus) => {
      expect(() => assertPublishable(dataset({ permissionStatus }))).toThrow()
    }
  )

  it("ライセンスか帰属表示がなければ公開しない", () => {
    expect(() => assertPublishable(dataset({ license: "" }))).toThrow()
    expect(() => assertPublishable(dataset({ attribution: "" }))).toThrow()
  })

  it("許諾済みの画像は公開できる", () => {
    expect(() =>
      assertPublishable(dataset({ permissionStatus: "granted" }))
    ).not.toThrow()
  })
})
