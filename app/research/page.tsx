import type { Metadata } from "next"
import Link from "next/link"
import {
  ButtonLink,
  Facts,
  Lead,
  Muted,
  Note,
  PageHeader,
  Panel,
  Row,
  Section,
  Stack,
  Tag,
} from "@/components/ui"
import { experiments } from "@/lib/data/master"
import type { Experiment } from "@/lib/domain/types"

export const metadata: Metadata = { title: "研究・検証" }

const STATUS: Record<Experiment["status"], string> = {
  planned: "計画中",
  running: "実施中",
  completed: "完了",
  "pipeline-check": "手順確認のみ",
}

const Page = () => (
  <>
    <PageHeader title="研究・検証">
      <Lead>
        造形の分類と好みの推定について、9つの仮説を立てて検証します。条件と限界を結果と一緒に公開します。
      </Lead>
      <Row>
        <ButtonLink href="/research/hypotheses/">仮説一覧</ButtonLink>
        <ButtonLink href="/research/results/">検証結果</ButtonLink>
      </Row>
    </PageHeader>
    <Note title="人を対象にした検証はまだ行っていません">
      いま公開している数値は、分析の手順が正しく動くかを合成データで確かめたものです。どの仮説についても、支持・不支持の根拠にはなりません。
    </Note>
    {(
      [
        ["パイロット実験の計画", "planned"],
        ["合成データによる手順確認", "pipeline-check"],
      ] as const
    ).map(([title, status]) => (
      <Section key={status} title={title}>
        {status === "planned" && (
          <Muted>
            目標の規模は、人物50〜100人、顔写真100〜200枚、参加者20〜30人です。手法を確かめるための規模で、統計的な結論を出すには足りません。
          </Muted>
        )}
        {experiments
          .filter((e) => e.status === status)
          .map((e) => (
            <Panel key={e.experimentId} id={e.experimentId}>
              <Stack>
                <div>
                  <h3>{e.experimentName}</h3>
                  <Tag>{STATUS[e.status]}</Tag>
                </div>
                <p>{e.methodology}</p>
                <Facts
                  items={[
                    ["番号と版", `${e.experimentId} / ${e.experimentVersion}`],
                    [
                      "関連する仮説",
                      e.hypothesisIds.map((id, i) => (
                        <span key={id}>
                          {i > 0 && "、"}
                          <Link href={`/research/hypotheses/#${id}`}>{id}</Link>
                        </span>
                      )),
                    ],
                    ["データ", e.datasetVersion ?? "未収集"],
                  ]}
                />
              </Stack>
            </Panel>
          ))}
      </Section>
    ))}
  </>
)
export default Page
