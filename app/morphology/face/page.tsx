import type { Metadata } from "next"
import { Lead, PageHeader } from "@/components/ui"
import { TaxonomyView } from "@/components/taxonomy-view"

export const metadata: Metadata = { title: "顔の特徴量と分類" }

const Page = () => (
  <>
    <PageHeader title="顔の特徴量と分類">
      <Lead>
        顔のかたちを表す特徴量の定義と、分類体系ごとの区分・根拠・限界です。
      </Lead>
    </PageHeader>
    <TaxonomyView domain="face" />
  </>
)
export default Page
