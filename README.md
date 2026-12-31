[English](README.en.md)

# Shocotte

**Shocotte**（読み: 書庫っと）は、LaravelとNext.jsで構成された、開発者向けの汎用CMSパッケージです。
導入先の環境へ設置し、要件に合わせてカスタマイズして使用します。

このREADMEは、Shocotteを設置・開発する方を対象にしています。本文では、関係者を次のように呼びます。

- **導入開発者:** Shocotteを設置し、環境設定やカスタマイズを行う方
- **サイト運用者:** 管理画面で記事、固定ページ、会員などを管理する方
- **訪問者:** 公開サイトを閲覧する方
- **AIクライアント:** MCPを通じてShocotteへ接続する外部ツール

操作手順と、設置・設定・改変の説明は公式マニュアルにあります。サイト運用者向けの操作マニュアルと、導入開発者向けの開発者ガイドです。

[https://manual.shocotte.jp/](https://manual.shocotte.jp/)

Shocotteは、次の要素で構成されています。

- **Core:** Laravel。認証、認可、業務ルール、データベース操作、APIを担当します
- **Web:** Next.js / React。公開サイト、管理画面、MCPの接続先を提供します
- **モジュール:** CMS基本機能へ、詳細な権限管理（`rbac`）や小規模EC（`ec`）を追加します
- **テーマ:** 公開サイトの外観を差し替えます

公開多言語はモジュールではなく、CMS基本機能に含まれます。

## Core・追加テーマの無料評価と商用ライセンス

[Core](https://github.com/shocotte-owner/shocotte) と[追加テーマ4種](https://github.com/shocotte-owner/shocotte-themes)は、それぞれの公式リポジトリで[評価ライセンス](EVALUATION-LICENSE.md)を同梱して公開した版に限り、非公開の環境で無料で評価・改変・テストできます。個人が自ら運営する非営利サイトの公開も無料です。販売サイトの会員登録や注文は不要です。[GitHub利用規約](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service#d-user-generated-content)に基づく閲覧やフォークは制限しません。

評価にはローカルAIを使えます。外部AIは、コードの学習利用と外部での再利用を防ぎ、アクセスを管理できる場合に利用できます。委託先への評価用コードの共有には事前の許可が必要です。

無償を含む受託案件、顧客への納品、事業利用、社内業務や非営利団体での実運用には、事前に[商用ライセンス](LICENSE.md)を購入してください。商用利用権を取得した対象版には評価中の改変を引き継げます。購入した個人または法人等の組織は、購入時の条件に従い複数の案件やサイトで利用できます。製品そのものを汎用CMSとして再販売・再配布することはできません。

商用ライセンスは、カード払いでは決済完了時、銀行振込では当社が着金を確認した時点で有効になります。Coreの商用ライセンスは、この時点からお客様都合による返品・返金・キャンセルをお受けできません。購入前に[特定商取引法に基づく表記](https://shocotte.jp/tokushoho)をご確認ください。

Coreの商用ライセンスには追加テーマの商用利用も含まれます。別売りのRBAC・ECモジュールは無料評価の対象外です。GitHubでの招待が必要なのは、購入したモジュールの非公開リポジトリだけです。ECにはCoreとRBACの商用ライセンスが必要です。[Coreの評価手順](https://manual.shocotte.jp/ja/evaluation/)と[商品・価格](https://shocotte.jp/shop)を参照してください。

## システム構成

```text
ブラウザ
  |
  v
Next.js（web）
  |- 公開サイト: web/src/app/(site)
  |- 管理画面:   web/src/app/(admin)
  |
  |- /api/* -----+
  |- /sanctum/*  |--> Laravel（core）--> MySQL
  `- /storage/* -+          |
                            `--> storage
```

訪問者とサイト運用者のブラウザは、Web（Next.js）へ接続します。Webは`/api`、`/sanctum`、
`/storage`へのリクエストをCore（Laravel）へ転送します。この構成により、公開サイトと管理画面を
同じオリジン（URLのスキーム、ホスト名、ポートが同じ状態）で提供し、
SanctumのCookie認証を共有します。

主なディレクトリは次のとおりです。

```text
core/
  app/Domain/                  CMS基本機能の業務ロジック
  app/Modules/                 モジュールのインストール先
  database/seeders/            初期データ・デモデータ

web/
  src/app/(site)/              公開サイト
  src/app/(admin)/             管理画面
  src/modules/                 Web側のモジュール画面・連携
  src/themes/                  公開サイトのテーマ
  scripts/theme-import/        HTMLからのテーマ取込

make/                          開発・検品コマンド
docker-compose.dev.yml         開発・検品用Docker Compose
```

## CMS基本機能

- 記事・固定ページ・カテゴリ・タグ
- TOPページ編集
- メディア管理
- フォーム
- 会員、会員ログイン、規約同意
- サイト設定、SEO、ナビゲーション
- 操作履歴、ダッシュボード
- 公開多言語
- テーマ選択・HTMLからのテーマ取込
- サイト初期化

## 権限とモジュール

CMS基本には、次の初期ロールがあります。


| ロール             | 範囲         | 管理画面 |
| --------------- | ---------- | ---- |
| 管理者（admin）      | すべての操作     | 利用可  |
| 編集者（editor）     | 記事周辺の操作    | 利用可  |
| カスタマー（customer） | 公開サイトの会員機能 | 利用不可 |


詳細なロール・権限管理は`rbac`モジュール、小規模ECは`ec`モジュールで追加します。
`ec`を使用するには、先に`rbac`をインストールして有効にする必要があります。

モジュールの導入は、サイト運用者が管理画面の「モジュール管理」で行います。

1. 購入したモジュールzipをアップロードします
2. モジュールをインストールします
3. モジュールを有効にします

通常の`migrate --seed`だけでは、`rbac`と`ec`はインストールも有効化もされません。
`ec`を有効にすると、公開サイトの`/shop`と管理画面の`/{管理パス}/ec`を利用できます。
無効なモジュールの画面とAPIは404を返します。

## 必要環境

- Docker Engine
- Docker Compose v2
- Make

この章以降の開発手順は、Dockerを使用する前提です。PHP、Composer、Node.js、npmを
開発用ホストへ直接インストールする必要はありません。Composer、npm、Artisanは、
原則としてDockerコンテナ内で実行します。

本番でDockerイメージを使用しない場合は、PHP 8.5.14以上の8.5系とNode.js 26系（動作確認版は26.15.1）を使用してください。

## 開発環境の初回セットアップ

`docker-compose.dev.yml`は開発・検品専用です。本番デプロイ用の構成ではありません。

DBとアップロードメディアのvolumeは、Composeがプロジェクトごとに作ります。`docker volume create`は不要です。既定のプロジェクト名は、このリポジトリを置いたディレクトリの名前です。volume名は`{プロジェクト名}_mysql-data`と`{プロジェクト名}_media-data`になります。

### 1. 同じ開発環境で複数shocotteを立ち上げる場合

`make/config.local.mk.example`を`make/config.local.mk`としてコピーし、Composeプロジェクト名とホスト側ポートを書きます。このファイルはgitignoreです。

```make
COMPOSE_PROJECT_NAME=customer-a
WEB_PORT=3010
CORE_PORT=8010
DB_PORT=3317
MAILPIT_SMTP_PORT=1026
MAILPIT_UI_PORT=8026
```

`NEXT_PUBLIC_SITE_URL`と`SHOCOTTE_FRONT_URL`は、未指定なら`http://127.0.0.1:{WEB_PORT}`です。`make down`は指定したComposeプロジェクトのコンテナだけを止めます。`make reset-local CONFIRM=1`は指定したComposeプロジェクトのDBとメディアだけを初期化します。

### 2. 環境ファイル、依存関係、OAuth鍵を準備

```bash
make setup
```

`make setup`は、環境ファイル、依存関係、OAuth鍵、`APP_KEY`が無いときだけそれらを作ります。そのあと、未適用のmigrationを適用し、`DatabaseSeeder`を実行します。

- ルート`.env`を`.env.example`から作成
- `core/.env`、`core/.env.testing`、`core/.env.e2e`を各exampleから作成
- `web/.env.local`を`web/.env.example`から作成
- DBコンテナを起動し、接続できるまで待つ
- `core/vendor`が無ければ、Coreコンテナで`composer install`
- `web/node_modules`が無ければ、Webコンテナで`npm install`
- 実在するテーマからテーマregistryを再生成し、テーマを検証
- Laravelのstorage linkが無ければ作成
- PassportのOAuth鍵が無ければ作成
- `core/.env`の`APP_KEY`が空なら生成
- `php artisan migrate --seed`

2回目以降も`DatabaseSeeder`は実行されます。初期管理者のメールアドレス、表示名、パスワードは、その時点の`core/.env`の`SHOCOTTE_INIT_ADMIN_*`で更新されます。環境ファイル、依存関係、OAuth鍵、`APP_KEY`は置き換えません。

### 3. コンテナを起動

```bash
make dev-d
```

起動するサービス:

- MySQL 8.4
- Laravel Core
- Next.js Web
- Mailpit

これで初回セットアップは完了です。2回目以降の起動は`make dev`または`make dev-d`です。

## 開発用URL


| 用途       | URL                                                                            |
| -------- | ------------------------------------------------------------------------------ |
| 公開サイト    | [http://127.0.0.1:3000](http://127.0.0.1:3000)                                 |
| 管理ログイン   | [http://127.0.0.1:3000/admin/login](http://127.0.0.1:3000/admin/login)         |
| 管理画面     | [http://127.0.0.1:3000/admin/dashboard](http://127.0.0.1:3000/admin/dashboard) |
| Core API | [http://127.0.0.1:8000/api](http://127.0.0.1:8000/api)                         |
| Mailpit  | [http://127.0.0.1:8025](http://127.0.0.1:8025)                                 |


ブラウザからは、`localhost:3000`ではなく**`127.0.0.1:3000`**へアクセスしてください。
同じ作業中に両方のホスト名を混在させると、Cookieが別のサイトのものとして扱われ、
ログイン後の遷移に失敗することがあります。上のURLは既定ポートです。`make/config.local.mk`で`WEB_PORT`、`CORE_PORT`、`MAILPIT_UI_PORT`を変えた場合は、そのポートを使います。

`migrate --seed`で作成される開発用アカウントは次のとおりです。


| ロール   | メールアドレス                | パスワード       |
| ----- | ---------------------- | ----------- |
| 管理者   | `admin@example.com`    | `password`  |
| 編集者   | `editor@example.com`   | `password`  |
| カスタマー | `customer@example.com` | `password1` |


管理者のメールアドレス、パスワード、表示名は、初期化前に`core/.env`の
`SHOCOTTE_INIT_ADMIN_*`で変更できます。本番では、例示された認証情報を使用しないでください。

## 環境ファイル

環境ファイルは、その値を読むプログラムごとに分かれています。


| ファイル                | 読み手            | 主な用途              |
| ------------------- | -------------- | ----------------- |
| ルート`.env`           | Docker Compose | CoreとWebへ同じ値を渡す設定 |
| `core/.env`         | Core（Laravel）  | DB、メール、認証、初期管理者など |
| `web/.env.local`    | Web（Next.js）   | 公開サイトURLなど        |
| `core/.env.testing` | PHPUnit        | 自動テスト専用           |
| `core/.env.e2e`     | CoreのE2E環境     | Playwright E2E専用  |


設定値を追加・変更するときは、「どのプログラムが読む値か」を確認して配置してください。
たとえばDBやメールは`core/.env`、公開サイトのURLは`web/.env.local`へ置きます。
CoreとWebの両方が同じ値を必要とする場合だけ、ルート`.env`からDocker Compose経由で渡します。

### 管理画面パス

管理画面のURLに使用する先頭部分は、`SHOCOTTE_ADMIN_PATH`で変更できます。
CoreとWebの両方が参照するため、ルート`.env`に設定します。

```dotenv
SHOCOTTE_ADMIN_PATH=admin
```

たとえば`admin123`へ変更すると、管理ログインのURLは`/admin123/login`になります。
変更後は、CoreとWebのコンテナを起動し直します。

```bash
make dev-d
```

- 変更前の管理画面パスは404を返します。新しいパスへはリダイレクトしません
- Laravel APIの`/api/admin/*`は変更されません
- `SHOCOTTE_ADMIN_PATH`は管理画面から変更できません
- `robots.txt`は`/member`と`/shop/receipts`を拒否し、管理画面パスは掲載しません

E2Eでは、`SHOCOTTE_ADMIN_PATH`をテスト実行中だけ上書きし、終了後にルート`.env`の値へ戻します。

### 管理画面に表示する製品名

ログイン画面のサブタイトルと、管理画面のメニュー上部に表示する製品名は、`core/.env`の`SHOCOTTE_ADMIN_BRAND_NAME`で変更できます。未設定のときは`Shocotte CMS`を表示します。

```dotenv
SHOCOTTE_ADMIN_BRAND_NAME="Example CMS"
```

この例では、ログイン画面のサブタイトルが「Example CMS 管理画面」になります。管理画面からは変更できません。設定キャッシュを使っている場合は、変更後に`php artisan config:clear`を実行します。

### 管理画面の二段階認証

初期状態は OFF です。スーパーユーザが「サイト設定 → サイト情報」で ON/OFF と、サイト全体の方式（認証アプリ / メール）を選びます。設定変更にはサイト設定の管理権限と本人の再認証が必要です。一般の管理ユーザーは全体設定を変更できません。

- **認証アプリ（TOTP）:** 初回は登録メールの受信確認後に QR または手入力用の鍵を登録します。アプリの確認コードとリカバリーコードの保存確認までログインは完了しません
- **メール:** 登録メールへ届く確認コードを使用します。初回・復旧時は本人用リカバリーコードの保存確認も必要です
- 本人用の再登録・受信確認・コード再発行は管理メニューの「セキュリティ」から行います。ユーザー管理権限は不要です
- アプリやメールを利用できない場合は、保管したリカバリーコードを使用します。それも使えない場合、スーパーユーザが本人確認後に管理ユーザー編集からリセットします。復旧コードは一度だけ表示され、30分有効です。通知メールには含まれないため、本人確認した連絡経路で渡してください
- パスワード・メール・ログイン停止の変更、削除、他者リセットでは対象のセッション・remember・PAT・MCP OAuth grant / token を失効させます。二段階認証のリセットはログイン停止を解除しません

導入時は、Core の `MAIL_*` と差出人を設定し、登録メールへの実配送を確認してください。TOTP の初回登録にもメールを使用します。Core と端末の時刻を同期し、HTTPS と Sanctum の Cookie 設定を確認してください。暗号化済みの秘密鍵を復号するため、`APP_KEY` を安全に保管・バックアップし、再生成して復旧しようとしないでください。

期限切れ認証要求は Laravel の `shocotte:admin-two-factor-prune` が毎時削除します。本番では Laravel のスケジューラー（`php artisan schedule:run` を毎分実行する cron、または同等の常駐運用）を有効にしてください。

OAuth で連携する場合も追加認証の完了後だけ同意画面へ進みます。認証中に接続の有効期限が切れた場合は、連携元のアプリケーションから接続をやり直してください。

#### スーパーユーザ本人が追加認証できない場合

導入開発者がサーバーで `core/.env` を変更します。

```dotenv
SHOCOTTE_SUPERUSER_TWO_FACTOR_DISABLED=true
```

1. 設定キャッシュを利用する本番では Core の `php artisan config:cache`、開発環境では `php artisan config:clear` を実行し、常駐するアプリケーションやワーカーにも変更を反映します。複数インスタンスではすべて同じ値にします
2. スーパーユーザ本人のメールアドレスと正しいパスワードでログインします。他の管理ユーザーの二段階認証は引き続き必要です
3. 「セキュリティ」で認証アプリを再登録するか、登録メールを受信可能にします。方式を変更する場合は「サイト設定 → サイト情報」で新しい方式の確認を完了します
4. 値を `false` に戻し、同じ設定反映を行います
5. 再ログインし、選択された二段階認証を完了できることを確認します

この設定はパスワード認証・ログイン停止・権限を迂回しません。パスワードも失念した場合は、導入開発者が対象本人だけのパスワードを再設定します。復旧目的でサイト初期化、`make setup`、Seeder の再実行を行わないでください。

操作手順は[管理画面のセキュリティ](https://manual.shocotte.jp/ja/admin/security/)を参照してください。

## 日常的な開発コマンド

次のコマンドは、リポジトリのルートディレクトリで実行します。

```bash
make help                          # 利用可能なコマンド一覧
make dev                           # フォアグラウンドで起動
make dev-d                         # バックグラウンドで起動
make down                          # コンテナを停止
make shell SERVICE=core            # Coreコンテナのshell
make shell SERVICE=web             # Webコンテナのshell
make mysql                         # MySQL CLI
make reset-local CONFIRM=1         # 開発DB・テーマ・メディア等を完全初期化
```

管理画面からアップロードしたメディアと開発用データベースはDocker volumeへ保存されるため、
`make down`では消えません。`make reset-local CONFIRM=1`は、メディアと開発用データベースを初期化する
破壊的なコマンドです。

テーマごとのデモデータを投入する場合は、対応するコマンドを実行します。

```bash
make seed-demo-default
make seed-demo-journal
```

## ホストのSQLクライアントから接続

DBeaver、TablePlus、HeidiSQLなど、Docker外のSQLクライアントから開発用MySQLへ
接続する場合は、次の値を使用します。


| 項目     | 値           |
| ------ | ----------- |
| ホスト    | `127.0.0.1` |
| ポート    | `3307`      |
| データベース | `shocotte`  |
| ユーザー   | `shocotte`  |
| パスワード  | `secret`    |


`core/.env`の`DB_HOST=db`にある`db`は、Docker内から接続するときのサービス名です。
Docker外のSQLクライアントでは使用しません。

標準の開発環境はMySQL 8.4です。DB接続定義は`mysql`と`mariadb`を用意しています。
導入環境でMariaDBを使う場合は、`core/.env`の`DB_CONNECTION=mariadb`と接続先を設定します。

## 品質検査とテスト

次のコマンドは、開発用コンテナを起動した状態で、導入開発者が実行します。
各コマンドが専用の環境を使用するため、`APP_ENV`を手動で変更する必要はありません。

```bash
make check       # Pint/PHPStan/PHPCS/PHPMD + Prettier/tsc/ESLint/Web unit
make test        # PHPUnit Unit/Feature + Next.js production build
make test-e2e    # Playwrightによるブラウザ操作
```


| コマンド            | Core環境  | DB                                   |
| --------------- | ------- | ------------------------------------ |
| `make dev-d`    | local   | 開発MySQL                            |
| `make test`     | testing | SQLite `:memory:`                    |
| `make test-e2e` | e2e     | SQLite `storage/e2e/database.sqlite` |


`make test-e2e`は、専用のSQLiteと`storage/e2e/`を毎回初期化します。開発用MySQLと
通常の`storage/app/`は変更しません。終了時には、CoreとWebを通常の開発設定へ戻します。
E2Eを実行するときは、個別の補助コマンドではなく`make test-e2e`を使用してください。

## テーマ

テーマは、公開サイトのURLやコンテンツのデータ構造を変えずに、外観を差し替える仕組みです。
製品には`default`と`journal`が同梱されており、サイト運用者が管理画面から選択できます。

新しいテーマを制作する場合、AIクライアントはテーマMCPから部品カタログ、制作条件、
検査ルールを取得できます。AIクライアントが作成する成果物は、部品HTML、
`theme.import.meta.json`、必要なメディアです。サイト運用者は、作成されたテーマ一式を
管理画面から取り込みます。

取り込み後は、ShocotteがReactテーマへの変換、テーマ一覧の再生成、メディアの登録、
Next.jsへの反映を行います。サイト運用者がサーバー上で変換コマンドやビルドコマンドを
実行する必要はありません。

導入開発者は、この処理を実行できる本番環境を用意してください。具体的には、Coreから
書き込み可能なWebソース、Node.js、同梱のテーマ取込スクリプト、ビルドと再起動の手段が必要です。
`.next`だけを配置した環境では、管理画面から追加テーマを反映できません。

## MCP

MCPは、対応するAIクライアントからStreamable HTTPでShocotteの機能を利用するための接続方式です。
Shocotteは、用途を分けた2つのMCPを提供します。

| MCP | 接続先 | AIクライアントができること |
| --- | --- | --- |
| テーマMCP | `/mcp/theme` | 登録済みテーマの一覧、制作準備の確認、変換用カタログと制作条件の取得、テーマ部品HTMLの検査（4ツール・読み取り用途） |
| コンテンツMCP | `/mcp/content` | 記事・固定ページの取得、一覧、作成、更新（8ツール・削除なし） |

MCPの接続先はWebが提供します。たとえば公開サイトが`https://example.com`の場合、
コンテンツMCPの接続先は`https://example.com/mcp/content`です。

### AIクライアントから接続する

MCPの認証には、OAuth 2.1 Authorization Code + PKCEを使用します。OAuthの認可サーバーは
ShocotteのCoreに含まれているため、GoogleやGitHubなどでOAuthアプリを作成する必要はありません。
サイト運用者へ固定のBearer tokenやPATを渡す必要もありません。

ここでいう「OAuthクライアント」とは、MCPへ接続するAIクライアントの名前、client ID、
認証後の戻り先URLをShocotteへ登録したものです。`make setup`で作成するOAuth鍵は、
Shocotteがトークンへ署名するための鍵であり、AIクライアントへ入力するclient IDとは別物です。

掲載するAIクライアント（Cursor、Claude Code、Codex、VS Code / Copilot）用の
OAuthクライアントは、`DatabaseSeeder`から呼ばれる`McpOAuthClientSeeder`がCoreへ登録します。
`php artisan migrate`だけでは登録されないため、新規環境では`migrate --seed`を実行するか、
初回構築時に`php artisan db:seed --class='Database\Seeders\McpOAuthClientSeeder' --force`を実行します。
導入開発者がOAuthクライアントを別途作成する必要はありません。
管理画面の「サイト設定 → MCP」に表示される接続例を使用するか、次の2点を
サイト運用者へ渡してください。

1. MCPの接続先URL
2. 使うAIクライアント用のpublic client ID（秘密情報を含まないクライアント識別子）

| AIクライアント | 製品既定のpublic client ID |
| --- | --- |
| Cursor | `01996ab8-8e2f-7e30-9c48-6f67f0b603c1` |
| Claude Code | `1cfd97c7-0dab-41b0-a8f3-7519a1e1257f` |
| Codex | `cad52ec0-8098-456a-a6dd-cba75a5a22fc` |
| VS Code / Copilot | `862d6048-0bee-4c92-a56e-bf177b07225b` |

製品既定では、これらは秘密情報ではなく、すべてのShocotte設置で共通する識別子です。
アクセストークン、更新トークン、利用者の同意と接続情報は、設置ごとのCoreへ別々に保存されます。

上記4つのAIクライアントは、2026年10月4日時点の開発環境で、OAuthログイン、
同意画面のクライアント名、ツールの取得、切断と再接続、サーバー側で接続を取り消した後の拒否まで確認済みです。
これ以外のAIクライアントは、初期登録の対象外です。OAuthの戻り先URLや設定形式を
各製品の公式資料で調べ、必要ならCoreへpublic clientを追加したうえで、
導入側で接続試験を行ってください。現在、この追加登録を行う管理画面や標準コマンドはありません。

接続名はサイトのホスト名から作ります（例：`example.com` → `example-com-theme`）。複数のサイトを同じAIクライアントに登録しても名前が衝突しません。管理画面の「MCP」設定には、そのサイトの接続名が入った例が出ます。

サイト運用者は、この2点をAIクライアントへ登録し、画面の案内に従ってShocotteへ
ログインして利用を許可します。別製品のclient IDを使い回さないでください。

Cursorでは、プロジェクトの`.cursor/mcp.json`またはユーザー共通の`~/.cursor/mcp.json`へ
登録できます。

```json
{
  "mcpServers": {
    "example-com-theme": {
      "url": "https://example.com/mcp/theme",
      "auth": {
        "CLIENT_ID": "01996ab8-8e2f-7e30-9c48-6f67f0b603c1"
      }
    },
    "example-com-content": {
      "url": "https://example.com/mcp/content",
      "auth": {
        "CLIENT_ID": "01996ab8-8e2f-7e30-9c48-6f67f0b603c1"
      }
    }
  }
}
```

Claude CodeとCodexはCLIで登録し、OAuthログインを行います（管理画面の接続例と同じ形式です）。

```bash
claude mcp add --transport http --client-id 1cfd97c7-0dab-41b0-a8f3-7519a1e1257f --callback-port 8787 example-com-theme https://example.com/mcp/theme
claude mcp add --transport http --client-id 1cfd97c7-0dab-41b0-a8f3-7519a1e1257f --callback-port 8787 example-com-content https://example.com/mcp/content
claude mcp login example-com-theme
claude mcp login example-com-content

codex mcp add example-com-theme --url https://example.com/mcp/theme --oauth-client-id cad52ec0-8098-456a-a6dd-cba75a5a22fc
codex mcp add example-com-content --url https://example.com/mcp/content --oauth-client-id cad52ec0-8098-456a-a6dd-cba75a5a22fc
codex mcp login example-com-theme
codex mcp login example-com-content
```

VS Code / Copilotは、ワークスペースの`.vscode/mcp.json`へ登録します。

```json
{
  "servers": {
    "example-com-theme": {
      "type": "http",
      "url": "https://example.com/mcp/theme",
      "oauth": {
        "clientId": "862d6048-0bee-4c92-a56e-bf177b07225b"
      }
    },
    "example-com-content": {
      "type": "http",
      "url": "https://example.com/mcp/content",
      "oauth": {
        "clientId": "862d6048-0bee-4c92-a56e-bf177b07225b"
      }
    }
  }
}
```

`https://example.com`は、設置したShocotteの公開サイトURLへ置き換えてください。
各製品の詳しい登録方法は、次の公式資料を参照してください。

- [Cursor MCP](https://cursor.com/docs/mcp)
- [Claude Code MCP](https://code.claude.com/docs/en/mcp)
- [Codex MCP](https://developers.openai.com/codex/mcp)
- [VS Code MCP](https://code.visualstudio.com/docs/copilot/reference/mcp-configuration)

OAuthを使用したMCP認証の技術仕様は、
[MCP公式のAuthorization仕様](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)
を参照してください。

### OAuthで許可する操作

MCPのOAuth認証では、AIクライアントへ許可する操作範囲をスコープとして扱います。
環境変数で許可するのではなく、サイト運用者がAIクライアントから接続するときに、
Shocotteのログイン画面と同意画面で確認します。

| 対象MCP | スコープ | 許可する操作 |
| --- | --- | --- |
| テーマ | `mcp:theme:read` | テーマ制作に必要な情報の読み取り |
| コンテンツ | `mcp:content:read` | 記事・固定ページの読み取り |
| コンテンツ | `mcp:content:write` | 記事・固定ページの作成と更新 |
| コンテンツ | `mcp:content:publish` | 公開中コンテンツの変更と、公開状態への更新 |

テーマMCPへコンテンツ用スコープを付与することはできません。認可時には、
接続先のMCPで使用できないスコープが要求から除外されます。

接続時の流れは次のとおりです。

1. AIクライアントがShocotteへ認証を要求します
2. 未ログインの場合、サイト運用者がShocotteのアカウントでログインします
3. 同意画面に、AIクライアント名、接続先のMCP、要求されている操作が表示されます
4. サイト運用者が許可または拒否します
5. 許可した場合だけ、AIクライアントへ有効期限付きのアクセストークンが発行されます

スコープだけで操作が確定するわけではありません。Shocotteはリクエストのたびに、
利用者が現在も利用可能か、現在のロールに必要な権限があるか、接続が取り消されていないかを確認します。
通常の切断はAIクライアント側で行います。事故対応などでサーバー側の接続も無効にする場合は、
導入開発者がCoreの`POST /oauth/revoke`へ対象の`token`と、そのAIクライアント用の
`client_id`を送信するか、Core上で対象grantを失効します。同じgrantのアクセストークンと
更新トークンがまとめて無効になります。現在、grantを一覧表示または取り消す管理画面はありません。

### 開発環境で使用する

`make dev`または`make dev-d`で起動すると、テーマMCPとコンテンツMCPの両方が有効になります。
既定の接続先は次のとおりです。

- テーマMCP: `http://127.0.0.1:3000/mcp/theme`
- コンテンツMCP: `http://127.0.0.1:3000/mcp/content`

ローカルの公開サイトURLを変更する場合は、起動時に値を渡します。

```bash
NEXT_PUBLIC_SITE_URL=http://example.test:3000 make dev-d
```

### 本番環境で有効にする

導入開発者は、コンテナ基盤からWebコンテナへ、Coreの接続先、公開サイトURL、
使用するMCP、OAuth入口用の秘密を設定します。これらのMCP設定は`web/.env.local`には書きません。
OAuth入口用の秘密キーには、テーマ用とコンテンツ用で異なる十分に長いランダム値を使用してください。

```dotenv
CORE_ORIGIN=http://core:8000
NEXT_PUBLIC_SITE_URL=https://example.com

SHOCOTTE_THEME_MCP_ENABLED=1
SHOCOTTE_THEME_MCP_OAUTH_ENTRY_SECRET=<テーマMCP用の秘密キー>
# 接続元IPを固定できる場合
# SHOCOTTE_THEME_MCP_ALLOWED_IPS=203.0.113.10
# ブラウザ上のウェブアプリから接続させる場合
# SHOCOTTE_THEME_MCP_ALLOWED_ORIGINS=https://ai-client.example.com

SHOCOTTE_CONTENT_MCP_ENABLED=1
SHOCOTTE_CONTENT_MCP_OAUTH_ENTRY_SECRET=<コンテンツMCP用の秘密キー>
# 接続元IPを固定できる場合
# SHOCOTTE_CONTENT_MCP_ALLOWED_IPS=203.0.113.10
# ブラウザ上のウェブアプリから接続させる場合
# SHOCOTTE_CONTENT_MCP_ALLOWED_ORIGINS=https://ai-client.example.com
```

AIクライアントの接続元IPを固定できる場合は、OAuthに加える防御として
`SHOCOTTE_*_MCP_ALLOWED_IPS`の設定を推奨します。接続元IPが変わる環境では、
許可リストから外れるとMCPへ接続できないため、運用に合わせて判断してください。

`SHOCOTTE_*_MCP_ALLOWED_ORIGINS`は、ブラウザ上のウェブアプリから直接MCPへ
接続させる場合に設定します。デスクトップAIクライアントは通常`Origin`ヘッダーを送らないため、
その運用では`SHOCOTTE_*_MCP_ALLOWED_ORIGINS`を設定する必要はありません。

IP制限とOrigin検査の有無にかかわらず、MCPの利用にはOAuth認証が必要です。

### 記事・固定ページを公開状態にする

コンテンツMCPへ接続できることと、記事・固定ページを訪問者へ公開できることは別です。
AIクライアントが記事・固定ページを公開状態で作成・更新するには、次の3条件をすべて満たす必要があります。

1. サイト運用者が、管理画面の「サイト設定 → MCP」で「外部ツールからの公開を許可する」を有効にしている
2. OAuthで許可した操作範囲（スコープ）に`mcp:content:publish`が含まれている
3. Shocotteへログインした利用者に、記事・固定ページを公開する権限がある

管理画面の許可は初期状態で無効です。無効な場合、AIクライアントは下書きの作成と更新まで行えます。

## 本番デプロイの要点

本番では、CoreとWebをDockerイメージとしてビルドし、コンテナ基盤へデプロイする構成を推奨します。   
AWSを使用する場合は、ECRでイメージを管理し、ECS（Fargateを含む）へデプロイできます。

- 訪問者とサイト運用者の接続先をWebとし、`/api`、`/sanctum`、`/storage`をCoreへ転送してください
- `/storage`をリバースプロキシから直接配信せず、Coreの公開範囲判定を通してください
- `APP_KEY`、DB認証情報、初期管理者情報、OAuth鍵を本番用に設定してください
- HTTPSを使用し、`SESSION_SECURE_COOKIE=true`を設定してください
- メールのAPIキーやSMTP認証情報は、管理画面ではなくCoreの環境変数へ設定してください
- デプロイ工程でDB migrationと必要なseederを実行してください
- 管理画面からテーマを取り込む場合は、Webソース、Node.js、ビルド・再起動手段を用意してください

標準構成では、外部からWebだけへ接続させ、WebとCoreを同じオリジンとして扱います。
CoreにもWebとは異なるURLを割り当てて外部公開する構成は、サブドメイン分割を含めて
実環境では未検証です。この構成を採用する場合は、
`SESSION_DOMAIN`、`SANCTUM_STATEFUL_DOMAINS`、`SHOCOTTE_FRONT_URL`、CORSを設定し、
Cookie、CSRF、リバースプロキシ、ログイン後の遷移を実際のブラウザで検証してください。

WebとCoreで登録ドメインが異なる場合（例: `example.com`と`example.net`）は、
SanctumのCookie認証を標準対応としていません。この場合は、Bearer token認証などの
追加実装が必要です。

## 技術スタック

- **Core:** Laravel 13、PHP 8.5.14以上の8.5系、Sanctum、Passport、MySQL 8.4
- **Web:** Next.js 16.5、React 19、TypeScript 6.0、Tailwind CSS v4、Node.js 26.15.1
- **E2E:** Playwright
- **日付処理:** LaravelはCarbon、Next.jsはdate-fns
