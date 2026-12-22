// ブラウザーを裏で動かし、サイトと同じMediaPipeで顔の特徴点を求める。
// 写真は手元で処理し、外部へ送らない。
import { readFileSync } from "node:fs"
import { chromium } from "playwright-core"

const ORIGIN = "http://lukizm.invalid"
const PACKAGE = "node_modules/@mediapipe/tasks-vision"
const FILES = {
  "/bundle.mjs": [`${PACKAGE}/vision_bundle.mjs`, "text/javascript"],
  "/wasm.js": [`${PACKAGE}/wasm/vision_wasm_internal.js`, "text/javascript"],
  "/wasm.wasm": [
    `${PACKAGE}/wasm/vision_wasm_internal.wasm`,
    "application/wasm",
  ],
  "/model.task": [
    "public/models/face_landmarker.task",
    "application/octet-stream",
  ],
}

/** @returns {Promise<{ jpeg: Buffer, width: number, height: number, faces: {x: number, y: number}[][] }[]>} */
export const extractLandmarks = async (photos) => {
  const executablePath = process.env.CHROME_PATH
  const browser = await chromium
    .launch(executablePath ? { executablePath } : { channel: "chrome" })
    .catch((error) => {
      throw new Error(
        `Chromeを起動できません。Chromeをインストールするか、CHROME_PATHに実行ファイルの場所を指定してください。\n${error.message}`
      )
    })
  try {
    const page = await browser.newPage()
    await page.route("**/*", (route) => {
      const { origin, pathname } = new URL(route.request().url())
      if (origin !== ORIGIN) return route.abort()
      const photo = pathname.match(/^\/photo\/(\d+)$/)
      if (photo) return route.fulfill({ body: readFileSync(photos[photo[1]]) })
      const file = FILES[pathname]
      return file
        ? route.fulfill({ body: readFileSync(file[0]), contentType: file[1] })
        : route.fulfill({ body: "<!doctype html>", contentType: "text/html" })
    })
    await page.goto(`${ORIGIN}/`)
    const results = await page.evaluate(async (count) => {
      const { FaceLandmarker } = await import("/bundle.mjs")
      const landmarker = await FaceLandmarker.createFromOptions(
        { wasmLoaderPath: "/wasm.js", wasmBinaryPath: "/wasm.wasm" },
        {
          baseOptions: { modelAssetPath: "/model.task", delegate: "CPU" },
          runningMode: "IMAGE",
          numFaces: 2,
        }
      )
      const output = []
      for (let i = 0; i < count; i++) {
        const blob = await (await fetch(`/photo/${i}`)).blob()
        const source = await createImageBitmap(blob, {
          imageOrientation: "from-image",
        })
        const ratio = Math.min(1, 1600 / Math.max(source.width, source.height))
        const canvas = document.createElement("canvas")
        canvas.width = Math.round(source.width * ratio)
        canvas.height = Math.round(source.height * ratio)
        // 描き直すことで、EXIF(撮影場所など)を取り除く
        canvas
          .getContext("2d")
          .drawImage(source, 0, 0, canvas.width, canvas.height)
        output.push({
          jpeg: canvas.toDataURL("image/jpeg", 0.9).split(",")[1],
          width: canvas.width,
          height: canvas.height,
          faces: landmarker
            .detect(canvas)
            .faceLandmarks.map((face) => face.map(({ x, y }) => ({ x, y }))),
        })
      }
      return output
    }, photos.length)
    return results.map((r) => ({ ...r, jpeg: Buffer.from(r.jpeg, "base64") }))
  } finally {
    await browser.close()
  }
}
