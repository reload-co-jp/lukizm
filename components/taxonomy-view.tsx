import Link from "next/link"
import {
  features,
  PART_LABELS,
  references,
  excludedFeatures,
  FEATURE_NOTE,
  FEATURE_VERSION,
  formatFeature,
  referenceValues,
  taxonomies,
} from "@/lib/data/master"
import { featureValues, persons } from "@/lib/data/people"
import {
  bodyFeatures,
  clusterMembership,
  outlineMembership,
  type Membership,
} from "@/lib/analysis/classify"
import type {
  Category,
  FeatureDomain,
  TaxonomySystem,
} from "@/lib/domain/types"
import { styled } from "@/lib/styled"
import { BodyFigure } from "./figures/body-figure"
import { FaceFigure } from "./figures/face-figure"
import { OutlineSchema } from "./figures/outline-schema"
import {
  Facts,
  Grid,
  Muted,
  Panel,
  Scroll,
  Section,
  Stack,
  Table,
  Tag,
} from "./ui"

/** FFITの条件式を満たす寸法例(インチ)。身長はすべて163cmとして描く */
const FFIT_EXAMPLES: Record<string, [number, number, number, number]> = {
  hourglass: [36, 26, 33, 37],
  "bottom-hourglass": [34, 28, 32, 39],
  "top-hourglass": [40, 30, 34, 37],
  spoon: [34, 28, 36, 38],
  triangle: [34, 32, 35, 38],
  "inverted-triangle": [40, 33, 34, 35],
  rectangle: [35, 31, 33, 36],
}

const Illustration = ({
  system,
  category,
}: {
  system: TaxonomySystem
  category: Category
}) => {
  const label = `${category.nameJa}の図`
  if (system.id === "poch") {
    return <OutlineSchema id={category.id} label={label} />
  }
  if (category.prototype) {
    return (
      <FaceFigure
        values={{ ...referenceValues("face"), ...category.prototype }}
        label={label}
      />
    )
  }
  const example = system.id === "ffit" && FFIT_EXAMPLES[category.id]
  if (example) {
    const [bust, waist, highHip, hip] = example.map((v) => v * 2.54)
    return (
      <BodyFigure
        values={bodyFeatures({
          height: 163,
          shoulder: 38,
          inseam: 74,
          bust,
          waist,
          highHip,
          hip,
        })}
        label={label}
      />
    )
  }
  return null
}

const CategoryBox = styled(
  "li",
  `border-top:1px solid var(--line);padding-top:.875rem;display:grid;gap:.25rem;align-content:start;font-size:.875rem;
&>div{max-width:9rem;width:100%;margin-bottom:.5rem}&>div:empty{display:none}
& h4{font-size:.9375rem}& h4 small{font-weight:400;color:var(--muted);display:block}`
)
const Categories = styled(
  "ul",
  `display:grid;gap:1.25rem;grid-template-columns:repeat(auto-fill,minmax(min(100%,9.5rem),1fr))`
)

const membershipOf: Record<string, typeof outlineMembership | undefined> = {
  "lk-outline": outlineMembership,
  "lk-face-cluster": clusterMembership,
}

/** その区分への所属度が最も高い人物を最大3人 */
const relatedPersons = (systemId: string, categoryId: string) => {
  const membership = membershipOf[systemId]
  if (!membership) return []
  const share = (items: Membership[]) =>
    items.find((m) => m.id === categoryId)?.share ?? 0
  return persons
    .map((person) => {
      const items = membership(featureValues(person.personId, "face"))
      return { person, share: share(items), first: items[0].id === categoryId }
    })
    .filter((p) => p.first)
    .toSorted((a, b) => b.share - a.share)
    .slice(0, 3)
}

const AUTOMATION = {
  implemented: "計測値から自動で計算",
  partial: "一部だけ自動で判定",
  none: "自動では当てはめない",
}

