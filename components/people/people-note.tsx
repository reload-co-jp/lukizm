import { hasRealPeople } from "@/lib/data/people"
import { Note } from "@/components/ui"

export const PeopleNote = () =>
  hasRealPeople ? (
    <Note title="写真の人物は、掲載と計測の許諾を得ています">
      図で示した「合成モデル」は、乱数で作った架空の造形です。写真の出典と利用条件は、人物ごとのページに記載しています。
    </Note>
  ) : (
    <Note title="掲載中の人物はすべて合成モデルです">
      乱数で作った架空の造形を、特徴量から図に描いています。実在の人物・芸能人は、画像と計測の許諾を確認できるまで掲載しません。
    </Note>
  )
