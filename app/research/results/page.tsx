import type { Metadata } from "next"
import type { ReactNode } from "react"
import { IntervalRows } from "@/components/charts/interval-rows"
import { LineChart } from "@/components/charts/line-chart"
import {
  Facts,
  Muted,
  Note,
  PageHeader,
  Panel,
  Scroll,
  Section,
  Table,
} from "@/components/ui"
import { experiments } from "@/lib/data/master"
import {
  researchMeta,
  researchResults,
  researchSeries,
  resultValue,
} from "@/lib/data/research"

export const metadata: Metadata = { title: "検証結果" }

const Experiment = ({
  id,
  children,
}: {
  id: string
  children: ReactNode
}) => {
  const e = experiments.find((x) => x.experimentId === id)!
  const [first] = researchResults.filter((r) => r.experimentId === id)
  return (
    <Section title={e.experimentName} id={id}>
      <Facts
        items={[
          ["関連する仮説", e.hypothesisIds.join("、")],
          ["方法", e.methodology],
          [
            "標本数",
            `${first.sampleCount}${id === "SIM-04" ? "人(模擬回答者)" : "人(合成モデル)"}`,
          ],
          ["限界", first.limitations],
        ]}
      />
      {children}
    </Section>
  )
}

const Page = () => {
  const { pcaVariance, clustering, icc, preference } = researchSeries
  return (
    <>
      <PageHeader title="検証結果">
        <Note title="合成データによる手順確認です">
          乱数で作ったデータの分析なので、結果は作り方の設定を反映しているだけです。人の造形や好みについての知見ではありません。
        </Note>
        <Muted>
          データ {researchMeta.datasetVersion} / 分析{" "}
          {researchMeta.pipelineVersion} / 乱数の種 {researchMeta.seed}
          。以前の版の結果はまだありません。
        </Muted>
      </PageHeader>

      <Experiment id="SIM-01">
        <p>
          上位3成分で説明できるばらつきは
          {Math.round(resultValue("SIM-01-variance-top3") * 100)}
          %でした。標本を入れ替えたときの第1主成分の一致度は平均
          {resultValue("SIM-01-pc1-stability").toFixed(2)}
          で、向きは安定していません。60人では、主成分に名前を付けて解釈できる段階にありません。
        </p>
        <Scroll>
          <Table style={{ minWidth: "36rem" }}>
            <thead>
              <tr>
                <th>主成分</th>
                <th>寄与率</th>
                <th>影響の大きい特徴量(負荷量)</th>
              </tr>
            </thead>
            <tbody>
              {pcaVariance.map((c) => (
                <tr key={c.component}>
                  <th scope="row">{c.component}</th>
                  <td>{(c.ratio * 100).toFixed(1)}%</td>
                  <td>
                    {c.loadings
                      .map((l) => `${l.feature} ${l.value.toFixed(2)}`)
                      .join("、")}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Scroll>
      </Experiment>

      <span id="clustering" />
      <Experiment id="SIM-02">
        <p>
          K-meansのSilhouetteは最大でも
          {resultValue("SIM-02-best-silhouette").toFixed(2)}
          で、群どうしはほとんど分かれていません。標本を入れ替えたときの分類の一致度(ARI)も
          {resultValue("SIM-02-stability-at-best-k").toFixed(2)}
          と低く、離散的な型があるとは言えない結果です。サイト内の「顔形状クラスター」はこの K=
          {resultValue("SIM-02-best-k")} の結果を使っています。
        </p>
        <Scroll>
          <Table style={{ minWidth: "36rem" }}>
            <thead>
              <tr>
                <th>分割数K</th>
                <th>K-means</th>
                <th>階層</th>
                <th>GMM</th>
                <th>自己組織化マップ</th>
                <th>安定性(ARI)</th>
              </tr>
            </thead>
            <tbody>
              {clustering.map((r) => (
                <tr key={r.k}>
                  <th scope="row">{r.k}</th>
                  {[r.kmeans, r.hierarchical, r.gmm, r.som, r.stability].map(
                    (v, i) => (
                      <td key={i}>{v === null ? "—" : v.toFixed(2)}</td>
                    )
                  )}
                </tr>
              ))}
            </tbody>
          </Table>
        </Scroll>
        <Muted>
          中央の4列はSilhouette(1に近いほど群が分かれている)、右端はK-meansの安定性(1に近いほど同じ分け方になる)です。
        </Muted>
      </Experiment>

      <Experiment id="SIM-03">
        <p>
          ICCの中央値は{resultValue("SIM-03-icc-median").toFixed(2)}
          でした。画像ごとの誤差は設定値として与えているため、実際の写真での再現性はパイロット実験で測ります。
        </p>
        <Panel>
          <IntervalRows
            color="var(--morph)"
            domain={[0.5, 1]}
            rows={icc.map((r) => ({
              key: r.feature,
              label: r.feature,
              value: r.icc,
              low: r.low,
              high: r.high,
              text: `${r.icc.toFixed(2)}(${r.low.toFixed(2)}〜${r.high.toFixed(2)})`,
            }))}
          />
        </Panel>
        <Muted>
          点がICC、横線が人物単位の復元抽出による95%区間です。横軸は0.5から1.0までです。
        </Muted>
      </Experiment>

      <Experiment id="SIM-04">
        <p>
          30回答でのAUCは、無作為な比較で
          {resultValue("SIM-04-auc-random-30").toFixed(2)}、適応的な比較で
          {resultValue("SIM-04-auc-adaptive-30").toFixed(2)}
          でした。模擬回答者は推定モデルと同じ仕組みで答えるため、実際の人ではこれより低くなると見込んでいます。
        </p>
        <Panel>
          <LineChart
            x={preference.map((p) => p.count)}
            xLabel="回答数"
            yLabel="AUC"
            domain={[0.5, 0.9]}
            ticks={[0.5, 0.6, 0.7, 0.8, 0.9]}
            series={[
              {
                name: "無作為な比較",
                color: "var(--control)",
                values: preference.map((p) => p.random),
                errors: preference.map((p) => p.randomError),
              },
              {
                name: "適応的な比較",
                color: "var(--prefer)",
                values: preference.map((p) => p.adaptive),
                errors: preference.map((p) => p.adaptiveError),
              },
            ]}
          />
        </Panel>
        <Scroll>
          <Table style={{ maxWidth: "36rem" }}>
            <thead>
              <tr>
                <th>回答数</th>
                <th>無作為</th>
                <th>適応的</th>
              </tr>
            </thead>
            <tbody>
              {preference.map((p) => (
                <tr key={p.count}>
                  <th scope="row">{p.count}</th>
                  <td>
                    {p.random.toFixed(2)} ±{p.randomError.toFixed(2)}
                  </td>
                  <td>
                    {p.adaptive.toFixed(2)} ±{p.adaptiveError.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Scroll>
        <Muted>
          縦軸のAUCは、0.5が当てずっぽう、1.0が完全な予測です。帯と±は、回答者間の平均の95%区間です。最初の10回答はどちらも無作為に出しています。
        </Muted>
      </Experiment>
    </>
  )
}
export default Page
