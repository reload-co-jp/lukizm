"use client"

import type { RecommendationFeedback } from "@/lib/domain/types"
import { Choice } from "@/components/ui"
import { put } from "@/lib/store/db"

export const Feedback = ({
  items,
  target,
  type,
  scope,
  score,
  modelVersion,
}: {
  items: RecommendationFeedback[]
  target: string
  type: RecommendationFeedback["recommendationType"]
  scope: string
  score: number
  modelVersion: string
}) => {
  // 同じ推薦への答えは上書きする
  const feedbackId = `${type}:${scope}:${target}`
  const current = items.find((f) => f.feedbackId === feedbackId)
  const similar = type === "similar"
  return (
    <div>
      <p style={{ fontSize: ".8125rem", marginBottom: ".25rem" }}>
        {similar ? "似ていると感じますか" : "好みに合いますか"}
      </p>
      <Choice<RecommendationFeedback["answer"] | "">
        label={similar ? "似ていると感じるか" : "好みに合うか"}
        value={current?.answer ?? ""}
        onChange={(answer) =>
          answer &&
          void put("feedback", {
            feedbackId,
            targetPersonId: target,
            recommendationType: type,
            scope,
            score,
            answer,
            modelVersion,
            createdAt: new Date().toISOString(),
          })
        }
        options={[
          ["yes", "はい"],
          ["partly", "少し"],
          ["no", "いいえ"],
        ]}
      />
    </div>
  )
}
