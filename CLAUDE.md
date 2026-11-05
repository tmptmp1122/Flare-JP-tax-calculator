# FLR獲得金額算出アプリ

Flare (FLR) のウォレットから、**オンチェーンで受け取った報酬**（FTSOデリゲート報酬・ステーキング報酬・FlareDrop・RNat報酬・データ提供者手数料）と
**ガス代の支払い**を集計し、日本の確定申告向けに雑所得の概算と国税庁「暗号資産の計算書」を作るツール。
詳細な説明・仕組みは [README.md](README.md) を参照。

> ⚠️ このリポジトリは **GitHub の公開リポジトリ**。ウォレットアドレス・個人の金額・`data/` の中身を
> コード・README・このファイルに書かない／コミットしない。

## 構成（2つの版がロジックを共有する）

| 場所 | 役割 |
|---|---|
| `shared/` | **本体**。取得(`chain-core.js`)・集計(`report.js`)・税額(`tax.js`)・Excel(`workbook.js`)・国税庁様式(`nta-form.js` / `nta-workbook.js`)。ブラウザと Node の両方で動く（依存は fetch のみ） |
| `server.js` + `src/` + `public/` | ローカルWebアプリ版（http://localhost:3000）。SQLite(`data/flr-tax.db`)にウォレットとキャッシュを保存 |
| `static/` | 静的サイト版（GitHub Pages）。保存先はブラウザの localStorage |
| `assets/nta-templates/` | 国税庁の公式様式（総平均法・移動平均法）。取得元は下記「外部」 |
| `scripts/` | ビルド・検証・価格データ生成 |
| `.github/workflows/deploy.yml` | Pages へのデプロイ ＋ 毎週月曜 06:00 JST の価格データ自動更新 |

`static/js/shared/`・`static/style.css`・`static/vendor/`・`static/assets/` は **`npm run build:static` が生成する物（git管理外）**。手でコピーしない。

## コマンド

```
npm install                 依存を入れる（Node.js 22.5 以上が必須。node:sqlite を使うため）
npm run build:static        shared/ などを static/ に同期（ローカル確認の前に必須）
npm start                   ローカル版を起動  → http://localhost:3000
npm run serve:static        静的サイト版を確認 → http://localhost:4000
npm run verify:all          検証（37項目 + 13項目 = 50項目。実チェーンへ通信するので約1〜2分）
                            ※環境変数 TEST_WALLET に「報酬の受取履歴があるウォレット」を渡すこと（下記）
                              PowerShell: $env:TEST_WALLET = '0x...'; npm run verify:all
                              bash:       TEST_WALLET=0x... npm run verify:all
npm run build:prices        価格データ(static/data/prices.json)を作り直す（通常は Actions が毎週やる）
```

---

## 再開チェックリスト

### 休止直前の状態（2026-11-05 に確認）

- [x] 2026-11-05 の引き継ぎ整理（この `CLAUDE.md` の追加、テスト用ウォレットの環境変数化）をコミット・push 済み。それ以前の最後の人手コミットは `5b209ac`（2026-08-19）で、その後は bot が週次で `static/data/prices.json` だけを更新している
- [x] デプロイ済み GitHub Pages（https://tmptmp1122.github.io/Flare-JP-tax-calculator/）と `static/` の**全17ファイルが一致**
- [x] Actions の週次ジョブは有効で、直近8回すべて成功（人手のコミットが無い期間も価格データを更新し続けている）
- [x] `npm run verify:all` 全50項目成功（Node v24.18.0 / npm 11.16.0、`TEST_WALLET` に登録済みウォレットを渡して実行）
  - 1回目だけ `verify.js` の「rewardmanager_v2 のログ取得」が失敗したが、Blockscout が一時的にHTMLのエラー応答を返したため。同じ要求は直後に成功し、再実行で全件成功した
- [x] コミットの作者メールは GitHub の非公開用アドレスに切り替え済み（下の表を参照）。ただし**初期の4コミット（2026-08-18〜19）の作者メールには個人の Gmail アドレスが含まれ、公開されたまま**（履歴は書き換えていない。公開済みの分は完全には消せないため）

### フォルダの外にあるもの（このフォルダだけでは復元できない）

