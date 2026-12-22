"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import { effectiveKind, KindChoice } from "@/components/people/kind-choice"
import { PersonImageView } from "@/components/figures/person-image"
import { Loading, StoreError } from "@/components/store-error"
import { Choice, Muted, Row, Stack, SubButton } from "@/components/ui"
import {
  ADAPTIVE_FROM,
  choosePair,
  MIN_ANSWERS,
  pairKey,
} from "@/lib/analysis/preference"
import {
  analyzePreference,
  COMPARISON_OPTIONS,
  poolOf,
} from "@/lib/analysis/user-preference"
import { datasetVersion, imageById, kindOf, kindsFor } from "@/lib/data/people"
import type {
  ComparisonOption,
  ComparisonType,
  PersonKind,
  PreferenceComparison,
} from "@/lib/domain/types"
import { put, remove } from "@/lib/store/db"
import { useCollection } from "@/lib/store/hooks"
import { ensureProfile } from "@/lib/store/profile"
import { styled } from "@/lib/styled"

const Pair = styled(
  "div",
  `display:grid;grid-template-columns:1fr 1fr;gap:clamp(.5rem,2vw,1.25rem);max-width:56rem;
& button{background:var(--surface);border:2px solid var(--line);border-radius:var(--radius);padding:clamp(.5rem,2vw,1rem);display:grid;gap:.5rem;align-content:space-between;font-weight:600}
& button:hover{border-color:var(--prefer)}
& button:disabled{opacity:.6}
& svg,& img{max-height:52dvh}`
)
const Others = styled(
  "div",
  `display:grid;gap:.5rem;grid-template-columns:1fr 1fr;max-width:56rem;
& :last-child{grid-column:1/-1}
@media(min-width:40rem){grid-template-columns:repeat(3,1fr);& :last-child{grid-column:auto}}`
)
const Meter = styled(
  "div",
  `max-width:56rem;font-size:.875rem;display:grid;gap:.375rem;
& progress{width:100%;height:.5rem;appearance:none;border:0;border-radius:4px;background:var(--line);overflow:hidden;accent-color:var(--prefer)}
& progress::-webkit-progress-bar{background:var(--line)}
& progress::-webkit-progress-value{background:var(--prefer)}
& progress::-moz-progress-bar{background:var(--prefer)}`
)
const Last = styled(
  "div",
  `min-height:3.5rem;display:flex;flex-wrap:wrap;gap:.75rem 1.25rem;align-items:center;font-size:.875rem`
)

const KeyHint = styled("span", `@media(hover:none){display:none}`)

const TARGET = 30
const OPTION_LABELS: Record<ComparisonOption, string> = {
  left: "左が好み",
  right: "右が好み",
  both: "両方好み",
  neither: "両方好みではない",
  unsure: "判断できない",
}

