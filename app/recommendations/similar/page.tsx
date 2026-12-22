import type { Metadata } from "next"
import { SimilarPeople } from "@/components/recommendations/similar"
import { PageHeader } from "@/components/ui"

export const metadata: Metadata = { title: "似た人物" }

const Page = () => (
  <>
    <PageHeader title="自分に似た人物">
      <p>自分の計測値と、人物の特徴量の近さで並べています。</p>
    </PageHeader>
    <SimilarPeople />
  </>
)
export default Page
