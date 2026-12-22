"use client"

import { useState } from "react"
import { Choice, Grid, Muted, Row, Stack, SubButton } from "@/components/ui"
import { clusterMembership, outlineMembership } from "@/lib/analysis/classify"
import {
  features,
  formatFeature,
  taxonomyById,
  featureById,
} from "@/lib/data/master"
import {
  allFeatureValues,
  featureValues,
  imagesOf,
  persons,
} from "@/lib/data/people"
import type { ImageType } from "@/lib/domain/types"
import { styled } from "@/lib/styled"
import { PersonCard } from "./person-card"

const PAGE = 24
const Filters = styled(
  "div",
  `display:flex;flex-wrap:wrap;gap:1rem;
& label{display:grid;gap:.25rem;font-size:.8125rem;color:var(--muted)}
& select{min-height:2.75rem;padding:.375rem .75rem;border:1px solid var(--control);border-radius:var(--radius);background:var(--surface);color:var(--ink);font-size:.9375rem;max-width:100%}`
)

const entries = persons.map((person) => {
  const face = featureValues(person.personId, "face")
  return {
    person,
    values: allFeatureValues(person.personId),
    outline: outlineMembership(face)[0],
    cluster: clusterMembership(face)[0],
  }
})

export const PeopleBrowser = () => {
  const [type, setType] = useState<ImageType>("face")
  const [outline, setOutline] = useState("")
  const [cluster, setCluster] = useState("")
  const [sort, setSort] = useState("")
  const [limit, setLimit] = useState(PAGE)

  const [sortId, direction] = sort.split(":")
  const list = entries.filter(
    (e) =>
      imagesOf(e.person.personId, type).length > 0 &&
      (!sortId || sortId in e.values) &&
      (!outline || e.outline.id === outline) &&
      (!cluster || e.cluster.id === cluster)
  )
  if (sortId) {
    list.sort(
      (a, b) =>
        (a.values[sortId] - b.values[sortId]) * (direction === "asc" ? 1 : -1)
    )
  }
  return (
    <Stack>
      <Choice
        label="表示する部位"
        value={type}
        onChange={setType}
        options={[
          ["face", "顔"],
          ["body", "身体"],
          ["full", "顔と身体"],
        ]}
      />
      <Filters>
        <label>
          輪郭プロトタイプ(暫定)
          <select value={outline} onChange={(e) => setOutline(e.target.value)}>
            <option value="">すべて</option>
            {taxonomyById("lk-outline").categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nameJa}
              </option>
            ))}
          </select>
        </label>
        <label>
          顔形状クラスター(暫定)
          <select value={cluster} onChange={(e) => setCluster(e.target.value)}>
            <option value="">すべて</option>
            {taxonomyById("lk-face-cluster").categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nameJa}
              </option>
            ))}
          </select>
        </label>
        <label>
          並べ替え
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="">番号順</option>
            {[...features.face, ...features.body].flatMap((f) => [
              <option key={`${f.id}:desc`} value={`${f.id}:desc`}>
                {f.name}: 大きい順
              </option>,
              <option key={`${f.id}:asc`} value={`${f.id}:asc`}>
                {f.name}: 小さい順
              </option>,
            ])}
          </select>
        </label>
      </Filters>
      <Muted role="status">{list.length}人</Muted>
      {list.length === 0 && (
        <p>
          条件に合う人物がいません。どちらかの条件を「すべて」に戻してください。
        </p>
      )}
      <Grid>
        {list.slice(0, limit).map(({ person, values, outline: o }) => (
          <li key={person.personId}>
            <PersonCard person={person} type={type}>
              <p>
                {sortId
                  ? `${featureById(sortId).name} ${formatFeature(sortId, values[sortId])}`
                  : `輪郭: ${o.label}寄り(暫定)`}
              </p>
            </PersonCard>
          </li>
        ))}
      </Grid>
      {list.length > limit && (
        <Row>
          <SubButton type="button" onClick={() => setLimit(limit + PAGE)}>
            続きを表示
          </SubButton>
        </Row>
      )}
    </Stack>
  )
}
