import type { Metadata } from "next"
import { PageHeader, SyntheticNote } from "@/components/ui"
import { PeopleBrowser } from "@/components/people/people-browser"

export const metadata: Metadata = { title: "人物" }

const Page = () => (
  <>
    <PageHeader title="人物">
      <SyntheticNote />
    </PageHeader>
    <PeopleBrowser />
  </>
)
export default Page
