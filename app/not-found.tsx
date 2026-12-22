import { ButtonLink, PageHeader } from "@/components/ui"

const NotFound = () => (
  <>
    <PageHeader title="ページが見つかりません">
      <p>URLが変わったか、削除された可能性があります。</p>
    </PageHeader>
    <ButtonLink href="/">トップへ戻る</ButtonLink>
  </>
)
export default NotFound
