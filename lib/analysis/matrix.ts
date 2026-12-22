export const dot = (a: number[], b: number[]) =>
  a.reduce((sum, v, i) => sum + v * b[i], 0)

/** ガウス・ジョルダン法による逆行列 */
export const invert = (matrix: number[][]): number[][] => {
  const n = matrix.length
  const m = matrix.map((row, i) => [
    ...row,
    ...row.map((_, j) => (i === j ? 1 : 0)),
  ])
  for (let c = 0; c < n; c++) {
    let pivot = c
    for (let r = c + 1; r < n; r++) {
      if (Math.abs(m[r][c]) > Math.abs(m[pivot][c])) pivot = r
    }
    if (Math.abs(m[pivot][c]) < 1e-12) throw new Error("逆行列が存在しません")
    ;[m[c], m[pivot]] = [m[pivot], m[c]]
    const divisor = m[c][c]
    m[c] = m[c].map((v) => v / divisor)
    for (let r = 0; r < n; r++) {
      if (r === c) continue
      const factor = m[r][c]
      if (factor) m[r] = m[r].map((v, j) => v - factor * m[c][j])
    }
  }
  return m.map((row) => row.slice(n))
}

export const multiply = (matrix: number[][], vector: number[]) =>
  matrix.map((row) => dot(row, vector))
