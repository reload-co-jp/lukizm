"use client"

import { useState } from "react"
import { Choice, Stack } from "@/components/ui"
import { BodyAnalysis } from "./body-analysis"
import { FaceAnalysis } from "./face-analysis"

export const AnalysisTabs = () => {
  const [tab, setTab] = useState<"face" | "body">("face")
  return (
    <Stack>
      <Choice
        label="調べる部位"
        value={tab}
        onChange={setTab}
        options={[
          ["face", "顔(写真から)"],
          ["body", "身体(計測値から)"],
        ]}
      />
      {tab === "face" ? <FaceAnalysis /> : <BodyAnalysis />}
    </Stack>
  )
}