| もの | 場所 | 補足 |
|---|---|---|
| ソースの正本・Pages・Actions の設定 | GitHub `tmptmp1122/Flare-JP-tax-calculator`（public） | 設定画面でしか見えない項目: **Settings → Pages → Source = GitHub Actions**、**Settings → Actions → General → Workflow permissions = Read and write**（価格データのコミットに必要）。どちらも週次ジョブが成功している事実から有効と判断できる |
| Git の認証 | Windows 資格情報マネージャー（Git Credential Manager） | 切れていたら `git push` 時にブラウザが開くので再認証する。トークンはフォルダに無い |
| GitHub のメール設定 | GitHub の Settings → Emails | **Keep my email addresses private = On**、**Block command line pushes that expose my email = On**（2026-11-05 に設定。画面でしか確認できない）。非公開用アドレスは `300148002+tmptmp1122@users.noreply.github.com` |
| このリポジトリの作者メール | `.git/config`（リポジトリ内にあるが push されない） | `user.email` を上の非公開用アドレスにしてある。**clone し直したら設定し直す**。PC 全体の `~/.gitconfig` は個人の Gmail アドレスのままで、他のリポジトリには効かない |
| **ブラウザに登録したウォレット・入力値・前回の結果** | ブラウザの localStorage（GitHub Pages のオリジン、`localhost:3000`、`localhost:4000`） | サイトデータを消すと失われる。**控えは自動では取れない**（下の「ブラウザの控え」参照） |
| 設計判断の経緯（会話履歴） | `C:\Users\tmptm\.claude\projects\C--Users-tmptm-Desktop-Money-Claude-FLR---------\*.jsonl`（約9MB） | ウォレットアドレス等を含む。共有・公開しない。`memory/` は空 |
| 実行環境 | Node.js 22.5 以上 | このPCに入っている。再インストール時はバージョンに注意 |

外部データ源（**APIキー・トークンは一切不要**）:
- Flare Explorer（Blockscout）`https://flare-explorer.flare.network`（ログ・トランザクション取得）、Flare RPC（コントラクトレジストリ照会）
- Yahoo Finance（`scripts/build-price-data.cjs`、`src/prices-node.js`）、CoinGecko、frankfurter(ECB)（価格・為替）
- 国税庁の様式: `https://www.nta.go.jp/taxes/shiraberu/shinkoku/yoshiki/02/xlsx/002.xlsx`（総平均法）/ `001.xlsx`（移動平均法）。`assets/nta-templates/` に同梱済みで、実行時の通信は無い

### フォルダの中にあるが git に載らないもの（フォルダ単位のバックアップが必要）

- `data/flr-tax.db`（+ `-wal` / `-shm`）: ローカル版のウォレット一覧とスキャンのキャッシュ
- `data/handover-backup/wallets.json`: 上記DBのウォレット一覧の控え（2026-11-05 時点で2件・ラベル付き）。**個人情報。共有・公開・コミット禁止**
- `node_modules/` と上記の生成物（`npm install` / `npm run build:static` で作り直せる）

> フォルダをコピーしてバックアップするときは、**サーバー(`npm start`)を止めてから**コピーする。SQLite は WAL モードのため、動作中は `.db` 単体では最新の内容が入っていない。
> 少なくとも `data/` は必ず含める（git では復元できない）。

### ブラウザの控え（任意・手動）

静的サイト版とローカル版のウォレット／他の所得／年始残高は、ブラウザの localStorage にしかない。
対象のページを開き、DevTools の Console で実行すると、前回の結果とキャッシュを除いた設定がクリップボードにコピーされる。

```js
copy(JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith('flrtax.') && !k.startsWith('flrtax.cache.') && k !== 'flrtax.settings.lastReport'))))
```

コピーした内容は `data/handover-backup/browser-localstorage.json` など **git管理外の場所**に保存する（`data/` は `.gitignore` 済み）。復元は、貼り付けた内容を `saved` として Console で:

```js
Object.entries(saved).forEach(([k, v]) => localStorage.setItem(k, v))
```

（スキャンのキャッシュは「集計する」で作り直せる。初回の全期間取得は1〜2分）

### 再開時の手順

1. フォルダで `git status` → **`git pull --ff-only`**（bot が毎週 `static/data/prices.json` をコミットしているので、作業前に必ず取り込む）
2. `node --version` が 22.5 以上であること。`node_modules/` が無い・壊れていれば `npm install`（`package-lock.json` どおりに入れるなら `npm ci`）
3. `npm run build:static`
4. `TEST_WALLET` を設定して `npm run verify:all`（設定方法は上の「コマンド」）。失敗したら下の「注意点」の外部依存を疑い、**もう一度実行**してから原因を調べる
5. 動作確認: `npm start`（3000）と `npm run serve:static`（4000）。`.claude/launch.json` に同じ起動設定がある
6. GitHub の Actions タブで `Deploy static site` が **有効・成功**であること。「無効」になっていたら Enable する。Pages の Source と Workflow permissions も確認
7. 変更するときは **`shared/` を編集 → `npm run build:static` → `npm run verify:all` → commit / push**。`main` への push で自動デプロイされる。反映後もブラウザは JS を最大10分キャッシュするので、確認は `Ctrl+Shift+R`

