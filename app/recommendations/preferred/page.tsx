import type { Metadata } from "next"
import { PreferredPeople } from "@/components/recommendations/preferred"
import { PageHeader } from "@/components/ui"

export const metadata: Metadata = { title: "好みに近い人物" }

const Page = () => (
  <>
    <PageHeader title="好みに近い人物">
      <p>比較の答えから推定した好みに合う順に並べています。</p>
    </PageHeader>
    <PreferredPeople />
  </>
)
export default Page
