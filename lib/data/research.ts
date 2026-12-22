import json from "@/data/research/results.json"
import type { ResearchResult } from "@/lib/domain/types"

export const researchResults = json.results as ResearchResult[]
export const researchSeries = json.series
export const researchMeta = {
  datasetVersion: json.datasetVersion,
  pipelineVersion: json.pipelineVersion,
  seed: json.seed,
}
export const resultValue = (id: string) => {
  const found = researchResults.find((r) => r.resultId === id)
  if (!found) throw new Error(`検証結果がありません: ${id}`)
  return found.metricValue
}
