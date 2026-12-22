"use client"

import Link from "next/link"
import { COMPARISON_OPTIONS } from "@/lib/analysis/user-preference"
import { useCollection } from "@/lib/store/hooks"
import { Loading, StoreError } from "./store-error"
import { ButtonLink, Columns, Facts, Panel, Row, Stack } from "./ui"

export const ProfileOverview = () => {
  const analyses = useCollection("analyses")
  const comparisons = useCollection("comparisons")
  if (analyses.error || comparisons.error) return <StoreError />
  if (!analyses.ready || !comparisons.ready) return <Loading />
  const count = (type: string) =>
    analyses.items.filter((a) => a.featureType === type).length
  return (
    <Columns>
      <Panel>
        <Stack>
          <h2 style={{ fontSize: "1.25rem" }}>自分の造形</h2>
          <Facts
            items={[
              ["顔(写真からの推定)", `${count("face")}件`],
              ["身体(実測値)", `${count("body")}件`],
            ]}
          />
          <Row>
            <ButtonLink href="/profile/analysis/">造形を測る</ButtonLink>
            <Link href="/recommendations/similar/">似た人物</Link>
          </Row>
        </Stack>
      </Panel>
      <Panel>
        <Stack>
          <h2 style={{ fontSize: "1.25rem" }}>自分の好み</h2>
          <Facts
            items={COMPARISON_OPTIONS.map(([type, label]) => [
              label,
              `${comparisons.items.filter((c) => c.comparisonType === type).length}回答`,
            ])}
          />
          <Row>
            <ButtonLink href="/preference/">好みを調べる</ButtonLink>
            <Link href="/preference/results/">分析結果</Link>
            <Link href="/recommendations/preferred/">好みに近い人物</Link>
          </Row>
        </Stack>
      </Panel>
    </Columns>
  )
}
