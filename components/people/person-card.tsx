import Link from "next/link"
import type { ReactNode } from "react"
import { PersonImageView } from "@/components/figures/person-image"
import { imagesOf } from "@/lib/data/people"
import type { ImageType, Person } from "@/lib/domain/types"
import { styled } from "@/lib/styled"

const Card = styled(
  "article",
  `background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);height:100%;display:grid;align-content:start;
&>div:first-child{padding:.75rem;border-bottom:1px solid var(--line)}
&>div:last-child{padding:.875rem 1rem 1rem;display:grid;gap:.5rem;font-size:.875rem}
& h3{font-size:1rem}`
)

export const PersonCard = ({
  person,
  type = "face",
  children,
}: {
  person: Person
  type?: ImageType
  children?: ReactNode
}) => {
  const [image] = imagesOf(person.personId, type)
  return (
    <Card>
      <div>{image && <PersonImageView image={image} />}</div>
      <div>
        <h3>
          <Link href={`/people/${person.personId}/`}>{person.name}</Link>
        </h3>
        {children}
      </div>
    </Card>
  )
}
