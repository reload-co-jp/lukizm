# Lukizm

顔と身体の造形を特徴量で表し、自分の造形と好みを調べるための図鑑・研究サイトです。形態(測れる特徴)、認識(人の感じ方)、好みを分けて扱います。

## 開発

```bash
pnpm install
pnpm dev
```

| コマンド         | 説明                       |
| ---------------- | -------------------------- |
| `pnpm build`     | 静的サイトを `/out` に出力 |
| `pnpm test`      | テスト                     |
| `pnpm typecheck` | 型チェック                 |
| `pnpm lint`      | ESLint                     |
| `pnpm format`    | Prettier                   |

`main` へのpushでGitHub Pages(<https://lukizm.reload.co.jp>)へ公開します。独自ドメインは、リポジトリの Settings → Pages → Custom domain と、DNSのCNAMEレコード(`lukizm` → `reload-co-jp.github.io`)で設定します。

## 構成

| 場所             | 内容                                                           |
| ---------------- | -------------------------------------------------------------- |
| `app/`           | ページ                                                         |
| `components/`    | 画面部品。スタイルは `lib/styled.tsx` のCSS-in-JSで書く        |
| `lib/analysis/`  | 類似度・好みの推定・分類(画面から独立した関数)                 |
| `lib/geometry/`  | 顔の特徴点と特徴量の相互変換。写真解析と作図で同じ計算式を使う |
| `lib/vision/`    | MediaPipeによる顔特徴点の推定(ブラウザー内)                    |
| `lib/store/`     | 利用者データの保存(IndexedDB)、同意、研究用の書き出し          |
| `data/master/`   | 特徴量・分類体系・文献の定義                                   |
| `data/people/`   | 人物・画像・特徴量                                             |
| `data/research/` | 仮説・実験・検証結果                                           |
| `data/models/`   | 分析から生成した分類モデル                                     |
| `research/`      | Pythonの分析モジュール                                         |

## 研究パイプライン

```bash
cd research
pip install -r requirements.txt
python -m lukizm_research.synthesize   # 合成データの再生成
python -m lukizm_research.pipeline     # 分析の再実行(data/ を更新)
python -m pytest
```

好みの推定モデルは `lib/analysis/preference.ts` と `research/lukizm_research/preference.py` に同じ定義で実装しています。変更するときは両方を直し、版番号を上げてください。

## データについて

- 掲載中の人物60人は、乱数から作った合成モデルです。分析結果は手順の確認用で、仮説の根拠にはなりません。
- 実在の人物を加えるときは、画像ごとに出典・ライセンス・帰属・許諾状態を記録します。許諾済み(`granted`)か許諾不要(`not-required`)以外の画像が1件でもあると、ビルドは失敗します。
- 許諾が確認できていない画像や情報は、このリポジトリに置かないでください。
- 特徴量の基準値と尺度は実在集団の統計値ではありません。詳細は `data/master/features.json` の `referenceNote` にあります。

## 利用者のデータ

写真の解析、好みの推定、保存はすべて利用者の端末内で行い、送信しません。

## 外部資産

- `public/models/face_landmarker.task`: MediaPipe Face Landmarker(Google、Apache License 2.0)
- `public/mediapipe/`: ビルド時に `@mediapipe/tasks-vision` から複製(Apache License 2.0)
