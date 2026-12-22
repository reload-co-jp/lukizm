import type { Metadata } from "next"
import { PreferenceTask } from "@/components/preference/preference-task"
import { PageHeader } from "@/components/ui"

export const metadata: Metadata = { title: "好みを調べる" }

const Page = () => (
  <>
    <PageHeader title="どちらのかたちが好みですか">
      <p>直感で選んでください。答えはこの端末の中だけに保存します。</p>
    </PageHeader>
    <PreferenceTask />
  </>
)
export default Page
