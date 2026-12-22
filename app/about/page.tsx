import type { Metadata } from "next"
import { PeopleNote } from "@/components/people/people-note"
import { Lead, Muted, PageHeader, Section, Stack } from "@/components/ui"
import { references } from "@/lib/data/master"
import { styled } from "@/lib/styled"

export const metadata: Metadata = { title: "Lukizmについて" }

const Text = styled(
  "div",
  `max-width:44rem;display:grid;gap:1rem;& ul{list-style:disc;padding-left:1.25rem;display:grid;gap:.375rem}`
)

const Page = () => (
  <>
    <PageHeader title="Lukizmについて">
      <Lead>
        人の造形を知るための図鑑、自分の好みを見つけるための道具、造形についての仮説を確かめるための研究基盤です。
      </Lead>
    </PageHeader>
    <Section title="大切にしていること">
      <Text>
        <ul>
          <li>形態(測れる特徴)、認識(人の感じ方)、好みを混ぜずに扱います。</li>
          <li>
            既存の分類体系とLukizm独自の分類を分け、独自分類には「暫定」と表示します。
          </li>
          <li>
            特徴量・分類・推定モデルに版番号を付け、結果の根拠をたどれるようにします。
          </li>
          <li>データが少ないときは、推定の幅を示すか、結果を表示しません。</li>
        </ul>
      </Text>
    </Section>
    <Section title="行わないこと">
      <Text>
        <ul>
          <li>顔や身体から、性格・知能・能力・犯罪性などを推定すること</li>
          <li>特徴量を本人確認や個人の識別に使うこと</li>
          <li>許諾を確認できない人物写真を掲載すること</li>
          <li>未成年の写真を扱うこと</li>
          <li>造形に優劣や点数を付けること</li>
        </ul>
      </Text>
    </Section>
    <Section title="写真とデータの扱い">
      <Text>
        <p>
          写真の解析は、お使いの端末のブラウザーの中で行います。写真、計測値、比較の答えは端末内に保存し、Lukizmのサーバーへは送りません。
        </p>
        <p>
          ブラウザーのデータを消すと、保存した内容も消えます。別の端末には引き継がれません。
        </p>
      </Text>
    </Section>
    <Section title="掲載している人物">
      <PeopleNote />
    </Section>
    <Section title="参考文献" id="references">
      <Stack>
        <Muted>確認できた範囲を文献ごとに記しています。</Muted>
        <ol style={{ display: "grid", gap: "1.25rem", maxWidth: "50rem" }}>
          {references.map((r) => (
            <li key={r.id} id={r.id}>
              <a href={r.url}>{r.citation}</a>
              <Muted>{r.verification}</Muted>
            </li>
          ))}
        </ol>
      </Stack>
    </Section>
  </>
)
export default Page
