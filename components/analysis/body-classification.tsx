import Link from "next/link"
import { Columns, Facts, Muted, Panel, Stack } from "@/components/ui"
import { ffit, heathCarter } from "@/lib/analysis/classify"
import { taxonomyById } from "@/lib/data/master"
import type { BodyMeasurements } from "@/lib/domain/types"

const REQUIRED = {
  endomorphy: "身長と、上腕三頭筋部・肩甲骨下部・腸骨棘上部の皮下脂肪厚",
  mesomorphy: "身長、上腕骨・大腿骨の幅、上腕とふくらはぎの周径と皮下脂肪厚",
  ectomorphy: "身長と体重",
}

export const BodyClassification = ({
  measurements,
}: {
  measurements: BodyMeasurements
}) => {
  const somatotype = heathCarter(measurements)
  const shapes = ffit(measurements)
  const names = new Map(
    taxonomyById("ffit").categories.map((c) => [c.id, `${c.nameJa}(${c.name})`])
  )
  return (
    <Stack>
      <Columns>
        <Panel>
          <Stack>
            <h3>Heath-Carter</h3>
            <Facts
              items={taxonomyById("heath-carter").categories.map((c) => {
                const id = c.id as keyof typeof somatotype
                const value = somatotype[id]
                return [
                  `${c.nameJa}(${c.name})`,
                  value === null
                    ? `未計算。必要な値: ${REQUIRED[id]}`
                    : value.toFixed(1),
                ]
              })}
            />
            <Muted>
              皮下脂肪厚と骨幅の計測には訓練が必要です。自己計測の値は参考として見てください。
            </Muted>
          </Stack>
        </Panel>
        <Panel>
          <Stack>
            <h3>FFIT</h3>
            {shapes === null ? (
              <p>
                未判定です。胸囲・ウエスト・ハイヒップ・ヒップがそろうと判定できます。
              </p>
            ) : shapes.length ? (
              <p>
                <strong>{shapes.map((id) => names.get(id)).join("、")}</strong>
                {shapes.length > 1 && " の条件に当てはまります。"}
              </p>
            ) : (
              <p>判定対象の7形状のどれにも当てはまりません。</p>
            )}
            <Muted>
              女性の衣服設計のための分類です。計測位置が数センチ違うだけで結果が変わることがあります。Oval(楕円形)とDiamond(菱形)は判定していません。
            </Muted>
          </Stack>
        </Panel>
      </Columns>
      <Muted>
        <Link href="/morphology/body/">分類体系ごとの違いを見る</Link>
      </Muted>
    </Stack>
  )
}
