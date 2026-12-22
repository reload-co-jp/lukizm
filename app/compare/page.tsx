import type { Metadata } from "next"
import { Suspense } from "react"
import { CompareTool } from "@/components/people/compare-tool"
import { PageHeader } from "@/components/ui"

export const metadata: Metadata = { title: "比較" }

const Page = () => (
  <>
    <PageHeader title="比較">
      <p>2人のかたちを並べて、どこが近く、どこが違うかを調べます。</p>
    </PageHeader>
    <Suspense fallback={<p>読み込み中…</p>}>
      <CompareTool />
    </Suspense>
  </>
)
export default Page
