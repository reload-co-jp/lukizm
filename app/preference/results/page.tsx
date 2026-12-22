import type { Metadata } from "next"
import { PreferenceResults } from "@/components/preference/preference-results"
import { PageHeader } from "@/components/ui"

export const metadata: Metadata = { title: "好みの分析結果" }

const Page = () => (
  <>
    <PageHeader title="好みの分析結果">
      <p>
        これまでの比較から推定した、あなたの選び方の傾向です。この端末の中で計算しています。
      </p>
    </PageHeader>
    <PreferenceResults />
  </>
)
export default Page