const Task = ({
  type,
  kind,
  comparisons,
}: {
  type: ComparisonType
  kind: PersonKind
  comparisons: PreferenceComparison[]
}) => {
  const pool = useMemo(() => poolOf(type, kind), [type, kind])
  const nextPair = useCallback(
    (history: PreferenceComparison[]) => {
      const { comparisons: own, profile } = analyzePreference(
        history,
        type,
        kind
      )
      const adaptive = profile.sampleCount >= ADAPTIVE_FROM
      const seen = new Set(
        own.map((c) => pairKey(c.leftPersonImageId, c.rightPersonImageId))
      )
      const [left, right] = choosePair(pool, seen, adaptive ? profile : null)
      return {
        left: left.id,
        right: right.id,
        strategy: adaptive ? ("adaptive" as const) : ("random" as const),
      }
    },
    [pool, type, kind]
  )
  const [pair, setPair] = useState(() => nextPair(comparisons))
  const [last, setLast] = useState<PreferenceComparison | null>(null)
  const [state, setState] = useState<"idle" | "saving" | "failed">("idle")
  const count = comparisons.filter(
    (c) => c.comparisonType === type && kindOf(c.leftPersonImageId) === kind
  ).length

  const save = async (action: () => Promise<void>) => {
    setState("saving")
    try {
      await action()
      setState("idle")
    } catch {
      setState("failed")
    }
  }

  const answer = (selectedOption: ComparisonOption) =>
    save(async () => {
      const { userId } = await ensureProfile()
      const record: PreferenceComparison = {
        comparisonId: crypto.randomUUID(),
        userId,
        leftPersonImageId: pair.left,
        rightPersonImageId: pair.right,
        selectedOption,
        preferenceStrength: null,
        comparisonType: type,
        strategy: pair.strategy,
        datasetVersion: datasetVersion(kind),
        experimentId: null,
        createdAt: new Date().toISOString(),
      }
      await put("comparisons", record)
      setLast(record)
      setPair(nextPair([...comparisons, record]))
    })

  const setStrength = (preferenceStrength: 1 | 2 | 3) =>
    last &&
    save(async () => {
      const updated = { ...last, preferenceStrength }
      await put("comparisons", updated)
      setLast(updated)
    })

  const undo = () =>
    last &&
    save(async () => {
      await remove("comparisons", last.comparisonId)
      setPair({
        left: last.leftPersonImageId,
        right: last.rightPersonImageId,
        strategy: last.strategy,
      })
      setLast(null)
    })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        state === "saving" ||
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey
      ) {
        return
      }
      if (e.key === "ArrowLeft") void answer("left")
      if (e.key === "ArrowRight") void answer("right")
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  const busy = state === "saving"
  return (
    <Stack>
      <Meter>
        <span role="status">
          {count < TARGET
            ? `${count}回答済み。${TARGET}回が目安です`
            : `${count}回答済み。続けるほど推定の幅が狭まります`}
        </span>
        <progress value={Math.min(count, TARGET)} max={TARGET} />
      </Meter>
      <Pair role="group" aria-label="どちらのかたちが好みですか">
        {(["left", "right"] as const).map((side) => {
          const image = imageById(pair[side])
          return (
            <button
              key={side}
              type="button"
              disabled={busy}
              onClick={() => answer(side)}
            >
              {image && <PersonImageView image={image} />}
              {OPTION_LABELS[side]}
            </button>
          )
        })}
      </Pair>
      <Others>
        {(["both", "neither", "unsure"] as const).map((option) => (
          <SubButton
            key={option}
            type="button"
            disabled={busy}
            onClick={() => answer(option)}
          >
            {OPTION_LABELS[option]}
          </SubButton>
        ))}
      </Others>
      {state === "failed" && (
        <p role="alert">
          回答を保存できませんでした。端末の空き容量を確認して、もう一度選んでください。
        </p>
      )}
      <Last>
        {last && (
          <>
            <span>前の回答: {OPTION_LABELS[last.selectedOption]}</span>
            {(last.selectedOption === "left" ||
              last.selectedOption === "right") && (
              <Choice
                label="前の回答の好みの強さ"
                value={String(last.preferenceStrength ?? "")}
                onChange={(v) => setStrength(Number(v) as 1 | 2 | 3)}
                options={[
                  ["1", "少し"],
                  ["2", "はっきり"],
                  ["3", "とても"],
                ]}
              />
            )}
            <SubButton type="button" onClick={undo} disabled={busy}>
              1つ戻す
            </SubButton>
          </>
        )}
      </Last>
      <Muted>
        <KeyHint>キーボードの左右の矢印キーでも選べます。</KeyHint>
        {ADAPTIVE_FROM}
        回答までは無作為に、その後は好みを見分けやすい組を優先して出します。
      </Muted>
      {count >= MIN_ANSWERS && (
        <Row>
          <Link href="/preference/results/">ここまでの分析結果を見る</Link>
        </Row>
      )}
    </Stack>
  )
}

export const PreferenceTask = () => {
  const { items, ready, error } = useCollection("comparisons")
  const [type, setType] = useState<ComparisonType>("face")
  const [selectedKind, setKind] = useState<PersonKind | null>(null)
  const kinds = kindsFor("preference", type)
  const kind = effectiveKind(kinds, selectedKind)
  return (
    <Stack>
      <Choice
        label="比べる部位"
        value={type}
        onChange={setType}
        options={COMPARISON_OPTIONS}
      />
      <KindChoice kinds={kinds} value={kind} onChange={setKind} />
      {error ? (
        <StoreError />
      ) : ready ? (
        <Task
          key={`${type}-${kind}`}
          type={type}
          kind={kind}
          comparisons={items}
        />
      ) : (
        <Loading />
      )}
    </Stack>
  )
}
