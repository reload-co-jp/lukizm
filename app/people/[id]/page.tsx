import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { FaceClassification } from "@/components/analysis/face-classification"
import { FeaturePanel } from "@/components/analysis/feature-panel"
import { PersonImageView } from "@/components/figures/person-image"
import { PersonCard } from "@/components/people/person-card"
import {
  Facts,
  Grid,
  Muted,
  PageHeader,
  Panel,
  Row,
  Section,
  Stack,
  SubButtonLink,
} from "@/components/ui"
import { rankSimilar } from "@/lib/analysis/similarity"
import { featureById } from "@/lib/data/master"
import {
  featureRecord,
  featureValues,
  imagesOf,
  personById,
  persons,
} from "@/lib/data/people"

type Props = { params: Promise<{ id: string }> }

export const dynamicParams = false
export const generateStaticParams = () =>
  persons.map(({ personId }) => ({ id: personId }))

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => ({
  title: personById((await params).id)?.name,
})

const TYPES = { face: "顔", body: "身体", full: "顔と身体" }
const USE_LABELS = {
  profile: "人物ページ",
  similar: "似た人物の推薦",
  preference: "好みの比較と推薦",
}
const PERMISSION = {
  granted: "許諾済み",
  "not-required": "許諾不要(自作図)",
  pending: "確認中",
  denied: "不許可",
  expired: "期限切れ",
}

const Page = async ({ params }: Props) => {
  const { id } = await params
  const person = personById(id)
  if (!person) notFound()
  const images = imagesOf(id)
  const face = featureValues(id, "face")
  const body = featureRecord(id, "body")?.featureValues
  const faceRecords = images.flatMap((i) => {
    const values = featureRecord(i.imageId, "face")?.featureValues
    return values ? [values] : []
  })
  const range = Object.fromEntries(
    Object.keys(face).map((key) => {
      const list = faceRecords.map((r) => r[key])
      return [key, [Math.min(...list), Math.max(...list)] as [number, number]]
    })
  )
  const similar = rankSimilar(
    face,
    persons.filter((p) => p.kind === person.kind && p.personId !== id),
    (p) => featureValues(p.personId, "face"),
    "face",
    person.kind
  ).slice(0, 4)
  const record = featureRecord(id, "face")

  return (
    <>
      <PageHeader title={person.name}>
        {person.occupation && <p>{person.occupation}</p>}
        <p>{person.description}</p>
        {person.externalReferences.map((r) => (
          <a key={r.url} href={r.url}>
            {r.label}
          </a>
        ))}
        <Row>
          <SubButtonLink href={`/compare/?a=${id}`}>
            別の人物と比べる
          </SubButtonLink>
        </Row>
      </PageHeader>
      <Section title="画像と権利情報">
        <Grid>
          {images.map((image) => (
            <li key={image.imageId}>
              <Panel>
                <Stack>
                  <PersonImageView image={image} />
                  <Facts
                    items={[
                      ["部位", TYPES[image.imageType]],
                      [
                        "出典",
                        image.sourceUrl ? (
                          <a href={image.sourceUrl}>{image.imageSource}</a>
                        ) : (
                          image.imageSource
                        ),
                      ],
                      ["利用条件", image.license],
                      ["帰属", image.attribution],
                      ["許諾", PERMISSION[image.permissionStatus]],
                      ...(image.permission
                        ? ([
                            [
                              "許諾の範囲",
                              image.permission.uses
                                .map((use) => USE_LABELS[use])
                                .join("、"),
                            ],
                            ["許諾日", image.permission.grantedAt],
                            ["期限", image.permission.expiresAt ?? "なし"],
                          ] as [string, string][])
                        : []),
                    ]}
                  />
                </Stack>
              </Panel>
            </li>
          ))}
        </Grid>
      </Section>
      <Section title="顔の特徴量">
        <Muted>
          {faceRecords.length}
          枚の画像の平均です。小さい数字は、画像ごとの最小値と最大値です。
        </Muted>
        <FeaturePanel
          domain="face"
          values={face}
          range={range}
          name={person.name}
        />
      </Section>
      <Section title="顔の分類">
        <FaceClassification values={face} />
      </Section>
      {body && (
        <Section title="身体の特徴量">
          <FeaturePanel domain="body" values={body} name={person.name} />
        </Section>
      )}
      {similar.length > 0 && (
        <Section title="顔のかたちが近い人物">
          <Grid>
            {similar.map(({ candidate, score, details }) => (
              <li key={candidate.personId}>
                <PersonCard person={candidate}>
                  <p>形態の類似度 {score.toFixed(0)}</p>
                  <Muted>
                    特に近い:{" "}
                    {details
                      .slice(0, 3)
                      .map((d) => featureById(d.id).name)
                      .join("、")}
                  </Muted>
                  <Link href={`/compare/?a=${id}&b=${candidate.personId}`}>
                    並べて比べる
                  </Link>
                </PersonCard>
              </li>
            ))}
          </Grid>
          <Muted>
            類似度は、標準化した特徴量の差を0〜100に換算した値です。人が感じる「似ている」とは一致しないことがあります。
          </Muted>
        </Section>
      )}
      <Section title="データの版">
        <Facts
          items={[
            [
              "計測方法",
              person.kind === "real"
                ? "写真からの推定(MediaPipe)"
                : "合成(乱数による生成)",
            ],
            ["モデルの版", record?.modelVersion],
            ["特徴量の版", record?.featureVersion],
            ["作成日", record?.createdAt.slice(0, 10)],
          ]}
        />
      </Section>
    </>
  )
}
export default Page
