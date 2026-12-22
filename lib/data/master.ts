import experimentsJson from "@/data/research/experiments.json"
import featuresJson from "@/data/master/features.json"
import hypothesesJson from "@/data/research/hypotheses.json"
import referencesJson from "@/data/master/references.json"
import taxonomiesJson from "@/data/master/taxonomies.json"
import clusterJson from "@/data/models/face-clusters.json"
import type {
  Experiment,
  FeatureDefinition,
  FeatureDomain,
  FeatureValues,
  Hypothesis,
  Reference,
  TaxonomySystem,
} from "@/lib/domain/types"

export const FEATURE_VERSION = featuresJson.version
export const FACE_METHOD = featuresJson.faceMethod
export const BODY_METHOD = featuresJson.bodyMethod
export const FEATURE_NOTE = featuresJson.referenceNote
export const excludedFeatures = featuresJson.excluded

export const features: Record<FeatureDomain, FeatureDefinition[]> = {
  face: featuresJson.face,
  body: featuresJson.body,
}

const byId = new Map(
  [...features.face, ...features.body].map((f) => [f.id, f] as const)
)

export const featureById = (id: string): FeatureDefinition => {
  const feature = byId.get(id)
  if (!feature) throw new Error(`未定義の特徴量: ${id}`)
  return feature
}

export const referenceValues = (domain: FeatureDomain): FeatureValues =>
  Object.fromEntries(features[domain].map((f) => [f.id, f.reference]))

export type ClusterModel = {
  modelVersion: string
  datasetVersion: string
  k: number
  mean: FeatureValues
  scale: FeatureValues
  clusters: {
    id: string
    name: string
    nameJa: string
    description: string
    size: number
    center: FeatureValues
  }[]
}
export const faceClusterModel: ClusterModel = clusterJson

export const TAXONOMY_VERSION = taxonomiesJson.version
export const taxonomies: TaxonomySystem[] = (taxonomiesJson.systems as TaxonomySystem[]).map(
  (system) =>
    system.id === "lk-face-cluster"
      ? { ...system, categories: faceClusterModel.clusters }
      : system
)
export const taxonomyById = (id: string) => {
  const system = taxonomies.find((s) => s.id === id)
  if (!system) throw new Error(`未定義の分類体系: ${id}`)
  return system
}

export const references: Reference[] = referencesJson
export const hypotheses = hypothesesJson as Hypothesis[]
export const experiments = experimentsJson as Experiment[]

export const PART_LABELS: Record<string, string> = {
  contour: "輪郭",
  eyes: "目",
  brows: "眉",
  nose: "鼻",
  mouth: "口",
  symmetry: "左右差",
  body: "身体",
}

export const formatFeature = (id: string, value: number) => {
  const { digits, unit } = featureById(id)
  return `${value.toFixed(digits)}${unit === "deg" ? "°" : ""}`
}
