import type { Metadata } from "next"
import Link from "next/link"
import {
  Facts,
  Lead,
  PageHeader,
  Panel,
  Stack,
  Tag,
} from "@/components/ui"
import { experiments, hypotheses } from "@/lib/data/master"
import type { Hypothesis } from "@/lib/domain/types"

export const metadata: Metadata = { title: "仮説一覧" }

const STATUS: Record<Hypothesis["status"], string> = {
  untested: "未検証",
  supported: "支持する結果あり",
  "not-supported": "支持しない結果あり",
  inconclusive: "結論が出ていない",
}

const Page = () => (
  <>
    <PageHeader title="仮説一覧">
      <Lead>
        検証する前の考えです。事実として確かめられたものではありません。
      </Lead>
    </PageHeader>
    <Stack>
      {hypotheses.map((h) => (
        <Panel key={h.hypothesisId} id={h.hypothesisId}>
          <Stack>
            <div>
              <h2 style={{ fontSize: "1.1875rem" }}>
                {h.hypothesisId} {h.title}
              </h2>
              <Tag>{STATUS[h.status]}</Tag>
            </div>
            <p>{h.statement}</p>
            <Facts
              items={[
                ["検証方法", h.verification.join("、")],
                [
                  "実験",
                  experiments
                    .filter((e) => e.hypothesisIds.includes(h.hypothesisId))
                    .map((e, i) => (
                      <span key={e.experimentId}>
                        {i > 0 && "、"}
                        <Link
                          href={
                            e.status === "planned"
                              ? `/research/#${e.experimentId}`
                              : `/research/results/#${e.experimentId}`
                          }
                        >
                          {e.experimentName}
                        </Link>
                        ({e.status === "planned" ? "計画中" : "手順確認"})
                      </span>
                    )),
                ],
              ].map(([term, value]) => [
                term as string,
                Array.isArray(value) && !value.length
                  ? "未計画。3D計測データが必要"
                  : value,
              ])}
            />
          </Stack>
        </Panel>
      ))}
    </Stack>
  </>
)
export default Page
