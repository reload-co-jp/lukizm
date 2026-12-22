import type { Metadata } from "next"
import {
  ButtonLink,
  Lead,
  Muted,
  PageHeader,
  Row,
  Section,
} from "@/components/ui"
import { TaxonomyIndex } from "@/components/taxonomy-view"

export const metadata: Metadata = { title: "造形図鑑" }

const Page = () => (
  <>
    <PageHeader title="造形図鑑">
      <Lead>
        顔と身体を表す特徴量と、これまでに作られた分類体系をまとめています。目的も測り方も違うため、分類どうしを同じ物差しで比べることはできません。
      </Lead>
      <Row>
        <ButtonLink href="/morphology/face/">顔の特徴量と分類</ButtonLink>
        <ButtonLink href="/morphology/body/">身体の特徴量と分類</ButtonLink>
      </Row>
    </PageHeader>
    <Section title="顔の分類体系">
      <TaxonomyIndex domain="face" />
    </Section>
    <Section title="身体の分類体系">
      <TaxonomyIndex domain="body" />
      <Muted>
        「独自・暫定」は、Lukizmが作った検証前の分類です。既存の分類の改訂版ではありません。
      </Muted>
    </Section>
  </>
)
export default Page
