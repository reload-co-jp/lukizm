import type { PersonKind } from "@/lib/domain/types"
import { Choice } from "@/components/ui"

const LABELS: Record<PersonKind, string> = {
  real: "写真の人物",
  synthetic: "合成モデルの図",
}

/** 選べる区分が1つなら表示しない */
export const KindChoice = ({
  kinds,
  value,
  onChange,
}: {
  kinds: PersonKind[]
  value: PersonKind
  onChange: (kind: PersonKind) => void
}) =>
  kinds.length > 1 ? (
    <Choice
      label="人物の種類"
      value={value}
      onChange={onChange}
      options={kinds.map((k) => [k, LABELS[k]] as const)}
    />
  ) : null

/** 選択中の区分が使えなくなったら、使える最初の区分に戻す */
export const effectiveKind = (
  kinds: PersonKind[],
  selected: PersonKind | null
): PersonKind =>
  selected && kinds.includes(selected) ? selected : (kinds[0] ?? "synthetic")
