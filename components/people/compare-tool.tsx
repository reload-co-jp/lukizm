"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"
import { BodyFigure } from "@/components/figures/body-figure"
import { FaceFigure } from "@/components/figures/face-figure"
import {
  Choice,
  Muted,
  Panel,
  Scroll,
  Section,
  Stack,
  Table,
} from "@/components/ui"
import { clusterMembership, outlineMembership } from "@/lib/analysis/classify"
import {
  compareFeatures,
  SCOPE_LABELS,
  type SimilarityScope,
} from "@/lib/analysis/similarity"
import { featureById, features, formatFeature } from "@/lib/data/master"
import { featureValues, personById, persons } from "@/lib/data/people"
import type { FeatureDomain } from "@/lib/domain/types"
import { styled } from "@/lib/styled"

const Pickers = styled(
  "div",
  `display:grid;gap:1rem;grid-template-columns:1fr 1fr;max-width:32rem;
& label{display:grid;gap:.25rem;font-size:.8125rem;color:var(--muted)}
& select{min-height:2.75rem;width:100%;padding:.375rem .5rem;border:1px solid var(--control);border-radius:var(--radius);background:var(--surface);color:var(--ink)}`
)
const Trio = styled(
  "div",
  `display:grid;gap:1rem;grid-template-columns:1fr 1fr;
& figcaption{font-size:.875rem;text-align:center;padding-top:.5rem}
& figure:last-child{grid-column:1/-1;max-width:24rem;width:100%;margin:auto}
@media(min-width:48rem){grid-template-columns:repeat(3,1fr);& figure:last-child{grid-column:auto}}`
)

const SCOPES: Record<FeatureDomain, SimilarityScope[]> = {
  face: ["face", "contour", "eyes", "brows", "nose", "mouth"],
  body: ["body"],
}

/** 標準化した差を言葉にする。0.5SD未満は近いとみなす */
const describe = (difference: number, a: string, b: string) => {
  const size = Math.abs(difference)
  if (size < 0.5) return "近い"
  return `${difference > 0 ? a : b}のほうが${size < 1.5 ? "やや" : ""}大きい`
}

export const CompareTool = () => {
  const params = useSearchParams()
  const router = useRouter()
  const [domain, setDomain] = useState<FeatureDomain>("face")
  const pick = (key: string, fallback: number) => {
    const id = params.get(key)
    return id && personById(id) ? id : persons[fallback].personId
  }
  const a = pick("a", 0)
  const b = pick("b", a === persons[1].personId ? 0 : 1)
  const select = (next: { a?: string; b?: string }) =>
    router.replace(`/compare/?a=${next.a ?? a}&b=${next.b ?? b}`, {
      scroll: false,
    })

  const [va, vb] = [featureValues(a, domain), featureValues(b, domain)]
  const [na, nb] = [personById(a)!.name, personById(b)!.name]
  const Figure = domain === "face" ? FaceFigure : BodyFigure
  const result = compareFeatures(va, vb, domain)
  const difference = new Map(result?.details.map((d) => [d.id, d.difference]))

  return (
    <Stack>
      <Pickers>
        {(
          [
            ["a", a, "1人目"],
            ["b", b, "2人目"],
          ] as const
        ).map(([key, value, label]) => (
          <label key={key}>
            {label}
            <select
              value={value}
              onChange={(e) => select({ [key]: e.target.value })}
            >
              {persons.map((p) => (
                <option key={p.personId} value={p.personId}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        ))}
      </Pickers>
      <Choice
        label="比べる部位"
        value={domain}
        onChange={setDomain}
        options={[
          ["face", "顔"],
          ["body", "身体"],
        ]}
      />
      <Panel>
        <Trio>
          <figure>
            <Figure values={va} label={`${na}の図`} />
            <figcaption>{na}</figcaption>
          </figure>
          <figure>
            <Figure values={vb} label={`${nb}の図`} />
            <figcaption>{nb}</figcaption>
          </figure>
          <figure>
            <Figure values={va} overlay={vb} label="2人を重ねた図" />
            <figcaption>重ね合わせ(青い破線が{nb})</figcaption>
          </figure>
        </Trio>
      </Panel>
      <Section title="類似度">
        <Scroll>
          <Table style={{ maxWidth: "36rem" }}>
            <thead>
              <tr>
                <th>範囲</th>
                <th>類似度(0〜100)</th>
                <th>距離</th>
              </tr>
            </thead>
            <tbody>
              {SCOPES[domain].map((scope) => {
                const r = compareFeatures(va, vb, scope)
                return (
                  <tr key={scope}>
                    <th scope="row">{SCOPE_LABELS[scope]}</th>
                    <td>{r?.score.toFixed(0)}</td>
                    <td>{r?.distance.toFixed(2)}</td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        </Scroll>
        <Muted>
          距離は標準化した差の二乗平均平方根で、0が完全な一致です。類似度は距離を換算した値で、人が感じる「似ている」とは別のものです。
        </Muted>
      </Section>
      <Section title="特徴量の差">
        <Scroll>
          <Table style={{ minWidth: "36rem" }}>
            <thead>
              <tr>
                <th>特徴量</th>
                <th>{na}</th>
                <th>{nb}</th>
                <th>差(標準偏差)</th>
                <th>見方</th>
              </tr>
            </thead>
            <tbody>
              {features[domain].map(({ id }) => {
                const d = difference.get(id) ?? 0
                return (
                  <tr key={id}>
                    <th scope="row">{featureById(id).name}</th>
                    <td>{formatFeature(id, va[id])}</td>
                    <td>{formatFeature(id, vb[id])}</td>
                    <td>
                      {d > 0 ? "+" : ""}
                      {d.toFixed(1)}
                    </td>
                    <td>{describe(d, na, nb)}</td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        </Scroll>
      </Section>
      {domain === "face" && (
        <Section title="分類の違い(暫定)">
          <Scroll>
            <Table style={{ minWidth: "30rem" }}>
              <thead>
                <tr>
                  <th>分類</th>
                  <th>{na}</th>
                  <th>{nb}</th>
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ["輪郭プロトタイプ", outlineMembership],
                    ["顔形状クラスター", clusterMembership],
                  ] as const
                ).map(([name, membership]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    {[va, vb].map((v, i) => {
                      const [top] = membership(v)
                      return (
                        <td key={i}>
                          {top.label} {Math.round(top.share * 100)}%
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </Table>
          </Scroll>
        </Section>
      )}
    </Stack>
  )
}
