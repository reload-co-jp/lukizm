import realJson from "@/data/people/real.generated.json"
import syntheticJson from "@/data/people/synthetic.json"
import type {
  FeatureDomain,
  FeatureValues,
  ImageType,
  PeopleDataset,
  PermissionUse,
  PersonKind,
} from "@/lib/domain/types"
import { allows, assertPublishable, withoutExpired } from "./permission"

const datasets = {
  synthetic: assertPublishable(syntheticJson as unknown as PeopleDataset),
  // ビルド後に期限が来た写真も、画面の操作では使わない
  real: withoutExpired(assertPublishable(realJson as unknown as PeopleDataset)),
}

export const datasetVersion = (kind: PersonKind) =>
  datasets[kind].datasetVersion
export const persons = [...datasets.real.persons, ...datasets.synthetic.persons]
export const images = [...datasets.real.images, ...datasets.synthetic.images]
export const hasRealPeople = datasets.real.persons.length > 0

const imageIndex = new Map(images.map((i) => [i.imageId, i]))
const personIndex = new Map(persons.map((p) => [p.personId, p]))
const key = (id: string, domain: FeatureDomain) => `${id}:${domain}`
const featureIndex = new Map(
  [...datasets.real.features, ...datasets.synthetic.features].map((f) => [
    key(f.imageId ?? f.personId, f.featureType),
    f,
  ])
)

export const personById = (id: string) => personIndex.get(id)
export const imageById = (id: string) => imageIndex.get(id)
export const imagesOf = (personId: string, type?: ImageType) =>
  images.filter(
    (i) => i.personId === personId && (!type || i.imageType === type)
  )

/** 実在の人物のIDは real- で始まる。掲載を終えた画像のIDからも判別できる */
export const kindOf = (id: string): PersonKind =>
  id.startsWith("real-") ? "real" : "synthetic"

/** その用途に使える画像。写真と図は混ぜない */
export const imagesFor = (
  use: PermissionUse,
  type: ImageType,
  kind: PersonKind
) =>
  datasets[kind].images.filter((i) => i.imageType === type && allows(i, use))

export const personsFor = (
  use: PermissionUse,
  type: ImageType,
  kind: PersonKind
) => {
  const ids = new Set(imagesFor(use, type, kind).map((i) => i.personId))
  return datasets[kind].persons.filter((p) => ids.has(p.personId))
}

/** その用途で2人以上そろう区分。写真を先に並べる */
export const kindsFor = (use: PermissionUse, type: ImageType): PersonKind[] =>
  (["real", "synthetic"] as const).filter(
    (kind) => personsFor(use, type, kind).length >= 2
  )

/** 人物IDなら人物単位(平均)、画像IDなら画像単位の特徴量を返す */
export const featureRecord = (id: string, domain: FeatureDomain) =>
  featureIndex.get(key(id, domain))

export const featureValues = (
  id: string,
  domain: FeatureDomain
): FeatureValues => {
  const record = featureRecord(id, domain)
  if (!record) throw new Error(`特徴量がありません: ${id} (${domain})`)
  return record.featureValues
}

/** 顔と身体をまとめた特徴量。計測していない部位は含まない */
export const allFeatureValues = (id: string): FeatureValues => ({
  ...featureRecord(id, "face")?.featureValues,
  ...featureRecord(id, "body")?.featureValues,
})
