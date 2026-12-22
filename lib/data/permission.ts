import type {
  PeopleDataset,
  PermissionStatus,
  PermissionUse,
  PersonImage,
} from "@/lib/domain/types"

/*
 * 画像の公開条件。サイトとNode.jsのスクリプトの両方から読み込むため、
 * 実行時に必要な値を "@/" から読み込まない。
 */

export const USES: PermissionUse[] = ["profile", "similar", "preference"]
const PUBLISHABLE: PermissionStatus[] = ["granted", "not-required"]
const DATE = /^\d{4}-\d{2}-\d{2}$/

/** 日本時間の今日(YYYY-MM-DD) */
export const todayInJapan = (now = new Date()) =>
  new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10)

/** 期限日の当日までは有効 */
export const isExpired = (image: PersonImage, today = todayInJapan()) =>
  Boolean(image.permission?.expiresAt && image.permission.expiresAt < today)

export const allows = (image: PersonImage, use: PermissionUse) =>
  image.permissionStatus === "not-required" ||
  Boolean(image.permission?.uses.includes(use))

/** 公開できない理由。問題がなければ空の配列 */
export const permissionProblems = (image: PersonImage): string[] => {
  const problems: string[] = []
  if (!PUBLISHABLE.includes(image.permissionStatus)) {
    problems.push(`許諾状態が ${image.permissionStatus}`)
  }
  if (!image.license) problems.push("利用条件(license)が空")
  if (!image.attribution) problems.push("帰属表示(attribution)が空")
  if (!image.imageSource) problems.push("出典(imageSource)が空")
  if (image.permissionStatus === "not-required" && image.imagePath) {
    problems.push("写真には許諾の記録が必要")
  }
  if (image.permissionStatus === "granted") {
    const p = image.permission
    if (!p) return [...problems, "許諾の記録(permission)がない"]
    if (!p.subjectRecordId) problems.push("本人の許諾の管理番号がない")
    if (!p.copyrightRecordId) problems.push("著作権者の許諾の管理番号がない")
    if (!DATE.test(p.grantedAt)) problems.push("許諾日が YYYY-MM-DD でない")
    if (p.expiresAt !== null && !DATE.test(p.expiresAt)) {
      problems.push("期限が YYYY-MM-DD または null でない")
    }
    if (p.measurement !== true) problems.push("顔の計測の許諾がない")
    // 権利情報を示す人物ページがないまま、ほかの機能で使うことを防ぐ
    if (!p.uses.includes("profile")) {
      problems.push("人物ページへの掲載(profile)の許諾がない")
    }
    if (p.uses.some((use) => !USES.includes(use))) {
      problems.push("未定義の用途がある")
    }
  }
  return problems
}

/** 公開できない画像が1件でもあれば例外を投げ、ビルドを止める */
export const assertPublishable = (data: PeopleDataset): PeopleDataset => {
  const personIds = new Set(data.persons.map((p) => p.personId))
  for (const image of data.images) {
    const problems = permissionProblems(image)
    if (!personIds.has(image.personId)) problems.push("人物が存在しない")
    if (problems.length) {
      throw new Error(
        `公開できない画像があります: ${image.imageId}(${problems.join("、")})`
      )
    }
  }
  return data
}

/**
 * 期限の切れた画像と、その計測値を除く。画像がなくなった人物も除く。
 * 人物単位の特徴量は、残った画像だけの平均に計算し直す。
 */
export const withoutExpired = (
  data: PeopleDataset,
  today = todayInJapan()
): PeopleDataset => {
  const images = data.images.filter((i) => !isExpired(i, today))
  if (images.length === data.images.length) return data
  const imageIds = new Set(images.map((i) => i.imageId))
  const personIds = new Set(images.map((i) => i.personId))
  const perImage = data.features.filter(
    (f) => f.imageId !== null && imageIds.has(f.imageId)
  )
  const perPerson = data.features.flatMap((f) => {
    if (f.imageId !== null || !personIds.has(f.personId)) return []
    const rows = perImage.filter(
      (r) => r.personId === f.personId && r.featureType === f.featureType
    )
    return rows.length ? [{ ...f, featureValues: averageValues(rows) }] : []
  })
  return {
    ...data,
    persons: data.persons.filter((p) => personIds.has(p.personId)),
    images,
    features: [...perImage, ...perPerson],
  }
}

export const averageValues = (
  rows: { featureValues: Record<string, number> }[]
) =>
  Object.fromEntries(
    Object.keys(rows[0].featureValues).map((key) => [
      key,
      rows.reduce((sum, r) => sum + r.featureValues[key], 0) / rows.length,
    ])
  )
