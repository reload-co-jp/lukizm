import type { Metadata } from "next"
import { AnalysisTabs } from "@/components/analysis/analysis-tabs"
import { PageHeader } from "@/components/ui"

export const metadata: Metadata = { title: "自分の造形を測る" }

const Page = () => (
  <>
    <PageHeader title="自分の造形を測る">
      <p>
        顔は写真から推定し、身体は測った値から計算します。造形の特徴を示すもので、優劣を付けるものではありません。
      </p>
    </PageHeader>
    <AnalysisTabs />
  </>
)
export default Page
