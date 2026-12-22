// 開発・ビルド・テストの前に、配信に必要なファイルを揃える。
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { assertPublishable, withoutExpired } from "../lib/data/permission.ts"

// MediaPipeの実行ファイルを自サイトから配信する
mkdirSync("public/mediapipe", { recursive: true })
for (const file of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  copyFileSync(
    `node_modules/@mediapipe/tasks-vision/wasm/${file}`,
    `public/mediapipe/${file}`
  )
}

// 許諾が有効な人物と写真だけを配信対象にする。期限切れはここで除かれる
const source = "people-data/real.json"
const all = existsSync(source)
  ? JSON.parse(readFileSync(source, "utf8"))
  : {
      datasetVersion: "real-empty",
      kind: "real",
      note: "許諾を得た人物の写真。",
      persons: [],
      images: [],
      features: [],
    }
const valid = withoutExpired(assertPublishable(all))
// 契約の管理番号は確認が済めば不要なので、公開するデータに含めない
for (const { permission } of valid.images) {
  if (!permission) continue
  permission.subjectRecordId = "確認済み"
  permission.copyrightRecordId = "確認済み"
}
writeFileSync(
  "data/people/real.generated.json",
  `${JSON.stringify(valid, null, 2)}\n`
)
rmSync("public/people", { recursive: true, force: true })
if (valid.images.length) mkdirSync("public/people", { recursive: true })
for (const { imageId } of valid.images) {
  copyFileSync(
    `people-data/photos/${imageId}.jpg`,
    `public/people/${imageId}.jpg`
  )
}
const expired = all.images.length - valid.images.length
if (expired) console.warn(`許諾期限が切れた写真 ${expired} 件を除外しました`)
