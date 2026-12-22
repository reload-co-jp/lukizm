# 許諾を得た人物の登録

実在の人物は、写真と計測の許諾を書面などで確認してから登録します。このツールは記録の不足を検出しますが、許諾が法的に十分かどうかは判断しません。

## 先に確認すること

本人(または所属事務所)と、写真の著作権者の両方から許諾を得ます。著作権者の許諾だけでは、本人の肖像を使えるとは限りません。

- 写真をWebサイトに掲載すること
- 顔の特徴量を計測し、数値と分類を公開すること
- 使う機能: 人物ページ、似た人物の推薦、好みの比較と推薦。好みの比較では、写真を2枚並べて利用者がどちらかを選びます
- 期間、地域、改変(縮小とJPEG変換を行います。切り抜きはしません)
- 撤回するときの連絡先と、削除までの日数
- 本人が18歳以上であること

契約書や連絡先は、このリポジトリに置かず、管理番号だけを記録します。

## 初回の準備

写真と人物データは、専用の非公開リポジトリに保存します。以下の `OWNER/REPO` は、そのリポジトリの名前に置き換えてください。

1. READMEつきの非公開リポジトリを作成します(空のままでは、公開処理が取得に失敗します)。
2. 公開処理が読み取るための鍵を作ります。

   ```bash
   ssh-keygen -t ed25519 -N "" -C "lukizm-deploy" -f lukizm-people-key
   ```

3. `lukizm-people-key.pub` の内容を、非公開リポジトリの Settings → Deploy keys に登録します。「Allow write access」は付けません。
4. `lukizm-people-key` の内容を、このリポジトリの Settings → Secrets and variables → Actions → Secrets に `PEOPLE_DATA_DEPLOY_KEY` として登録します。
5. 同じ画面の Variables に、`PEOPLE_DATA_REPOSITORY` を `OWNER/REPO` の形で登録します。
6. 登録が済んだら、手元の鍵を2つとも削除します。

登録作業をするパソコンでは、このリポジトリの直下に非公開リポジトリを取得します。

```bash
git clone https://github.com/OWNER/REPO.git people-data
```

## 登録

Chromeが必要です。写真は手元のパソコンで解析し、外部へ送りません。

```bash
pnpm people new real-example-name
```

`intake/real-example-name/person.json` の項目を埋め、写真を同じフォルダーに置きます。正面・無表情で、本人だけが写り、顔の幅が200ピクセル以上ある写真が向いています。

| 項目                                 | 内容                                                                           |
| ------------------------------------ | ------------------------------------------------------------------------------ |
| `genderCategory`                     | 本人が公表している場合だけ記入。それ以外は `null`                              |
| `externalReferences`                 | 公式サイトなど。`{ "label": "公式サイト", "url": "https://…" }`                |
| `adultConfirmed`                     | 18歳以上であることを確認したら `true`                                          |
| `permission.subjectRecordId`         | 本人の許諾の管理番号                                                           |
| `permission.copyrightRecordId`       | 著作権者の許諾の管理番号                                                       |
| `permission.measurement`             | 顔の計測と公開の許諾を得たら `true`                                            |
| `permission.uses`                    | 許諾された用途。`profile`(必須)、`similar`(似た人物)、`preference`(好みの比較) |
| `permission.grantedAt` / `expiresAt` | 許諾日と最終日(`YYYY-MM-DD`)。期限がなければ `expiresAt` は `null`             |
| `images[].license` / `attribution`   | サイトに表示する利用条件と帰属                                                 |
| `images[].imageSource` / `sourceUrl` | 出典と、そのURL(なければ `null`)                                               |

写真ごとに許諾の条件が違う場合は、`images[]` の中に `permission` を書くと、その写真だけ上書きできます。

```bash
pnpm people register real-example-name
```

内容や写真を直したときは、同じコマンドをもう一度実行します。

登録した内容は、非公開リポジトリへpushします。

```bash
git -C people-data add -A && git -C people-data commit -m "人物データを更新" && git -C people-data push
```

毎日0時台(日本時間)の自動公開で反映されます。すぐに反映するときは、GitHubの Actions → Deploy to GitHub Pages → Run workflow を実行します。

## 確認と削除

```bash
pnpm people list
```

```bash
pnpm people remove real-example-name
```

削除した後も、登録と同じ手順でpushします。許諾の撤回を受けたときは、自動公開を待たずに Run workflow を実行してください。

期限が切れた写真は、毎日の自動公開で外れます。GitHubは、公開リポジトリに60日間動きがないと定期実行を止めます。止まるとメールが届くので、Actionsの画面から再開してください。

## 保存場所

| 場所           | 内容                                                                           |
| -------------- | ------------------------------------------------------------------------------ |
| `people-data/` | 非公開リポジトリの作業コピー。`real.json` に人物と許諾の記録、`photos/` に写真 |
| `intake/`      | 登録前の資料。手元だけに置き、どちらのリポジトリにも入りません                 |

どちらもこのリポジトリのGit管理対象外です。このリポジトリは公開されており、一度コミットすると、削除しても履歴から見えるためです。

非公開リポジトリでも、削除した写真は履歴に残ります。許諾の条件で複製の消去まで求められている場合は、履歴の書き換えか、リポジトリの作り直しが必要です。許諾の管理番号は、公開サイトのデータには含めません。

## 表示のしかた

- 写真の人物と合成モデルは、計測方法が違うため、比較や推薦では混ぜません。
- 似た人物・好みの比較は、その用途の許諾がある人物が2人以上になると、写真に切り替えられます。
- 写真の人物が10人未満の間は、特徴量の標準化に合成データの尺度を使います。
