import type { Metadata } from "next"
import { PrivacySettings } from "@/components/privacy-settings"
import { PageHeader } from "@/components/ui"

export const metadata: Metadata = { title: "写真とデータの管理" }

const Page = () => (
  <>
    <PageHeader title="写真とデータの管理">
      <p>
        写真・計測値・回答は、この端末のブラウザーの中だけに保存しています。
      </p>
    </PageHeader>
    <PrivacySettings />
  </>
)
export default Page
