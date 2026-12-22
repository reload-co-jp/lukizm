"use client"

import { useMemo, useState } from "react"
import { effectiveKind, KindChoice } from "@/components/people/kind-choice"
import { PersonCard } from "@/components/people/person-card"
import { Loading, StoreError } from "@/components/store-error"
import {
  ButtonLink,
  Choice,
  Empty,
  Facts,
  Grid,
  Muted,
  Stack,
} from "@/components/ui"
import {
  MIN_ANSWERS,
  scoreVector,
  type PreferenceScore,
} from "@/lib/analysis/preference"
import { vectorOf } from "@/lib/analysis/standardize"
import {
  analyzePreference,
  COMPARISON_LABELS,
  COMPARISON_OPTIONS,
} from "@/lib/analysis/user-preference"
import { featureById } from "@/lib/data/master"
import { kindsFor, personsFor } from "@/lib/data/people"
import type { ComparisonType, PersonKind } from "@/lib/domain/types"
import { useCollection } from "@/lib/store/hooks"
import { Feedback } from "./feedback"

const percent = (v: number) => `${Math.round(v * 100)}%`

/** 95%区間が50%をまたぐかどうかで、確信度を言葉にする */
const confidence = ([low, high]: [number, number]) =>
  low > 0.5 || high < 0.5 ? "平均との差がはっきりしている" : "まだ不確か"

const reason = ({ contributions }: PreferenceScore) => {
  const positive = contributions.filter((c) => c.value > 0.02).slice(0, 3)
  if (!positive.length) return "目立って影響した特徴はありません"
  return positive
    .map(({ id, z }) => {
      const f = featureById(id)
      return `${f.name}(${z > 0 ? f.highLabel : f.lowLabel})`
    })
    .join("、")
}

const partial = (
  { contributions }: PreferenceScore,
  match: (part: string) => boolean
) => {
  const sum = contributions
    .filter((c) => match(featureById(c.id).part))
    .reduce((total, c) => total + c.value, 0)
  if (Math.abs(sum) < 0.1) return "平均的"
  return sum > 0 ? "好みに近い" : "好みから遠い"
}

export const PreferredPeople = () => {
  const { items, ready, error } = useCollection("comparisons")
  const feedback = useCollection("feedback").items
  const [type, setType] = useState<ComparisonType>("face")
  const [selectedKind, setKind] = useState<PersonKind | null>(null)
  const kinds = kindsFor("preference", type)
  const kind = effectiveKind(kinds, selectedKind)
  const { profile } = useMemo(
    () => analyzePreference(items, type, kind),
    [items, type, kind]
  )
  const ranked = useMemo(
    () =>
      personsFor("preference", type, kind)
        .map((person) => ({
          person,
          result: scoreVector(profile, vectorOf(person.personId, type)),
        }))
        .toSorted((a, b) => b.result.score - a.result.score)
        .slice(0, 12),
    [profile, type, kind]
  )

  if (error) return <StoreError />
  if (!ready) return <Loading />
  return (
    <Stack>
      <Choice
        label="好みの部位"
        value={type}
        onChange={setType}
        options={COMPARISON_OPTIONS}
      />
      <KindChoice kinds={kinds} value={kind} onChange={setKind} />
      {profile.sampleCount < MIN_ANSWERS ? (
        <Empty
          title={`あと${MIN_ANSWERS - profile.sampleCount}回答で表示します`}
        >
          <p>
            「{COMPARISON_LABELS[type]}
            」の比較に答えると、好みに近い人物を探せます。
          </p>
          <ButtonLink href="/preference/">好みを調べる</ButtonLink>
        </Empty>
      ) : (
        <>
          <Muted>
            {profile.sampleCount}
            件の回答から推定しました。「選ぶ見込み」は、平均的な造形の人物と並べたときに選ぶ確率の推定値です。かっこ内は95%区間です。
          </Muted>
          <Grid>
            {ranked.map(({ person, result }) => (
              <li key={person.personId}>
                <PersonCard person={person} type={type}>
                  <p>
                    選ぶ見込み <strong>{percent(result.probability)}</strong>(
                    {percent(result.interval[0])}〜{percent(result.interval[1])}
                    )
                  </p>
                  <Facts
                    items={[
                      ["確信度", confidence(result.interval)],
                      ["影響した特徴", reason(result)],
                      ...(type === "full"
                        ? ([
                            ["顔", partial(result, (p) => p !== "body")],
                            ["身体", partial(result, (p) => p === "body")],
                          ] as [string, string][])
                        : []),
                    ]}
                  />
                  <Feedback
                    items={feedback}
                    target={person.personId}
                    type="preferred"
                    scope={type}
                    score={result.probability}
                    modelVersion={profile.modelVersion}
                  />
                </PersonCard>
              </li>
            ))}
          </Grid>
          <Muted>
            モデルの版: {profile.modelVersion}
            。自分の造形に似ているかどうかは考慮していません。
          </Muted>
        </>
      )}
    </Stack>
  )
}
