"use client"

import { useState } from "react"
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
  Note,
  Stack,
} from "@/components/ui"
import {
  rankSimilar,
  scopeFeatureIds,
  SCOPE_LABELS,
  SIMILARITY_VERSION,
  type SimilarityScope,
} from "@/lib/analysis/similarity"
import { featureById } from "@/lib/data/master"
import { allFeatureValues, kindsFor, personsFor } from "@/lib/data/people"
import type { ImageType, PersonKind } from "@/lib/domain/types"
import { useCollection, useLatestAnalysis } from "@/lib/store/hooks"
import { Feedback } from "./feedback"

const FACE_SCOPES: SimilarityScope[] = [
  "face",
  "contour",
  "eyes",
  "brows",
  "nose",
  "mouth",
]

export const SimilarPeople = () => {
  const { face, body, ready, error } = useLatestAnalysis()
  const feedback = useCollection("feedback").items
  const [selectedKind, setKind] = useState<PersonKind | null>(null)
  const [selected, setSelected] = useState<SimilarityScope | null>(null)

  if (error) return <StoreError />
  if (!ready) return <Loading />

  const hasBody = body && Object.keys(body.featureValues).length > 0
  const scopes: SimilarityScope[] = [
    ...(face ? FACE_SCOPES : []),
    ...(hasBody ? (["body"] as const) : []),
    ...(face && hasBody ? (["full"] as const) : []),
  ]
  if (!scopes.length) {
    return (
      <Empty title="先に自分の造形を測ってください">
        <p>顔の写真か身体の計測値があると、かたちが近い人物を探せます。</p>
        <ButtonLink href="/profile/analysis/">自分の造形を測る</ButtonLink>
      </Empty>
    )
  }
  const scope = selected && scopes.includes(selected) ? selected : scopes[0]
  const target = { ...face?.featureValues, ...body?.featureValues }
  const used = scopeFeatureIds(scope).filter((id) => id in target)
  const type: ImageType =
    scope === "full" ? "full" : scope === "body" ? "body" : "face"
  const kinds = kindsFor("similar", type)
  const kind = effectiveKind(kinds, selectedKind)
  const ranked = rankSimilar(
    target,
    personsFor("similar", type, kind),
    (p) => allFeatureValues(p.personId),
    scope,
    kind
  ).slice(0, 12)

  return (
    <Stack>
      <Choice
        label="似ているかを調べる範囲"
        value={scope}
        onChange={setSelected}
        options={scopes.map((s) => [s, SCOPE_LABELS[s]] as const)}
      />
      <KindChoice kinds={kinds} value={kind} onChange={setKind} />
      {kind === "synthetic" && (
        <Note title="測り方が違うデータを比べています">
          自分の値は{face && "写真からの推定"}
          {face && hasBody && "と"}
          {hasBody && "メジャーによる実測"}
          、人物の値は合成データです。順位は参考として見てください。
        </Note>
      )}
      <Muted>最新の計測を使い、{used.length}個の特徴量で比べています。</Muted>
      <Grid>
        {ranked.map(({ candidate, score, details }) => {
          const near = details.slice(0, 3)
          const far = details.at(-1)
          const more = far && featureById(far.id)
          return (
            <li key={candidate.personId}>
              <PersonCard person={candidate} type={type}>
                <p>
                  形態の類似度 <strong>{score.toFixed(0)}</strong>
                </p>
                <Facts
                  items={[
                    [
                      "近い点",
                      near.map((d) => featureById(d.id).name).join("、"),
                    ],
                    ...(far && more && details.length > 1
                      ? ([
                          [
                            "最も違う点",
                            `${more.name}(自分のほうが${far.difference > 0 ? more.highLabel : more.lowLabel})`,
                          ],
                        ] as [string, string][])
                      : []),
                  ]}
                />
                <Feedback
                  items={feedback}
                  target={candidate.personId}
                  type="similar"
                  scope={scope}
                  score={score}
                  modelVersion={SIMILARITY_VERSION}
                />
              </PersonCard>
            </li>
          )
        })}
      </Grid>
      <Muted>
        類似度は、特徴量の差を0〜100に換算した値です(版: {SIMILARITY_VERSION}
        )。好みに合うかどうかは考慮していません。
      </Muted>
    </Stack>
  )
}
