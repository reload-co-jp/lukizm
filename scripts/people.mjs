// 許諾を得た人物の登録・削除・確認。使い方は docs/people.md を参照。
import { createHash } from "node:crypto"
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import {
  assertPublishable,
  averageValues,
  isExpired,
  permissionProblems,
  todayInJapan,
} from "../lib/data/permission.ts"
import { extractFaceFeatures } from "../lib/geometry/face.ts"
import { qualityWarnings } from "../lib/geometry/quality.ts"
import { extractLandmarks } from "./extract-landmarks.mjs"

const DATASET = "people-data/real.json"
const PHOTOS = "people-data/photos"
const master = JSON.parse(readFileSync("data/master/features.json", "utf8"))

const fail = (message) => {
  console.error(message)
  process.exit(1)
}
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"))
/** 登録と削除は、非公開リポジトリの作業コピーに対してだけ行う */
const requireDataRepository = () => {
  if (!existsSync("people-data/.git")) {
    fail(
      "people-data/ に非公開リポジトリがありません。docs/people.md の「初回の準備」を参照してください。"
    )
  }
}
const REMIND =
  "people-data/ の変更をコミットしてpushすると、次の公開で反映されます。"
const writeJson = (path, value) =>
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)

const load = () =>
  existsSync(DATASET)
    ? readJson(DATASET)
    : {
        datasetVersion: "",
        kind: "real",
        note: "許諾を得た人物の写真。",
        persons: [],
        images: [],
        features: [],
      }

/** 版番号は内容から作り、同じ内容なら同じ番号になる */
const save = (data) => {
  assertPublishable(data)
  const { persons, images, features } = data
  const hash = createHash("sha256")
    .update(JSON.stringify({ persons, images, features }))
    .digest("hex")
  writeJson(DATASET, { ...data, datasetVersion: `real-${hash.slice(0, 8)}` })
}

const drop = (data, personId) => ({
  ...data,
  persons: data.persons.filter((p) => p.personId !== personId),
  images: data.images.filter((i) => i.personId !== personId),
  features: data.features.filter((f) => f.personId !== personId),
})
const removePhotos = (data, personId) => {
  for (const i of data.images.filter((x) => x.personId === personId)) {
    rmSync(`${PHOTOS}/${i.imageId}.jpg`, { force: true })
  }
}

const TEMPLATE = {
  name: "",
  occupation: "",
  description: "",
  genderCategory: null,
  externalReferences: [],
  adultConfirmed: false,
  permission: {
    subjectRecordId: "",
    copyrightRecordId: "",
    measurement: false,
    uses: [],
    grantedAt: "",
    expiresAt: null,
  },
  images: [
    {
      file: "photo-1.jpg",
      imageSource: "",
      sourceUrl: null,
      license: "",
      attribution: "",
      cameraAngle: "frontal",
      expression: "neutral",
    },
  ],
}

const create = (personId) => {
  const folder = `intake/${personId}`
  if (existsSync(`${folder}/person.json`)) fail(`${folder} はすでにあります`)
  mkdirSync(folder, { recursive: true })
  writeJson(`${folder}/person.json`, TEMPLATE)
  console.log(
    `${folder}/person.json を作成しました。項目を埋めて写真を同じフォルダーに置いてください。`
  )
}

