"use client"

import { useMemo, useState } from "react"
import { IntervalRows } from "@/components/charts/interval-rows"
import { effectiveKind, KindChoice } from "@/components/people/kind-choice"
import { Loading, StoreError } from "@/components/store-error"
import {
  ButtonLink,
  Choice,
  Empty,
  Facts,
  Muted,
  Panel,
  Row,
  Scroll,
  Section,
  Stack,
  SubButton,
  Table,
} from "@/components/ui"
import { crossValidate, MIN_ANSWERS } from "@/lib/analysis/preference"
import {
  analyzePreference,
  COMPARISON_LABELS,
  COMPARISON_OPTIONS,
} from "@/lib/analysis/user-preference"
import { featureById } from "@/lib/data/master"
import {
  datasetVersion,
  imageById,
  kindsFor,
  personById,
} from "@/lib/data/people"
import type {
  ComparisonType,
  PersonKind,
  PreferenceComparison,
} from "@/lib/domain/types"
import { remove } from "@/lib/store/db"
import { useCollection } from "@/lib/store/hooks"

const nameOf = (imageId: string) => {
  const image = imageById(imageId)
  return (image && personById(image.personId)?.name) ?? "掲載終了"
}
const OPTIONS = {
  left: "左",
  right: "右",
  both: "両方好み",
  neither: "両方好みではない",
  unsure: "判断できない",
}
const STRENGTH = ["", "少し", "はっきり", "とても"]

