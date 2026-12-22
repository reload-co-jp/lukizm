export type FeatureDomain = "face" | "body"
export type FeatureValues = Record<string, number>

export type FeatureDefinition = {
  id: string
  name: string
  part: string
  unit: string
  /** 基準値。顔はMediaPipe標準顔モデル由来、身体は設計値 */
  reference: number
  /** 合成データ用の尺度。実在集団の標準偏差ではない */
  scale: number
  digits: number
  definition: string
  formula: string
  landmarks: number[]
  lowLabel: string
  highLabel: string
}

export type Person = {
  personId: string
  kind: "synthetic" | "real"
  name: string
  occupation: string | null
  description: string
  /** 本人が公表している場合のみ */
  genderCategory: string | null
  externalReferences: { label: string; url: string }[]
  createdAt: string
  updatedAt: string
}

export type PermissionStatus =
  "granted" | "not-required" | "pending" | "denied" | "expired"

/** profile=人物ページ similar=似た人物の推薦 preference=好みの比較と推薦 */
export type PermissionUse = "profile" | "similar" | "preference"

export type ImagePermission = {
  /** 契約書などを探すための管理番号。氏名や連絡先は書かない */
  subjectRecordId: string
  copyrightRecordId: string
  /** 顔の特徴量を計測し、公開することへの許諾 */
  measurement: boolean
  uses: PermissionUse[]
  grantedAt: string
  /** 最終日(日本時間)。期限がなければ null */
  expiresAt: string | null
}

export type ImageType = "face" | "body" | "full"

export type PersonImage = {
  imageId: string
  personId: string
  /** null の場合は特徴量から図を描画する */
  imagePath: string | null
  imageSource: string
  sourceUrl: string | null
  license: string
  attribution: string
  permissionStatus: PermissionStatus
  /** 許諾を得た画像では必須 */
  permission?: ImagePermission
  imageType: ImageType
  cameraAngle: string
  expression: string
  quality: string
  featureExtractionStatus: "pending" | "done" | "failed"
  featureVersion: string | null
}

export type PersonFeature = {
  personId: string
  /** null は人物単位(複数画像の平均)の特徴量 */
  imageId: string | null
  featureType: FeatureDomain
  featureValues: FeatureValues
  method: string
  modelVersion: string
  featureVersion: string
  confidence: number | null
  createdAt: string
}

export type PersonKind = Person["kind"]

export type PeopleDataset = {
  datasetVersion: string
  kind: "synthetic" | "real"
  note: string
  persons: Person[]
  images: PersonImage[]
  features: PersonFeature[]
}

export type Category = {
  id: string
  name: string
  nameJa: string
  description: string
  prototype?: FeatureValues
}

export type TaxonomySystem = {
  id: string
  domain: FeatureDomain
  origin: "existing" | "lukizm"
  name: string
  version: string
  purpose: string
  measurement: string
  status: string
  statusNote: string
  automation: "implemented" | "partial" | "none"
  automationNote: string
  references: string[]
  categories: Category[]
}

export type Reference = {
  id: string
  shortLabel: string
  citation: string
  url: string
  verification: string
}

export type Hypothesis = {
  hypothesisId: string
  title: string
  statement: string
  verification: string[]
  status: "untested" | "supported" | "not-supported" | "inconclusive"
}

export type Experiment = {
  experimentId: string
  hypothesisIds: string[]
  experimentName: string
  experimentVersion: string
  datasetVersion: string | null
  modelVersion: string | null
  methodology: string
  status: "planned" | "running" | "completed" | "pipeline-check"
  createdAt: string
}

export type ResearchResult = {
  resultId: string
  experimentId: string
  metric: string
  metricValue: number
  sampleCount: number
  confidenceInterval: [number, number] | null
  limitations: string
  createdAt: string
}

/* ここから下は利用者の端末内だけに保存するデータ */

export type ComparisonType = "face" | "body" | "full"
export type ComparisonOption = "left" | "right" | "both" | "neither" | "unsure"

export type PreferenceComparison = {
  comparisonId: string
  userId: string
  leftPersonImageId: string
  rightPersonImageId: string
  selectedOption: ComparisonOption
  /** 1=少し 2=はっきり 3=とても。左右を選んだときだけ記録する */
  preferenceStrength: 1 | 2 | 3 | null
  comparisonType: ComparisonType
  strategy: "random" | "adaptive"
  datasetVersion: string
  experimentId: string | null
  createdAt: string
}

export type PreferenceProfile = {
  comparisonType: ComparisonType
  featureIds: string[]
  featureWeights: number[]
  covariance: number[][]
  modelVersion: string
  /** 推定に使った回答数(「判断できない」を除く) */
  sampleCount: number
}

export type UserImage = {
  imageId: string
  blob: Blob
  createdAt: string
}

export type MorphologyAnalysis = {
  analysisId: string
  featureType: FeatureDomain
  /** estimated=写真からの推定値 / measured=本人が入力した実測値 */
  source: "estimated" | "measured"
  imageId: string | null
  featureValues: FeatureValues
  measurements: BodyMeasurements | null
  method: string
  modelVersion: string
  featureVersion: string
  warnings: string[]
  createdAt: string
}

/** 長さ・周径・骨幅はcm、皮下脂肪厚はmm、体重はkg */
export type BodyMeasurements = Partial<
  Record<
    | "height"
    | "weight"
    | "shoulder"
    | "bust"
    | "waist"
    | "highHip"
    | "hip"
    | "inseam"
    | "triceps"
    | "subscapular"
    | "supraspinale"
    | "medialCalf"
    | "humerus"
    | "femur"
    | "armGirth"
    | "calfGirth",
    number
  >
>

export type RecommendationFeedback = {
  feedbackId: string
  targetPersonId: string
  recommendationType: "similar" | "preferred"
  scope: string
  /** 表示した時点のスコア。後から主観評価と比べるために残す */
  score: number
  answer: "yes" | "partly" | "no"
  modelVersion: string
  createdAt: string
}

export type ConsentState = {
  analysis: boolean
  research: boolean
  publication: boolean
  /** 研究用の書き出しにだけ使う番号。userIdとは結び付けない */
  researchId: string | null
  updatedAt: string | null
}

export type UserProfile = {
  userId: string
  consent: ConsentState
  createdAt: string
}
