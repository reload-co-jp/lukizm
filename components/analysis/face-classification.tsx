import Link from "next/link"
import { Columns, Muted, Panel, Stack } from "@/components/ui"
import { clusterMembership, outlineMembership } from "@/lib/analysis/classify"
import type { FeatureValues } from "@/lib/domain/types"
import { MembershipBars } from "./membership"

export const FaceClassification = ({ values }: { values: FeatureValues }) => (
  <Stack>
    <Columns>
      <Panel>
        <Stack>
          <h3>輪郭プロトタイプ(暫定)</h3>
          <MembershipBars items={outlineMembership(values)} />
          <Muted>
            Lukizmが置いた6つの原型の中での近さです。合計が100%になるよう換算した値で、確率ではありません。
          </Muted>
        </Stack>
      </Panel>
      <Panel>
        <Stack>
          <h3>顔形状クラスター(暫定)</h3>
          <MembershipBars items={clusterMembership(values)} />
          <Muted>
            合成データを統計的に分けた結果です。分離も安定性も低く、はっきりした類型とは言えません。
            <Link href="/research/results/#clustering">検証結果を見る</Link>
          </Muted>
        </Stack>
      </Panel>
    </Columns>
    <Muted>
      Pöch分類など既存の顔分類は、数値基準がないか計測方法が異なるため、自動では当てはめていません。
      <Link href="/morphology/face/">分類体系ごとの違いを見る</Link>
    </Muted>
  </Stack>
)
