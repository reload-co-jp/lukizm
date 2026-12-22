import type { Metadata } from "next"
import { PageHeader } from "@/components/ui"
import { PeopleNote } from "@/components/people/people-note"
import { PeopleBrowser } from "@/components/people/people-browser"

export const metadata: Metadata = { title: "人物" }

const Page = () => (
  <>
    <PageHeader title="人物">
      <PeopleNote />
    </PageHeader>
    <PeopleBrowser />
  </>
)
export default Page
