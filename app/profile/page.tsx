import type { Metadata } from "next"
import Link from "next/link"
import { ProfileOverview } from "@/components/profile-overview"
import { PageHeader } from "@/components/ui"

export const metadata: Metadata = { title: "自分" }

const Page = () => (
  <>
    <PageHeader title="自分の記録">
      <p>
        すべてこの端末の中にあります。写真の削除や同意の変更は
        <Link href="/settings/privacy/">写真とデータの管理</Link>で行えます。
      </p>
    </PageHeader>
    <ProfileOverview />
  </>
)
export default Page
