import { FEATURE_VERSION } from "@/lib/data/master"
import type {
  ConsentState,
  PreferenceComparison,
  RecommendationFeedback,
} from "@/lib/domain/types"

/**
 * 研究用の書き出し。写真・自分の計測値・userId・正確な時刻は含めない。
 */
export const buildResearchExport = (
  consent: ConsentState,
  comparisons: PreferenceComparison[],
  feedback: RecommendationFeedback[]
) => {
  if (!consent.research || !consent.researchId) {
    throw new Error("研究利用への同意がありません")
  }
  return {
    schema: "lukizm-research-export-0.1.0",
    participantId: consent.researchId,
    featureVersion: FEATURE_VERSION,
    comparisons: comparisons
      .toSorted((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((c, index) => ({
        index,
        leftPersonImageId: c.leftPersonImageId,
        rightPersonImageId: c.rightPersonImageId,
        selectedOption: c.selectedOption,
        preferenceStrength: c.preferenceStrength,
        comparisonType: c.comparisonType,
        strategy: c.strategy,
        datasetVersion: c.datasetVersion,
        experimentId: c.experimentId,
      })),
    // 「似ている」の評価は本人の造形を推測できるため、好みの評価だけを含める
    feedback: feedback
      .filter((f) => f.recommendationType === "preferred")
      .map(({ targetPersonId, scope, score, answer, modelVersion }) => ({
        targetPersonId,
        scope,
        score,
        answer,
        modelVersion,
      })),
  }
}