const register = async (personId) => {
  requireDataRepository()
  const folder = `intake/${personId}`
  if (!existsSync(`${folder}/person.json`))
    fail(`${folder}/person.json がありません`)
  const input = readJson(`${folder}/person.json`)
  const now = new Date().toISOString()
  const version = createHash("sha256").update(now).digest("hex").slice(0, 6)

  const images = input.images.map((image, index) => {
    // 写真を差し替えたとき、古い写真のURLを引き継がない
    const imageId = `${personId}-face-${index + 1}-${version}`
    return {
      imageId,
      personId,
      imagePath: `/people/${imageId}.jpg`,
      imageSource: image.imageSource,
      sourceUrl: image.sourceUrl ?? null,
      license: image.license,
      attribution: image.attribution,
      permissionStatus: "granted",
      permission: { ...input.permission, ...image.permission },
      imageType: "face",
      cameraAngle: image.cameraAngle,
      expression: image.expression,
      quality: "good",
      featureExtractionStatus: "done",
      featureVersion: master.version,
    }
  })

  // 許諾を確かめ終わるまで、写真の解析を始めない
  const problems = []
  if (!input.name) problems.push("氏名(name)が空")
  if (input.adultConfirmed !== true) {
    problems.push("18歳以上の確認(adultConfirmed)が済んでいない")
  }
  if (!images.length) problems.push("写真がない")
  images.forEach((image, i) => {
    const { file } = input.images[i]
    if (!existsSync(`${folder}/${file}`)) problems.push(`${file} がない`)
    problems.push(...permissionProblems(image).map((p) => `${file}: ${p}`))
    if (isExpired(image)) problems.push(`${file}: 許諾期限が切れている`)
  })
  if (problems.length) fail(`登録できません:\n- ${problems.join("\n- ")}`)

  const extracted = await extractLandmarks(
    input.images.map(({ file }) => `${folder}/${file}`)
  )
  const base = {
    personId,
    featureType: "face",
    method: master.faceMethod,
    modelVersion: "mediapipe-face-landmarker-float16-1",
    featureVersion: master.version,
    confidence: null,
    createdAt: now,
  }
  const features = extracted.map(({ faces, width, height }, i) => {
    const { file } = input.images[i]
    if (faces.length !== 1) {
      fail(`${file}: 写っている顔が1人ではありません(検出数 ${faces.length})`)
    }
    const pixels = Object.fromEntries(
      faces[0].map(({ x, y }, n) => [n, { x: x * width, y: y * height }])
    )
    for (const warning of qualityWarnings(pixels)) {
      images[i].quality = "warning"
      console.warn(`注意 ${file}: ${warning}`)
    }
    return {
      ...base,
      imageId: images[i].imageId,
      featureValues: extractFaceFeatures(pixels),
    }
  })
  features.push({
    ...base,
    imageId: null,
    featureValues: averageValues(features),
  })

  const current = load()
  const previous = current.persons.find((p) => p.personId === personId)
  const rest = drop(current, personId)
  const next = {
    ...rest,
    persons: [
      ...rest.persons,
      {
        personId,
        kind: "real",
        name: input.name,
        occupation: input.occupation || null,
        description: input.description,
        genderCategory: input.genderCategory || null,
        externalReferences: input.externalReferences,
        createdAt: previous?.createdAt ?? now,
        updatedAt: now,
      },
    ],
    images: [...rest.images, ...images],
    features: [...rest.features, ...features],
  }
  mkdirSync(PHOTOS, { recursive: true })
  extracted.forEach(({ jpeg }, i) =>
    writeFileSync(`${PHOTOS}/${images[i].imageId}.jpg`, jpeg)
  )
  save(next)
  removePhotos(current, personId)
  console.log(
    `${input.name} を登録しました(写真 ${images.length} 枚)。${REMIND}`
  )
}

const unregister = (personId) => {
  requireDataRepository()
  const data = load()
  if (!data.persons.some((p) => p.personId === personId)) {
    fail(`${personId} は登録されていません`)
  }
  save(drop(data, personId))
  removePhotos(data, personId)
  console.log(
    `${personId} の写真・権利情報・計測値を削除しました。${REMIND}元の資料は intake/${personId} に残っています。`
  )
}

const list = () => {
  const { persons, images } = load()
  if (!persons.length) return console.log("登録された人物はいません")
  const soon = todayInJapan(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000))
  for (const { personId, name } of persons) {
    const own = images.filter((i) => i.personId === personId)
    console.log(`${personId} ${name}`)
    for (const image of own) {
      const { expiresAt, uses } = image.permission
      const state = isExpired(image)
        ? "期限切れ"
        : expiresAt && expiresAt <= soon
          ? "30日以内に期限"
          : "有効"
      console.log(
        `  ${image.imageId} ${state} 期限: ${expiresAt ?? "なし"} 用途: ${uses.join(", ")}`
      )
    }
  }
}

const [command, personId] = process.argv.slice(2)
if (command === "list") {
  list()
} else {
  const action = { new: create, register, remove: unregister }[command]
  if (!action) fail("使い方: pnpm people <new|register|remove|list> [人物ID]")
  if (!/^real-[a-z0-9-]+$/.test(personId ?? "")) {
    fail("人物IDは real- で始め、英小文字・数字・ハイフンで指定してください")
  }
  await action(personId)
}
