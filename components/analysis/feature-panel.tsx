"use client"

import { useState } from "react"
import { BodyFigure, canDrawBody } from "@/components/figures/body-figure"
import { FaceFigure } from "@/components/figures/face-figure"
import { features, formatFeature, PART_LABELS } from "@/lib/data/master"
import { zScore } from "@/lib/analysis/standardize"
import type { FeatureDomain, FeatureValues } from "@/lib/domain/types"
import { styled } from "@/lib/styled"

const Layout = styled(
  "div",
  `display:grid;gap:1.5rem;grid-template-columns:minmax(0,1fr);align-items:start;
@media(min-width:56rem){grid-template-columns:minmax(0,20rem) minmax(0,1fr);&>figure{position:sticky;top:1rem}}
&>figure{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:1rem;max-width:22rem;width:100%;margin-inline:auto}
& figcaption{font-size:.8125rem;color:var(--muted);border-top:1px solid var(--line);padding-top:.75rem;margin-top:.75rem;min-height:8.5rem}
& figcaption strong{color:var(--ink);display:block}`
)
const List = styled(
  "ul",
  `background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;
& li+li{border-top:1px solid var(--line)}
& button{width:100%;background:none;border:0;padding:.625rem 1rem;display:grid;gap:.125rem 1rem;grid-template-columns:minmax(0,1fr) auto;align-items:center;text-align:start;font-size:.875rem}
& button:hover{background:var(--bg)}
& button:focus-visible{outline-offset:-3px}
& button[aria-pressed=true]{background:var(--sunken)}
& b{font-variant-numeric:tabular-nums}
& small{color:var(--muted);white-space:nowrap}
& .track{grid-column:1/-1}
@media(min-width:40rem){& button{grid-template-columns:9.5rem 7rem minmax(0,1fr)}& .track{grid-column:auto}}`
)
const Track = styled(
  "span",
  `display:grid;grid-template-columns:6.5rem minmax(0,1fr) 6.5rem;gap:.5rem;align-items:center;font-size:.75rem;color:var(--muted);line-height:1.3;
&>span:first-child{text-align:end}
& i{position:relative;height:1rem;background:linear-gradient(var(--line),var(--line)) center/100% 2px no-repeat}
& i::before{content:"";position:absolute;left:33.33%;width:33.33%;top:.3125rem;height:.375rem;background:var(--line);border-radius:3px}
& i::after{content:"";position:absolute;left:var(--p);top:.1875rem;width:.625rem;height:.625rem;margin-left:-.3125rem;border-radius:50%;background:var(--morph);box-shadow:0 0 0 2px var(--surface)}`
)

export const FeaturePanel = ({
  domain,
  values,
  range,
  name,
}: {
  domain: FeatureDomain
  values: FeatureValues
  /** 複数の画像から求めた最小値と最大値 */
  range?: Record<string, [number, number]>
  name: string
}) => {
  const available = features[domain].filter((f) => f.id in values)
  const [selected, setSelected] = useState(available[0]?.id)
  const feature = available.find((f) => f.id === selected) ?? available[0]
  if (!feature) return null
  const drawable = domain === "face" || canDrawBody(values)
  const Figure = domain === "face" ? FaceFigure : BodyFigure
  return (
    <Layout>
      <figure>
        {drawable && (
          <Figure
            values={values}
            highlight={feature.id}
            label={`${name}。${feature.name}の計測位置`}
          />
        )}
        <figcaption>
          <strong>{feature.name}</strong>
          {feature.definition}
          <br />
          計算式: {feature.formula}
        </figcaption>
      </figure>
      <div>
        <List aria-label="特徴量">
          {available.map((f) => {
            const z = Math.max(-3, Math.min(3, zScore(f.id, values[f.id])))
            return (
              <li key={f.id}>
                <button
                  type="button"
                  aria-pressed={f.id === feature.id}
                  onClick={() => setSelected(f.id)}
                >
                  <span>
                    {f.name}{" "}
                    {domain === "face" && <small>{PART_LABELS[f.part]}</small>}
                  </span>
                  <span>
                    <b>{formatFeature(f.id, values[f.id])}</b>
                    {range?.[f.id] && (
                      <small>
                        <br />
                        {range[f.id]
                          .map((v) => formatFeature(f.id, v))
                          .join("〜")}
                      </small>
                    )}
                  </span>
                  <Track className="track">
                    <span>{f.lowLabel}</span>
                    <i
                      style={
                        {
                          "--p": `${((z + 3) / 6) * 100}%`,
                        } as React.CSSProperties
                      }
                    />
                    <span>{f.highLabel}</span>
                  </Track>
                </button>
              </li>
            )
          })}
        </List>
        <p
          style={{
            fontSize: ".8125rem",
            color: "var(--muted)",
            marginTop: ".75rem",
          }}
        >
          {"目盛りは合成データ60人の中"}
          での位置です。中央が平均、太い帯が平均±1標準偏差、両端は±3標準偏差以上で、実在の集団との比較ではありません。
        </p>
      </div>
    </Layout>
  )
}