### 注意点

- **対象範囲**: 集計するのは「ウォレットが直接受け取った報酬」と「そのウォレットが払ったガス代」だけ。取引所での売買・送金・スワップは見ていない（画面にも明記済み）。ガス代は FLR で払うため計算書では「売却等」として扱い、報酬は受取時の時価で「購入等」として扱っている。取引所購入分や年始残高が絡む人は、計算書の第2欄や「年始残高」欄に手入力が必要
- **税制の年判定**（`shared/tax.js`）: 基礎控除の上乗せ特例は `year === 2025 || year === 2026` だけ。**2027年分以降は、毎年** 国税庁の速算表・基礎控除・住民税の扱いが変わっていないか確認する
- **国税庁様式の固定セル番地**（`shared/nta-workbook.js`）: 総平均法は `L3`/`U6`/23〜35行/`N41`/`N42`、移動平均法は `L3`/`U7`/`U13`/`Y13`/14〜40行などに直接書き込む。国税庁が様式を更新したらテンプレートを差し替えて番地を確認する
- **価格データ**は 2023-01-01 以降。それ以前は円換算できない（警告が出る）。ブラウザ版は同梱JSON＋CoinGecko＋frankfurter、ローカル版は Yahoo Finance。**Yahoo 側の仕様変更などで `build:prices` が失敗すると、週次更新だけでなく `main` への push 時のデプロイも失敗する**（`deploy.yml` はこの手順を push でも毎回実行し、失敗で `exit 1` するため）。公開中のサイトは直前の版のまま動き続けるが、新しい変更が反映されなくなる。そうなったら Actions のログで原因を確認し、`deploy.yml` の「価格データを更新」の手順に `continue-on-error: true` を付けるか、スケジュール実行のときだけ走らせる条件にして切り離す
- **差分取得のキャッシュ形式を変えたら** `shared/chain-core.js` の `CACHE_VERSION` を上げる（古いキャッシュを自動で捨てる）
- **取得の並列制御**（`GLOBAL_CONCURRENCY = 5`、`CHUNK = 1.5M`）は実測で決めた値。手元の Node では速くても本番のブラウザでは遅いことがあったので、変更するなら GitHub Pages の実機で時間を測る
- **Blockscout は一時的に504／HTMLを返すことがある**。アプリ本体はリトライと分割取得で吸収するが、`scripts/verify.js` の [3] は全範囲を1回だけ問い合わせるため、稀に一時失敗する → 再実行する
- **テスト用ウォレットはコードに埋め込まず、環境変数 `TEST_WALLET` で渡す**（`scripts/test-wallet.js`）。以前は第三者のアドレスを `verify.js` / `verify-incremental.js` に直書きしていたが（2026-08-18 に Flare Explorer の「最近の claim 一覧」から選んだ無関係の人のアドレス）、公開リポジトリに載せるべきでないため取り除いた。**過去のコミット履歴には残っている**（公開情報のアドレスなので履歴の書き換えはしていない）。未設定のとき、`verify.js` は実チェーンのログ復号だけをスキップし、`verify-incremental.js` は失敗して案内を出す。自分のウォレットを使う場合もコードやコミットには書かない
- 公開リポジトリへ push する前に、`git var GIT_AUTHOR_IDENT` で**作者メールが非公開用アドレス（`...@users.noreply.github.com`）になっているか**確認する。違っていたら `git config user.email "300148002+tmptmp1122@users.noreply.github.com"`（過去分は公開済みで、あとから消せない）
- `.gitignore` の `/data/` は**先頭の `/` が必須**（無いと `static/data/prices.json` まで除外され、Pages が動かなくなる）
- `git` で出る「LF will be replaced by CRLF」の警告は Windows の改行変換で無害
- GitHub Actions の公式アクション（checkout / setup-node 等）は Node.js 20 の非推奨警告が出ている。動作には影響しないが、いずれバージョンを上げる

### 機密情報の扱い

- このプロジェクトは **APIキー・トークン・パスワードを使っていない**（コード・設定・環境変数を確認済み。参照している環境変数は `PORT` と `TEST_WALLET` のみ）
- 今後キー類を扱うことになった場合は、環境変数か `.gitignore` 済みのファイルに置き、**コード・README・このファイルに書き写さない**
- `data/` 配下（DB・`handover-backup/`）と、Claude Code の会話履歴は個人情報を含む。共有・公開・コミットしない
