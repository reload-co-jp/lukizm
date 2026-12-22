import type { Metadata } from "next"
import { Lead, PageHeader } from "@/components/ui"
import { TaxonomyView } from "@/components/taxonomy-view"

export const metadata: Metadata = { title: "身体の特徴量と分類" }

const Page = () => (
  <>
    <PageHeader title="身体の特徴量と分類">
      <Lead>
        身体のかたちを表す特徴量の定義と、分類体系ごとの区分・根拠・限界です。
      </Lead>
    </PageHeader>
    <TaxonomyView domain="body" />
  </>
)
export default Page
