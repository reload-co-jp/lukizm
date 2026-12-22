import Link from "next/link"
import { PeopleNote } from "@/components/people/people-note"
import { ShapeExplorer } from "@/components/shape-explorer"
import {
  ButtonLink,
  Lead,
  Row,
  Section,
  SubButtonLink,
  Tag,
} from "@/components/ui"
import { styled } from "@/lib/styled"

const Hero = styled(
  "div",
  `display:grid;gap:2.5rem;grid-template-columns:minmax(0,1fr);align-items:center;
& h1{font-size:clamp(2rem,6vw,3.25rem);line-height:1.25;letter-spacing:-.02em}
&>div:first-child{display:grid;gap:1.5rem}
@media(min-width:64rem){grid-template-columns:minmax(0,1fr) minmax(0,1.35fr)}`
)
const Domains = styled(
  "ul",
  `display:grid;grid-template-columns:minmax(0,1fr);border-top:1px solid var(--line);
&>li{padding:1.25rem 0;border-bottom:1px solid var(--line);display:grid;gap:.375rem}
@media(min-width:48rem){&>li{grid-template-columns:14rem minmax(0,1fr) 13rem;gap:1.5rem;align-items:baseline}}
& h3{font-size:1.0625rem}`
)

const Page = () => (
  <>
    <Hero>
      <div>
        <h1>かたちを測り、好みを知る。</h1>
        <Lead>
          顔と身体の造形を特徴量で表す図鑑です。自分の造形を調べ、2人ずつ見比べて、自分がどんなかたちを好むのかを推定します。
        </Lead>
        <Row>
          <ButtonLink href="/preference/">好みを調べる</ButtonLink>
          <SubButtonLink href="/profile/analysis/">
            自分の造形を測る
          </SubButtonLink>
        </Row>
      </div>
      <ShapeExplorer />
    </Hero>
    <Section title="3つを分けて扱います">
      <Domains>
        <li>
          <h3>
            <Tag tone="morph">形態</Tag> 測れるかたち
          </h3>
          <p>
            寸法・比率・角度など、計算式を決めて測れる特徴です。写真からの推定値と実測値は区別します。
          </p>
          <Link href="/morphology/">造形図鑑を見る</Link>
        </li>
        <li>
          <h3>
            <Tag tone="percept">認識</Tag> 人が受ける印象
          </h3>
          <p>
            「丸顔」「似ている」などの感じ方です。計測値と一致するとは限らないため、別のデータとして集めます。
          </p>
          <Link href="/research/hypotheses/">検証する仮説を見る</Link>
        </li>
        <li>
          <h3>
            <Tag tone="prefer">好み</Tag> 一人ひとりの選択
          </h3>
          <p>
            型に当てはめず、比較の答えから推定します。答えが少ないうちは、推定の幅も示します。
          </p>
          <Link href="/preference/">比較を始める</Link>
        </li>
      </Domains>
    </Section>
    <Section title="いま使えるデータ">
      <PeopleNote />
    </Section>
  </>
)
export default Page