const History = ({ items }: { items: PreferenceComparison[] }) => {
  const [limit, setLimit] = useState(10)
  const sorted = items.toReversed()
  return (
    <Section title="回答履歴">
      <Scroll>
        <Table style={{ minWidth: "38rem" }}>
          <thead>
            <tr>
              <th>日時</th>
              <th>左</th>
              <th>右</th>
              <th>回答</th>
              <th>出し方</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {sorted.slice(0, limit).map((c) => (
              <tr key={c.comparisonId}>
                <td>
                  {new Date(c.createdAt).toLocaleString("ja-JP", {
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </td>
                <td>{nameOf(c.leftPersonImageId)}</td>
                <td>{nameOf(c.rightPersonImageId)}</td>
                <td>
                  {OPTIONS[c.selectedOption]}
                  {c.preferenceStrength &&
                    `(${STRENGTH[c.preferenceStrength]})`}
                </td>
                <td>{c.strategy === "random" ? "無作為" : "適応的"}</td>
                <td>
                  <SubButton
                    type="button"
                    onClick={() => remove("comparisons", c.comparisonId)}
                  >
                    削除
                  </SubButton>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Scroll>
      {sorted.length > limit && (
        <Row>
          <SubButton type="button" onClick={() => setLimit(limit + 20)}>
            続きを表示
          </SubButton>
        </Row>
      )}
    </Section>
  )
}

const Result = ({
  type,
  kind,
  items,
}: {
  type: ComparisonType
  kind: PersonKind
  items: PreferenceComparison[]
}) => {
  const { comparisons, observations, profile } = useMemo(
    () => analyzePreference(items, type, kind),
    [items, type, kind]
  )
  const validation = useMemo(
    () => crossValidate(observations, profile.featureIds.length),
    [observations, profile]
  )
  const count = profile.sampleCount

  if (count < MIN_ANSWERS) {
    return (
      <Stack>
        <Empty title={`あと${MIN_ANSWERS - count}回答で分析を表示します`}>
          <p>
            「{COMPARISON_LABELS[type]}」の有効な回答は{count}
            件です。少なすぎると偶然の影響が大きいため、まだ表示しません。
          </p>
          <ButtonLink href="/preference/">比較を続ける</ButtonLink>
        </Empty>
        {comparisons.length > 0 && <History items={comparisons} />}
      </Stack>
    )
  }

  const rows = profile.featureIds
    .map((id, i) => {
      const value = profile.featureWeights[i]
      const error = 1.96 * Math.sqrt(profile.covariance[i][i])
      return { id, value, low: value - error, high: value + error }
    })
    .toSorted((a, b) => Math.abs(b.value) - Math.abs(a.value))
  const clear = rows.filter((r) => r.low > 0 || r.high < 0)
  const direction = (r: (typeof rows)[number]) => {
    const f = featureById(r.id)
    return `${f.name}: ${r.value > 0 ? f.highLabel : f.lowLabel}`
  }
  return (
    <Stack>
      <Panel>
        <Stack>
          <h2 style={{ fontSize: "1.25rem" }}>
            {clear.length
              ? "はっきりした傾向が見える特徴"
              : "はっきりした傾向はまだ見えません"}
          </h2>
          {clear.length ? (
            <ul style={{ listStyle: "disc", paddingLeft: "1.25rem" }}>
              {clear.map((r) => (
                <li key={r.id}>{direction(r)}ほうを選びやすい</li>
              ))}
            </ul>
          ) : (
            <p>
              どの特徴も、推定の幅が「傾向なし」を含んでいます。回答を増やすと幅が狭まります。
            </p>
          )}
          {validation && validation.logLoss >= Math.LN2 && (
            <p>
              ただし、この回答数での予測は当てずっぽうより良いとは言えません。参考程度に見てください。
            </p>
          )}
          <Row>
            <ButtonLink href="/recommendations/preferred/">
              好みに近い人物を見る
            </ButtonLink>
            <ButtonLink href="/preference/">比較を続ける</ButtonLink>
          </Row>
        </Stack>
      </Panel>
      <Section title="特徴ごとの影響">
        <Muted>
          中央の線が「傾向なし」です。右にあるほど値の大きい人を、左にあるほど値の小さい人を選びやすいことを示します。横線は95%区間で、中央の線をまたぐものは傾向があるとは言えません。
          {rows.length}
          個の特徴を同時に見ているため、偶然に区間が外れるものが混ざることもあります。
        </Muted>
        <Panel>
          <IntervalRows
            color="var(--prefer)"
            domain={[-1.5, 1.5]}
            zero={0}
            rows={rows.map((r) => ({
              key: r.id,
              label: direction(r),
              value: r.value,
              low: r.low,
              high: r.high,
              text: `${r.value.toFixed(2)}(${r.low.toFixed(2)}〜${r.high.toFixed(2)})`,
            }))}
          />
        </Panel>
      </Section>
      <Section title="推定の確かさ">
        <Facts
          items={[
            ["推定に使った回答", `${count}件`],
            [
              "「判断できない」",
              `${comparisons.filter((c) => c.selectedOption === "unsure").length}件(推定には使いません)`,
            ],
            [
              "予測の正答率",
              validation
                ? `${Math.round(validation.accuracy * 100)}%(左右を選んだ${validation.count}件。当てずっぽうは50%)`
                : "20件以上で計算します",
            ],
            [
              "対数損失",
              validation
                ? `${validation.logLoss.toFixed(2)}(当てずっぽうは0.69。小さいほど良い)`
                : "20件以上で計算します",
            ],
            ["モデルの版", profile.modelVersion],
            ["データの版", datasetVersion(kind)],
          ]}
        />
        <Muted>
          正答率は、回答を5つに分け、残りの4つから予測した結果です。同じ人物が両方に含まれるため、初めて見る人物への予測より高めに出ることがあります。好みの強さは記録していますが、推定にはまだ使っていません。
        </Muted>
      </Section>
      <History items={comparisons} />
    </Stack>
  )
}

export const PreferenceResults = () => {
  const { items, ready, error } = useCollection("comparisons")
  const [type, setType] = useState<ComparisonType>("face")
  const [selectedKind, setKind] = useState<PersonKind | null>(null)
  const kinds = kindsFor("preference", type)
  const kind = effectiveKind(kinds, selectedKind)
  return (
    <Stack>
      <Choice
        label="分析する部位"
        value={type}
        onChange={setType}
        options={COMPARISON_OPTIONS}
      />
      <KindChoice kinds={kinds} value={kind} onChange={setKind} />
      {error ? (
        <StoreError />
      ) : ready ? (
        <Result type={type} kind={kind} items={items} />
      ) : (
        <Loading />
      )}
    </Stack>
  )
}
