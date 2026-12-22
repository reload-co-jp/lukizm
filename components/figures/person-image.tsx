import { featureRecord, personById } from "@/lib/data/people"
import type { PersonImage } from "@/lib/domain/types"
import { styled } from "@/lib/styled"
import { BodyFigure } from "./body-figure"
import { FaceFigure } from "./face-figure"

const Pair = styled(
  "div",
  `display:grid;grid-template-columns:1fr 1fr;align-items:center`
)

const PhotoBox = styled(
  "span",
  `display:grid;gap:.25rem;font-weight:400;
& img{width:100%;aspect-ratio:4/5;object-fit:contain;background:var(--sunken);border-radius:4px}
&>span{font-size:.75rem;color:var(--muted);text-align:start}`
)

/** 画像があれば写真を、なければ特徴量から描いた図を表示する */
export const PersonImageView = ({ image }: { image: PersonImage }) => {
  const name = personById(image.personId)?.name ?? ""
  if (image.imagePath) {
    return (
      <PhotoBox>
        <img src={image.imagePath} alt={name} loading="lazy" />
        <span>{image.attribution}</span>
      </PhotoBox>
    )
  }
  const face = featureRecord(image.imageId, "face")?.featureValues
  const body = featureRecord(image.imageId, "body")?.featureValues
  const faceFigure = face && (
    <FaceFigure values={face} label={`${name}の顔の図`} />
  )
  const bodyFigure = body && (
    <BodyFigure values={body} label={`${name}の身体の図`} />
  )
  if (faceFigure && bodyFigure) {
    return (
      <Pair>
        {faceFigure}
        {bodyFigure}
      </Pair>
    )
  }
  return faceFigure ?? bodyFigure ?? null
}
