import { featureRecord, personById } from "@/lib/data/people"
import type { PersonImage } from "@/lib/domain/types"
import { styled } from "@/lib/styled"
import { BodyFigure } from "./body-figure"
import { FaceFigure } from "./face-figure"

const Pair = styled(
  "div",
  `display:grid;grid-template-columns:1fr 1fr;align-items:center`
)

/** 画像があれば写真を、なければ特徴量から描いた図を表示する */
export const PersonImageView = ({ image }: { image: PersonImage }) => {
  const name = personById(image.personId)?.name ?? ""
  if (image.imagePath) {
    return (
      <img
        src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${image.imagePath}`}
        alt={name}
      />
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
