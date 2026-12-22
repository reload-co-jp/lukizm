"use client"

import { useState } from "react"
import {
  Button,
  ButtonLink,
  DangerButton,
  Muted,
  Panel,
  Row,
  Section,
  Stack,
} from "@/components/ui"
import { bodyFeatures } from "@/lib/analysis/classify"
import { BODY_METHOD, FEATURE_VERSION } from "@/lib/data/master"
import type { BodyMeasurements, MorphologyAnalysis } from "@/lib/domain/types"
import { put, remove } from "@/lib/store/db"
import { useCollection } from "@/lib/store/hooks"
import { styled } from "@/lib/styled"
import { BodyClassification } from "./body-classification"
import { FeaturePanel } from "./feature-panel"

type Field = {
  key: keyof BodyMeasurements
  label: string
  unit: string
  min: number
  max: number
  hint?: string
}
const BASIC: Field[] = [
  { key: "height", label: "身長", unit: "cm", min: 100, max: 230 },
  { key: "weight", label: "体重", unit: "kg", min: 25, max: 250 },
  {
    key: "shoulder",
    label: "肩幅",
    unit: "cm",
    min: 20,
    max: 65,
    hint: "左右の肩先の骨の間を直線で",
  },
  {
    key: "bust",
    label: "胸囲",
    unit: "cm",
    min: 50,
    max: 180,
    hint: "胸の最も高い位置で水平に",
  },
  {
    key: "waist",
    label: "ウエスト",
    unit: "cm",
    min: 40,
    max: 180,
    hint: "胴の最も細い位置で水平に",
  },
  {
    key: "highHip",
    label: "ハイヒップ",
    unit: "cm",
    min: 50,
    max: 180,
    hint: "腰骨の上端の高さで水平に",
  },
  {
    key: "hip",
    label: "ヒップ",
    unit: "cm",
    min: 50,
    max: 180,
    hint: "お尻の最も大きい位置で水平に",
  },
  {
    key: "inseam",
    label: "股下",
    unit: "cm",
    min: 40,
    max: 120,
    hint: "股から床までを直線で",
  },
]
const DETAIL: Field[] = [
  {
    key: "triceps",
    label: "皮下脂肪厚: 上腕三頭筋部",
    unit: "mm",
    min: 1,
    max: 80,
  },
  {
    key: "subscapular",
    label: "皮下脂肪厚: 肩甲骨下部",
    unit: "mm",
    min: 1,
    max: 80,
  },
  {
    key: "supraspinale",
    label: "皮下脂肪厚: 腸骨棘上部",
    unit: "mm",
    min: 1,
    max: 80,
  },
  {
    key: "medialCalf",
    label: "皮下脂肪厚: 下腿内側",
    unit: "mm",
    min: 1,
    max: 80,
  },
  { key: "humerus", label: "上腕骨の幅(肘)", unit: "cm", min: 3, max: 12 },
  { key: "femur", label: "大腿骨の幅(膝)", unit: "cm", min: 5, max: 16 },
  {
    key: "armGirth",
    label: "上腕の周径(曲げて力を入れる)",
    unit: "cm",
    min: 12,
    max: 70,
  },
  { key: "calfGirth", label: "ふくらはぎの周径", unit: "cm", min: 15, max: 70 },
]

const Fields = styled(
  "div",
  `display:grid;gap:1rem 1.25rem;grid-template-columns:repeat(auto-fill,minmax(min(100%,15rem),1fr));align-items:start;
& label{display:grid;gap:.25rem;font-size:.875rem}
& label small{color:var(--muted);min-height:1.5em}
& span.input{display:flex;align-items:center;gap:.5rem}
& input{width:7.5rem;min-height:2.75rem;padding:.375rem .75rem;border:1px solid var(--control);border-radius:var(--radius);background:var(--bg);font-variant-numeric:tabular-nums}
& input:user-invalid{border-color:var(--prefer);border-width:2px}`
)
const Details = styled(
  "details",
  `& summary{cursor:pointer;padding:.5rem 0;font-weight:600}&[open] summary{margin-bottom:.75rem}`
)

