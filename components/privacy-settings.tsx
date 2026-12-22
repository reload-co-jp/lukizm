"use client"

import { useState } from "react"
import { clear, removeEverything } from "@/lib/store/db"
import { useCollection, useConsent } from "@/lib/store/hooks"
import { updateConsent } from "@/lib/store/profile"
import { buildResearchExport } from "@/lib/store/research-export"
import { styled } from "@/lib/styled"
import { Loading, StoreError } from "./store-error"
import {
  Button,
  DangerButton,
  Muted,
  Panel,
  Row,
  Section,
  Stack,
  SubButton,
} from "./ui"

const Toggle = styled(
  "label",
  `display:grid;grid-template-columns:auto 1fr;gap:.25rem .875rem;cursor:pointer;
& input{width:1.25rem;height:1.25rem;margin:.25rem 0 0;accent-color:var(--morph)}
& strong{display:block}& span span{font-size:.875rem;color:var(--muted)}`
)
const Item = styled(
  "li",
  `display:flex;flex-wrap:wrap;gap:.75rem;justify-content:space-between;align-items:center;padding:.75rem 0;border-bottom:1px solid var(--line)`
)

const download = (value: unknown) => {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" })
  )
  const link = document.createElement("a")
  link.href = url
  link.download = "lukizm-research-export.json"
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const PrivacySettings = () => {
  const { consent } = useConsent()
  const images = useCollection("images")
  const analyses = useCollection("analyses").items
  const comparisons = useCollection("comparisons").items
  const feedback = useCollection("feedback").items
  const [confirming, setConfirming] = useState(false)
  const [message, setMessage] = useState("")

  if (images.error) return <StoreError />
  if (!images.ready) return <Loading />

  const run = async (action: Promise<unknown>, done: string) => {
    try {
      await action
      setMessage(done)
    } catch {
      setMessage(
        "変更できませんでした。ページを読み込み直して、もう一度お試しください。"
      )
    }
  }
  const rows = [
    {
      label: "写真",
      count: images.items.length,
      action: () => clear("images"),
      note: "写真を消しても、計測結果は残ります。",
    },
    {
      label: "造形の計測結果",
      count: analyses.length,
      action: () => clear("analyses"),
    },
    {
      label: "好みの比較の回答",
      count: comparisons.length,
      action: () => clear("comparisons"),
    },
    {
      label: "推薦への評価",
      count: feedback.length,
      action: () => clear("feedback"),
    },
  ]

  return (
    <Stack>
      <p role="status" aria-live="polite" style={{ minHeight: "1.75em" }}>
        {message}
      </p>
      <Panel>
        <Stack>
          <h2 style={{ fontSize: "1.25rem" }}>同意</h2>
          <Toggle>
            <input
              type="checkbox"
              checked={consent.analysis}
              onChange={(e) =>
                run(
                  updateConsent({ analysis: e.target.checked }),
                  e.target.checked
                    ? "写真の解析に同意しました。"
                    : "写真の解析への同意を取り消しました。保存済みの写真は、下の一覧から削除できます。"
                )
              }
            />
            <span>
              <strong>写真の解析</strong>
              <span>
                顔のかたちを計測して自分に表示する目的で、写真を端末内で解析・保存します。
              </span>
            </span>
          </Toggle>
          <Toggle>
            <input
              type="checkbox"
              checked={consent.research}
              onChange={(e) =>
                run(
                  updateConsent({ research: e.target.checked }),
                  e.target.checked
                    ? "研究利用に同意しました。データは自動では送られません。"
                    : "研究利用への同意を取り消し、研究用の番号を破棄しました。"
                )
              }
            />
            <span>
              <strong>研究利用</strong>
              <span>
                比較の回答と、好みの推薦への評価を、研究用のファイルに書き出せるようにします。写真と計測値は含めません。
              </span>
            </span>
          </Toggle>
          {consent.research && (
            <Row>
              <SubButton
                type="button"
                disabled={!comparisons.length}
                onClick={() =>
                  download(buildResearchExport(consent, comparisons, feedback))
                }
              >
                研究用ファイルを書き出す
              </SubButton>
              {!comparisons.length && (
                <Muted>比較に答えると書き出せます。</Muted>
              )}
            </Row>
          )}
          <Muted>
            ファイルは端末に保存されるだけで、送信はしません。誰かに渡した後に同意を取り消した場合は、渡した相手にも削除を依頼してください。
          </Muted>
          <Muted>
            利用者の写真や結果を公開する機能はありません。追加する場合は、公開への同意を別にお願いします。
          </Muted>
        </Stack>
      </Panel>
      <Section title="保存しているデータ">
        <ul>
          {rows.map((r) => (
            <Item key={r.label}>
              <span>
                {r.label}: {r.count}件{r.note && <Muted>{r.note}</Muted>}
              </span>
              <DangerButton
                type="button"
                disabled={!r.count}
                onClick={() => run(r.action(), `${r.label}を削除しました。`)}
              >
                {r.label}を削除
              </DangerButton>
            </Item>
          ))}
        </ul>
      </Section>
      <Section title="すべて削除">
        <p>
          写真、計測結果、回答、評価、同意の記録をこの端末から消します。元には戻せません。
        </p>
        <Row>
          {confirming ? (
            <>
              <Button
                type="button"
                onClick={() => {
                  setConfirming(false)
                  void run(removeEverything(), "すべてのデータを削除しました。")
                }}
              >
                すべて削除する
              </Button>
              <SubButton type="button" onClick={() => setConfirming(false)}>
                やめる
              </SubButton>
            </>
          ) : (
            <DangerButton type="button" onClick={() => setConfirming(true)}>
              すべてのデータを削除…
            </DangerButton>
          )}
        </Row>
      </Section>
    </Stack>
  )
}
