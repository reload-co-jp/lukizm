import dataset from "@/data/people/synthetic.json"
import type {
  FeatureDomain,
  FeatureValues,
  ImageType,
  PeopleDataset,
  PermissionStatus,
  PersonImage,
} from "@/lib/domain/types"

const PUBLISHABLE: PermissionStatus[] = ["granted", "not-required"]

export const isPublishable = (image: PersonImage) =>
  PUBLISHABLE.includes(image.permissionStatus) &&
  Boolean(image.license && image.attribution && image.imageSource)

/**
 * 公開できない画像が1件でもあれば例外を投げ、ビルドを止める。
 * 表示側で隠すだけでは、配信ファイルに画像情報が残るため。
 */
export const assertPublishable = (data: PeopleDataset): PeopleDataset => {
  const personIds = new Set(data.persons.map((p) => p.personId))
  for (const image of data.images) {
    if (!isPublishable(image)) {
      throw new Error(
        `公開できない画像があります: ${image.imageId} (${image.permissionStatus})`
      )
    }
    if (!personIds.has(image.personId)) {
      throw new Error(`人物が存在しない画像があります: ${image.imageId}`)
    }
  }
  return data
}

const people = assertPublishable(dataset as unknown as PeopleDataset)

export const DATASET_VERSION = people.datasetVersion
export const DATASET_KIND = people.kind
export const DATASET_NOTE = people.note
export const persons = people.persons
export const images = people.images

const imageIndex = new Map(images.map((i) => [i.imageId, i]))
const personIndex = new Map(persons.map((p) => [p.personId, p]))
const key = (id: string, domain: FeatureDomain) => `${id}:${domain}`
const featureIndex = new Map(
  people.features.map((f) => [key(f.imageId ?? f.personId, f.featureType), f])
)

export const personById = (id: string) => personIndex.get(id)
export const imageById = (id: string) => imageIndex.get(id)
export const imagesOf = (personId: string, type?: ImageType) =>
  images.filter((i) => i.personId === personId && (!type || i.imageType === type))
export const imagesOfType = (type: ImageType) =>
  images.filter((i) => i.imageType === type)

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
