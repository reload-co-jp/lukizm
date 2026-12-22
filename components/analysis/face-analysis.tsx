"use client"

import { useId, useState } from "react"
import {
  ButtonLink,
  Empty,
  Facts,
  Grid,
  Muted,
  Note,
  Panel,
  Row,
  Section,
  Stack,
  DangerButton,
} from "@/components/ui"
import { FACE_METHOD, FEATURE_VERSION } from "@/lib/data/master"
import type { MorphologyAnalysis } from "@/lib/domain/types"
import { put, remove, removeImageWithAnalyses } from "@/lib/store/db"
import { useCollection, useConsent } from "@/lib/store/hooks"
import { updateConsent } from "@/lib/store/profile"
import { styled } from "@/lib/styled"
import { prepareImage } from "@/lib/vision/prepare-image"
import { analyzeFace, VISION_MODEL_VERSION } from "@/lib/vision/face-landmarker"
import { FaceClassification } from "./face-classification"
import { FeaturePanel } from "./feature-panel"
import { Photo } from "./photo"

const Check = styled(
  "label",
  `display:grid;grid-template-columns:auto 1fr;gap:.75rem;align-items:start;padding:.5rem 0;max-width:46rem;cursor:pointer;
& input{width:1.25rem;height:1.25rem;margin:.25rem 0 0;accent-color:var(--morph)}`
)
const FileButton = styled(
  "label",
  `justify-self:start;display:inline-flex;align-items:center;min-height:2.75rem;padding:.5rem 1.125rem;border-radius:var(--radius);background:var(--button);color:var(--button-text);font-weight:600;font-size:.9375rem;cursor:pointer;
& input{position:absolute;width:1px;height:1px;opacity:0}
&:focus-within{outline:3px solid var(--morph);outline-offset:2px}
&[data-disabled=true]{opacity:.45;cursor:not-allowed}`
)

const MESSAGES = {
  "no-face":
    "顔を見つけられませんでした。正面を向き、顔全体が明るく写った写真を選んでください。",
  "multiple-faces":
    "2人以上の顔が写っています。自分だけが写った写真を選んでください。",
  unreadable: "写真を読み込めませんでした。JPEGかPNGの写真を選んでください。",
  failed:
    "解析の準備ができませんでした。通信状態を確認して、もう一度写真を選んでください。",
  storage:
    "結果を保存できませんでした。端末の空き容量を確認して、もう一度お試しください。",
}

const averageOf = (list: MorphologyAnalysis[]) => {
  const keys = Object.keys(list[0].featureValues)
  const column = (key: string) => list.map((a) => a.featureValues[key])
  return {
    values: Object.fromEntries(
      keys.map((k) => [k, column(k).reduce((a, b) => a + b, 0) / list.length])
    ),
    range: Object.fromEntries(
      keys.map((k) => [
        k,
        [Math.min(...column(k)), Math.max(...column(k))] as [number, number],
      ])
    ),
  }
}