const Inputs = ({
  fields,
  values,
}: {
  fields: Field[]
  values: BodyMeasurements
}) => (
  <Fields>
    {fields.map((f) => (
      <label key={f.key}>
        {f.label}
        <span className="input">
          <input
            type="number"
            inputMode="decimal"
            name={f.key}
            step="0.1"
            min={f.min}
            max={f.max}
            required={f.key === "height"}
            defaultValue={values[f.key] ?? ""}
          />
          {f.unit}
        </span>
        <small>
          {f.key === "height"
            ? "必須。ほかの値を比率にするために使います"
            : f.hint}
        </small>
      </label>
    ))}
  </Fields>
)

const Form = ({ latest }: { latest: MorphologyAnalysis | undefined }) => {
  const [message, setMessage] = useState("")
  const submit = async (form: HTMLFormElement) => {
    const data = new FormData(form)
    const measurements: BodyMeasurements = {}
    for (const { key } of [...BASIC, ...DETAIL]) {
      const value = Number(data.get(key))
      if (value > 0) measurements[key] = value
    }
    try {
      await put("analyses", {
        analysisId: crypto.randomUUID(),
        featureType: "body",
        source: "measured",
        imageId: null,
        featureValues: bodyFeatures(measurements),
        measurements,
        method: BODY_METHOD,
        modelVersion: BODY_METHOD,
        featureVersion: FEATURE_VERSION,
        warnings: [],
        createdAt: new Date().toISOString(),
      })
      setMessage("保存しました。下に結果を表示しています。")
    } catch {
      setMessage(
        "保存できませんでした。端末の空き容量を確認して、もう一度お試しください。"
      )
    }
  }
  return (
    <Panel>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit(e.currentTarget)
        }}
      >
        <Stack>
          <h2 style={{ fontSize: "1.25rem" }}>計測値を入力する</h2>
          <p>
            メジャーで測った値を入れてください。わからない項目は空欄のままで構いません。入力は端末内に保存します。
          </p>
          <Inputs fields={BASIC} values={latest?.measurements ?? {}} />
          <Details>
            <summary>Heath-Carterの詳しい計測値</summary>
            <Inputs fields={DETAIL} values={latest?.measurements ?? {}} />
          </Details>
          <Row>
            <Button type="submit">保存して計算する</Button>
            <span role="status">{message}</span>
          </Row>
        </Stack>
      </form>
    </Panel>
  )
}

export const BodyAnalysis = () => {
  const { items, ready } = useCollection("analyses")
  const history = items
    .filter((a) => a.featureType === "body")
    .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
  const [latest] = history
  if (!ready) return null
  return (
    <Stack>
      <Form latest={latest} />
      <Muted>
        正面の写真から周径は測れないため、写真による身体の解析は用意していません。
      </Muted>
      {latest && (
        <>
          <Section title="身体の特徴量(実測値から計算)">
            {Object.keys(latest.featureValues).length ? (
              <>
                <FeaturePanel
                  domain="body"
                  values={latest.featureValues}
                  name="自分の身体"
                />
                <Row>
                  <ButtonLink href="/recommendations/similar/">
                    似た人物を見る
                  </ButtonLink>
                </Row>
              </>
            ) : (
              <p>
                肩幅や胸囲などを1つ以上入力すると、身長に対する比率を表示します。
              </p>
            )}
          </Section>
          <Section title="身体の分類">
            <BodyClassification measurements={latest.measurements ?? {}} />
          </Section>
          <Section title="計測の記録">
            <ul style={{ display: "grid", gap: ".75rem" }}>
              {history.map((a) => (
                <li key={a.analysisId}>
                  <Row>
                    <span>
                      {new Date(a.createdAt).toLocaleString("ja-JP", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                    <DangerButton
                      type="button"
                      onClick={() => remove("analyses", a.analysisId)}
                    >
                      削除
                    </DangerButton>
                  </Row>
                </li>
              ))}
            </ul>
          </Section>
        </>
      )}
    </Stack>
  )
}