const System = ({ system }: { system: TaxonomySystem }) => (
  <Panel id={system.id}>
    <Stack>
      <div>
        <h3 style={{ fontSize: "1.1875rem" }}>{system.name}</h3>
        <Tag tone={system.origin === "lukizm" ? "morph" : "neutral"}>
          {system.origin === "lukizm" ? "Lukizm独自・暫定" : "既存の分類体系"}
        </Tag>
      </div>
      <p>{system.statusNote}</p>
      <Facts
        items={[
          ["用途", system.purpose],
          ["測り方", system.measurement],
          [
            "このサイトでの扱い",
            `${AUTOMATION[system.automation]}。${system.automationNote}`,
          ],
          ["版", system.version],
          ...(system.references.length
            ? [
                [
                  "文献",
                  system.references.map((id, i) => (
                    <span key={id}>
                      {i > 0 && "、"}
                      <Link href={`/about/#${id}`}>
                        {references.find((r) => r.id === id)?.shortLabel}
                      </Link>
                    </span>
                  )),
                ] as [string, React.ReactNode],
              ]
            : []),
        ]}
      />
      {system.categories.length > 0 && (
        <Categories>
          {system.categories.map((c) => {
            const related = relatedPersons(system.id, c.id)
            return (
              <CategoryBox key={c.id}>
                <div>
                  <Illustration system={system} category={c} />
                </div>
                <h4>
                  {c.nameJa} <small>{c.name}</small>
                </h4>
                <p>{c.description}</p>
                {related.length > 0 && (
                  <p>
                    近い人物:{" "}
                    {related.map(({ person }, i) => (
                      <span key={person.personId}>
                        {i > 0 && "、"}
                        <Link href={`/people/${person.personId}/`}>
                          {person.name.replace("合成モデル ", "")}
                        </Link>
                      </span>
                    ))}
                  </p>
                )}
              </CategoryBox>
            )
          })}
        </Categories>
      )}
      {system.id === "poch" && (
        <Muted>
          図は区分の名前を説明するための模式図で、原典の図版や数値基準ではありません。
        </Muted>
      )}
      {system.id === "ffit" && (
        <Muted>
          図は条件式を満たす寸法の一例です。同じ区分でも体型には幅があります。
        </Muted>
      )}
    </Stack>
  </Panel>
)

export const TaxonomyView = ({ domain }: { domain: FeatureDomain }) => {
  const systems = taxonomies.filter((s) => s.domain === domain)
  return (
    <>
      <Section title="特徴量" id="features">
        <Muted>
          {FEATURE_NOTE}(版: {FEATURE_VERSION})
        </Muted>
        <Scroll>
          <Table style={{ minWidth: "44rem" }}>
            <thead>
              <tr>
                <th>名前</th>
                {domain === "face" && <th>部位</th>}
                <th>説明</th>
                <th>計算式</th>
                <th>基準値</th>
              </tr>
            </thead>
            <tbody>
              {features[domain].map((f) => (
                <tr key={f.id}>
                  <th scope="row" style={{ whiteSpace: "nowrap" }}>
                    {f.name}
                  </th>
                  {domain === "face" && (
                    <td style={{ whiteSpace: "nowrap" }}>
                      {PART_LABELS[f.part]}
                    </td>
                  )}
                  <td>{f.definition}</td>
                  <td>{f.formula}</td>
                  <td>{formatFeature(f.id, f.reference)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Scroll>
        {domain === "face" && (
          <>
            <Muted>
              計算式の数字は、MediaPipe Face Landmarkerの特徴点番号です。
            </Muted>
            <h3>まだ扱っていない特徴量</h3>
            <Facts items={excludedFeatures.map((f) => [f.name, f.reason])} />
          </>
        )}
      </Section>
      {(["existing", "lukizm"] as const).map((origin) => {
        const list = systems.filter((s) => s.origin === origin)
        return (
          list.length > 0 && (
            <Section
              key={origin}
              title={
                origin === "existing" ? "既存の分類体系" : "Lukizm独自の分類"
              }
            >
              {list.map((s) => (
                <System key={s.id} system={s} />
              ))}
            </Section>
          )
        )
      })}
    </>
  )
}

export const TaxonomyIndex = ({ domain }: { domain: FeatureDomain }) => (
  <Grid>
    {taxonomies
      .filter((s) => s.domain === domain)
      .map((s) => (
        <li key={s.id}>
          <Panel style={{ height: "100%" }}>
            <h3 style={{ fontSize: "1rem" }}>
              <Link href={`/morphology/${domain}/#${s.id}`}>{s.name}</Link>
            </h3>
            <Tag tone={s.origin === "lukizm" ? "morph" : "neutral"}>
              {s.origin === "lukizm" ? "独自・暫定" : "既存"}
            </Tag>
            <p style={{ fontSize: ".875rem", marginTop: ".5rem" }}>
              {s.purpose}
              {s.categories.length > 0 && `。${s.categories.length}区分`}
            </p>
          </Panel>
        </li>
      ))}
  </Grid>
)