export const FaceAnalysis = () => {
  const { consent } = useConsent()
  const analyses = useCollection("analyses").items.filter(
    (a) => a.featureType === "face"
  )
  const images = useCollection("images").items
  const [own, setOwn] = useState(false)
  const [state, setState] = useState<
    "idle" | "working" | keyof typeof MESSAGES
  >("idle")
  const inputId = useId()
  const allowed = consent.analysis && own && state !== "working"

  const analyze = async (file: File) => {
    setState("working")
    const prepared = await prepareImage(file).catch(() => null)
    if (!prepared) return setState("unreadable")
    const result = await analyzeFace(prepared.bitmap).catch(() => null)
    prepared.bitmap.close()
    if (!result) return setState("failed")
    if (!result.ok) return setState(result.reason)
    const imageId = crypto.randomUUID()
    const createdAt = new Date().toISOString()
    try {
      await put("images", { imageId, blob: prepared.blob, createdAt })
      await put("analyses", {
        analysisId: crypto.randomUUID(),
        featureType: "face",
        source: "estimated",
        imageId,
        featureValues: result.values,
        measurements: null,
        method: FACE_METHOD,
        modelVersion: VISION_MODEL_VERSION,
        featureVersion: FEATURE_VERSION,
        warnings: result.warnings,
        createdAt,
      })
      setState("idle")
    } catch {
      setState("storage")
    }
  }

  const usable = analyses.filter((a) => a.featureVersion === FEATURE_VERSION)
  const summary = usable.length ? averageOf(usable) : null

  return (
    <Stack>
      <Panel>
        <Stack>
          <h2 style={{ fontSize: "1.25rem" }}>写真を選ぶ</h2>
          <p>
            正面を向き、口を閉じた無表情で、髪が顔の輪郭にかからない写真が向いています。写真は端末の中で解析し、外部へ送りません。
          </p>
          <div>
            <Check>
              <input
                type="checkbox"
                checked={consent.analysis}
                onChange={(e) => updateConsent({ analysis: e.target.checked })}
              />
              <span>
                顔のかたちを計測し、結果を表示する目的で、写真を解析して端末内に保存することに同意します。
              </span>
            </Check>
            <Check>
              <input
                type="checkbox"
                checked={own}
                onChange={(e) => setOwn(e.target.checked)}
              />
              <span>写真に写っているのは自分で、18歳以上です。</span>
            </Check>
          </div>
          <FileButton htmlFor={inputId} data-disabled={!allowed}>
            <input
              id={inputId}
              type="file"
              accept="image/*"
              disabled={!allowed}
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ""
                if (file) void analyze(file)
              }}
            />
            {state === "working"
              ? "解析中…"
              : usable.length
                ? "写真を追加する"
                : "写真を選ぶ"}
          </FileButton>
          <div aria-live="polite">
            {state === "working" && (
              <Muted>
                初回は解析モデル(約18MB)の読み込みに時間がかかります。
              </Muted>
            )}
            {state !== "idle" && state !== "working" && (
              <Note>{MESSAGES[state]}</Note>
            )}
          </div>
        </Stack>
      </Panel>

      {summary ? (
        <>
          <Section title="顔の特徴量(写真からの推定値)">
            <Note
              title={
                usable.length === 1
                  ? "写真1枚からの推定です"
                  : `写真${usable.length}枚の平均です`
              }
            >
              {usable.length === 1
                ? "撮影の角度・距離・表情で値は変わります。別の日に撮った写真を足すと、値のばらつきを確かめられます。"
                : "小さい数字は写真ごとの最小値と最大値です。幅が広い特徴ほど、写真の条件に左右されています。"}
            </Note>
            <FeaturePanel
              domain="face"
              values={summary.values}
              range={usable.length > 1 ? summary.range : undefined}
              name="自分の顔"
            />
            <Row>
              <ButtonLink href="/recommendations/similar/">
                似た人物を見る
              </ButtonLink>
            </Row>
          </Section>
          <Section title="顔の分類">
            <FaceClassification values={summary.values} />
          </Section>
        </>
      ) : (
        <Empty title="まだ結果がありません">
          <p>写真を選ぶと、16の特徴量と分類への近さを表示します。</p>
        </Empty>
      )}

      {analyses.length > 0 && (
        <Section title="解析した写真">
          <Grid>
            {analyses.map((a) => {
              const image = images.find((i) => i.imageId === a.imageId)
              return (
                <li key={a.analysisId}>
                  <Panel>
                    <Stack>
                      {image ? (
                        <Photo blob={image.blob} alt="解析した自分の写真" />
                      ) : (
                        <Muted>写真は削除済みです</Muted>
                      )}
                      {a.warnings.map((w) => (
                        <Note key={w}>{w}</Note>
                      ))}
                      <Facts
                        items={[
                          [
                            "解析日",
                            new Date(a.createdAt).toLocaleDateString("ja-JP"),
                          ],
                          ["モデルの版", a.modelVersion],
                          ["特徴量の版", a.featureVersion],
                        ]}
                      />
                      <Row>
                        {image && (
                          <DangerButton
                            type="button"
                            onClick={() => remove("images", image.imageId)}
                          >
                            写真だけ削除
                          </DangerButton>
                        )}
                        <DangerButton
                          type="button"
                          onClick={() =>
                            image
                              ? removeImageWithAnalyses(image.imageId)
                              : remove("analyses", a.analysisId)
                          }
                        >
                          {image ? "写真と結果を削除" : "結果を削除"}
                        </DangerButton>
                      </Row>
                    </Stack>
                  </Panel>
                </li>
              )
            })}
          </Grid>
        </Section>
      )}
    </Stack>
  )
}
