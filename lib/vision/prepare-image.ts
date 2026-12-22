const MAX_SIDE = 1600

/**
 * 長辺を1600pxまでに縮め、JPEGに変換し直す。
 * 変換により、撮影場所などのEXIF情報は保存されない。
 */
export const prepareImage = async (file: Blob) => {
  const source = await createImageBitmap(file, {
    imageOrientation: "from-image",
  })
  const ratio = Math.min(1, MAX_SIDE / Math.max(source.width, source.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(source.width * ratio)
  canvas.height = Math.round(source.height * ratio)
  const context = canvas.getContext("2d")
  if (!context) throw new Error("画像を変換できません")
  context.drawImage(source, 0, 0, canvas.width, canvas.height)
  source.close()
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("画像を変換できません"))),
      "image/jpeg",
      0.92
    )
  )
  return { blob, bitmap: await createImageBitmap(canvas) }
}
