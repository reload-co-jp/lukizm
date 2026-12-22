import { Note } from "./ui"

export const StoreError = () => (
  <Note title="端末内のデータを読み込めません">
    ブラウザーのプライベートモードや設定で、サイトのデータ保存が止められている可能性があります。設定を確認して、ページを読み込み直してください。
  </Note>
)
export const Loading = () => <p role="status">端末内のデータを読み込み中…</p>
