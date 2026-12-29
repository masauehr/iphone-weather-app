# 技術マニュアル — 衛星・レーダー・キキクル App

[← README.md に戻る](README.md)

---

## 目次

1. [アプリ概要・アーキテクチャ全体像](#1-アプリ概要アーキテクチャ全体像)
2. [使用言語と開発環境](#2-使用言語と開発環境)
3. [iPhone版の使い方と開発手法](#3-iphone版の使い方と開発手法)
4. [Apple（App Store）へのデプロイ手順](#4-appleapp-storeへのデプロイ手順)
5. [Web版の技術実装](#5-web版の技術実装)
6. [Web版を他のWebサーバーへ移植する方法](#6-web版を他のwebサーバーへ移植する方法)
7. [iPhone版→Web版の変換の仕組み](#7-iphone版web版の変換の仕組み)
8. [レーダービューアの技術詳細](#8-レーダービューアの技術詳細)
9. [天気予報画面の技術詳細](#9-天気予報画面の技術詳細)
10. [キキクルビューアの技術詳細](#10-キキクルビューアの技術詳細)
11. [JMA API 構造メモ](#11-jma-api-構造メモ)
12. [GitHub Pages デプロイ手順](#12-github-pages-デプロイ手順)
13. [改修履歴](#13-改修履歴)

---

## 1. アプリ概要・アーキテクチャ全体像

本アプリは**1つのコードベースからiPhone・Android・Webブラウザの3プラットフォームに同時対応**する設計になっている。これを実現しているのが Expo（React Native の開発フレームワーク）。

```
ソースコード（TypeScript + JSX）
        │
        ├─── Expo Build（iOS向け）
        │       └─→ ネイティブアプリ（.ipa）→ App Store
        │
        ├─── Expo Build（Android向け）
        │       └─→ ネイティブアプリ（.apk/.aab）→ Google Play
        │
        └─── Expo Export（Web向け）
                └─→ 静的HTML/CSS/JS → GitHub Pages 等
```

ただしレーダー画面だけは、地図操作に Leaflet（ブラウザ専用ライブラリ）を使うため、
プラットフォームごとに異なるラッパーを用意している。

```
radarHtml.ts（Leaflet HTML・純粋なJavaScript）
        │
        ├─── radar.native.tsx → WebView でHTML文字列を読み込む（iPhone/Android）
        └─── radar.tsx        → <iframe> でHTML文字列を読み込む（Web）
```

---

## 2. 使用言語と開発環境

### 開発言語

| 言語 | 用途 |
|------|------|
| **TypeScript** | アプリ本体（画面コンポーネント・ロジック全般） |
| **JavaScript（Vanilla JS）** | radarHtml.ts の中身（Leafletビューア内部） |
| **JSX / TSX** | UIコンポーネントの記述形式（TypeScript + HTML風の構文） |

TypeScriptはJavaScriptの「型付きスーパーセット」。コンパイル時に型チェックを行い、実行時には通常のJavaScriptに変換される。IDEの補完・エラー検出が強力になる。

### フレームワーク・ライブラリ

| パッケージ | バージョン | 用途 |
|-----------|-----------|------|
| React | 19.1.0 | UIコンポーネントの仮想DOM管理 |
| React Native | 0.81.5 | ネイティブUIへのブリッジ |
| Expo | ~54.0.33 | React Nativeのビルド・実行環境 |
| expo-router | ~6.0.23 | ファイルベースルーティング |
| react-native-web | ~0.21.0 | React NativeコンポーネントをHTML/CSSに変換 |
| react-native-webview | ^13.16.1 | iPhone内でWebページ（HTML）を表示 |
| @react-native-async-storage | 2.2.0 | キーバリュー永続化ストレージ |
| Leaflet | 1.9.4 | インタラクティブマップ（ブラウザ内） |

### 開発環境（必須）

| ツール | 役割 |
|--------|------|
| Node.js（v18以上推奨） | JavaScriptランタイム・npmの実行 |
| npm | パッケージ管理 |
| Expo CLI（`npx expo`） | 開発サーバー起動・ビルド |
| Xcode（Mac必須） | iOSシミュレータ・本番ビルド |
| TypeScript（devDependency） | 型チェック・コンパイル |
| VS Code / Cursor 等 | コードエディタ（任意） |

### 開発機要件

- **Mac必須**（Xcodeが必要なため。iOS開発はWindowsでは不可）
- Xcode 16以上（Expo SDK 54時点の要件。SDK 58の要件は公式ドキュメントで要確認）
- iOS実機テストは Expo Go アプリ（無料）で可能
- App Store配布には Apple Developer Program（年$99）が必要

---

## 3. iPhone版の使い方と開発手法

### 3-1. 初期セットアップ

```bash
# リポジトリをクローン
git clone https://github.com/masauehr/iphone-weather-app.git
cd iphone-weather-app

# 依存パッケージをインストール
npm install
```

### 3-2. 実機確認（Expo Go）

```bash
npx expo start
```

起動後の選択肢:
- `i` → iOSシミュレータで起動（Xcode必須）
- `w` → Webブラウザで起動
- `s` → Expo Goモードに切替（実機接続）

Expo Goアプリ（iPhoneにインストール済み）の「Projects」タブにプロジェクトが自動表示される。MacとiPhoneが**同じWi-Fiネットワーク**に接続していること。

### 3-3. 開発時のホットリロード

ファイルを保存すると自動的にiPhone側が更新される（**Fast Refresh**）。
レイアウト・スタイル・ロジック変更は即座に反映されるが、ネイティブモジュールの追加（`npm install` を伴う変更）は再起動が必要。

```bash
# キャッシュクリア再起動（変更が反映されない場合）
npx expo start --clear
```

### 3-4. コンポーネント構造

```
app/
├── _layout.tsx           # アプリ全体のルートレイアウト（テーマ・フォント読込）
└── (tabs)/
    ├── _layout.tsx       # タブバーの設定（アイコン・ラベル・色）
    ├── index.tsx         # 天気予報タブ（メイン画面）
    ├── radar.tsx         # レーダータブ（Web版）
    ├── radar.native.tsx  # レーダータブ（iPhone版）
    └── explore.tsx       # 未使用タブ（デフォルトのまま）
```

### 3-5. プラットフォーム分岐の仕組み

expo-routerは `.native.tsx` 拡張子を自動判別する:
- `radar.native.tsx` → iOS / Android でのみ使用
- `radar.tsx` → Web版でのみ使用（`.native` がないため）

これにより、iPhone向けには `react-native-webview`（WebView）、Web向けには `<iframe>` を使い分けている。

```typescript
// radar.native.tsx（iPhone版）
import WebView from 'react-native-webview';
<WebView source={{ html: radarHtml }} javaScriptEnabled domStorageEnabled />

// radar.tsx（Web版）
<iframe srcDoc={radarHtml} sandbox="allow-scripts allow-same-origin" />
```

### 3-6. スタイリングの方法

React Nativeは `StyleSheet.create()` でスタイルを定義する。CSSではなくJavaScriptオブジェクト形式。

```typescript
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  button: {
    padding: 12,
    borderRadius: 8,
    color: '#000000',  // iOSで色が見えなくなる問題を防ぐため明示
  },
});
```

### 3-7. iPhone固有の注意点

| 問題 | 原因 | 対処 |
|------|------|------|
| テキスト色が見えない | iOSのデフォルトカラーが黒になる場合 | `color: '#000000'` を明示 |
| 横スクロールがクリップされる | iOSの `ScrollView` 挙動 | `View + flexWrap` を使用 |
| WebView内でメモリ超過→黒画面 | iOSのWKWebKitのメモリ制限 | Leafletのレイヤー数を12枚固定に制限 |
| セーフエリア | ノッチ・ホームインジケーターとの干渉 | `useSafeAreaInsets()` でpadding調整 |

---

## 4. Apple（App Store）へのデプロイ手順

現在はExpo Go（開発配布）のみ対応。App Store正式公開には以下の手順が必要。

### 4-1. 必要な準備

| 項目 | 詳細 |
|------|------|
| Apple Developer Program | 年額$99（約15,000円）の登録が必要 |
| Xcode | 最新版（Mac App Storeで無料配布） |
| Bundle Identifier | `com.{あなたのドメイン}.weather-forecast` の形式で決める |
| アプリアイコン | 1024×1024px の PNG（アルファチャンネル不可） |
| スクリーンショット | 各デバイスサイズごとに必要（App Store Connect で管理） |

### 4-2. EAS Buildを使ったビルド（推奨）

Expo Application Services（EAS）はクラウドビルドサービス。
Xcode の詳細知識なしにApp Store向けのIPA（iOSアプリパッケージ）を生成できる。

```bash
# EAS CLIをインストール
npm install -g eas-cli

# Expoアカウントにログイン（無料）
eas login

# プロジェクトの初期化（初回のみ）
eas init

# ビルド設定ファイルを生成（初回のみ）
eas build:configure

# App Store向けビルド（クラウドで実行される）
eas build --platform ios --profile production
```

`eas.json`（ビルド設定ファイル）の例:
```json
{
  "build": {
    "production": {
      "ios": {
        "bundleIdentifier": "com.example.weatherforecast",
        "buildNumber": "1"
      }
    }
  }
}
```

### 4-3. App Store Connect での申請手順

1. [appstoreconnect.apple.com](https://appstoreconnect.apple.com) にログイン
2. 「新規App」を作成（Bundle IDを設定）
3. メタデータを入力（アプリ名・説明・カテゴリ・スクリーンショット）
4. EAS Build で生成したIPAをアップロード（`eas submit --platform ios`）
5. Appleの審査に提出（通常1〜3日）
6. 審査通過後に公開

### 4-4. app.json の App Store向け設定

```json
{
  "expo": {
    "name": "天気予報",
    "version": "1.0.0",
    "ios": {
      "bundleIdentifier": "com.example.weatherforecast",
      "buildNumber": "1",
      "supportsTablet": true,
      "infoPlist": {
        "NSLocationWhenInUseUsageDescription": "現在地の天気を表示するために使用します"
      }
    }
  }
}
```

### 4-5. TestFlight（ベータ配布）

App Store正式公開前に、特定ユーザーにテスト配布できる。

```bash
eas submit --platform ios --latest
```

App Store Connect で「テスター」のメールアドレスを招待する。
TestFlightアプリ（iPhoneに無料インストール）でベータ版をインストールできる。

---

## 5. Web版の技術実装

### 5-1. Web版のプログラミング言語

開発時は **TypeScript**（JavaScriptの型付き版）で記述するが、
Expo のビルドプロセスによって **JavaScript + HTML + CSS** に変換される。

実行時（ブラウザ上）の技術スタック:

| 技術 | 役割 |
|------|------|
| JavaScript | 実行コード（TypeScriptからコンパイル済み） |
| React DOM | UIのレンダリング（React NativeコンポーネントをHTML要素に変換） |
| react-native-web | View→div, Text→span, StyleSheet→CSSに変換するレイヤー |
| HTML / CSS | 最終的な表示形式 |

`react-native-web` が React Native の UI コンポーネントを自動的に HTML/CSS に変換するため、
1つのコードで iOS/Web 両方に対応できる。

### 5-2. Web版のビルドプロセス

```
TypeScript (.tsx)
    ↓ Expo（Webpack/Metro Bundler）
JavaScript バンドル（_expo/static/js/*.js）
    ↓
dist/
├── index.html          # エントリーポイント
├── _expo/
│   └── static/
│       ├── js/         # バンドルされたJSコード
│       └── fonts/      # フォントファイル
└── assets/             # 画像・アイコン等
```

### 5-3. レーダー画面のWeb版実装

Leaflet はブラウザ専用のライブラリで React Native に対応していない。
そのため、Leafletを使う部分を「生のHTML文字列」として `radarHtml.ts` に格納し、
Web版では `<iframe>` の `srcDoc` に流し込んで表示する。

```typescript
// radarHtml.ts → HTMLを文字列として持つ（JavaScriptで書かれた地図コード）
export const radarHtml = `<!DOCTYPE html>
<html>
<head>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
</head>
<body>
  <!-- Leafletの地図 + 気象庁タイル -->
</body>
</html>`;
```

```typescript
// radar.tsx（Web版の画面コンポーネント）
<iframe srcDoc={radarHtml} sandbox="allow-scripts allow-same-origin" />
```

iframe内のJavaScriptは外部CDN（unpkg.com）から Leaflet を読み込む。
そのため**インターネット接続が必要**（オフラインでは地図は表示されない）。

### 5-4. 静的サイトとして動作する理由

`app.json` で `"output": "static"` を指定しているため、
ビルド結果はすべて**静的ファイル（HTML/CSS/JS）**になる。
サーバーサイドの処理（Node.jsやPythonのサーバー）は一切不要。

```json
{
  "web": {
    "output": "static"
  }
}
```

---

## 6. Web版を他のWebサーバーへ移植する方法

Web版は静的ファイルなので、どのWebサーバーにも移植できる。

### 6-1. ビルド手順

```bash
# Web版をビルド
npx expo export -p web

# → dist/ フォルダに静的ファイルが生成される
```

### 6-2. サブディレクトリなしで配置する場合

ドメインのルート（`https://example.com/`）で配信する場合は、
`app.json` の `baseUrl` を削除または空文字にしてビルドする。

```json
{
  "experiments": {
    "baseUrl": ""
  }
}
```

その後 `dist/` の中身をWebサーバーのルートにアップロード。

### 6-3. サブディレクトリで配置する場合

`https://example.com/weather/` のようなサブディレクトリで配信する場合:

```json
{
  "experiments": {
    "baseUrl": "/weather"
  }
}
```

### 6-4. 各Webサーバーへの移植例

#### Apache / Nginx

```bash
# ビルド
npx expo export -p web

# dist/ の中身をドキュメントルートへコピー
scp -r dist/* user@server:/var/www/html/weather/
```

Nginx の設定例（SPA向け）:
```nginx
server {
  root /var/www/html/weather;
  location / {
    try_files $uri $uri/ /index.html;
  }
}
```

#### Python の簡易HTTPサーバー（ローカルテスト用）

```bash
npx expo export -p web
cd dist
python3 -m http.server 8080
# → http://localhost:8080/ でアクセス可能
```

#### Netlify / Vercel

`dist/` フォルダをドラッグ＆ドロップするだけで公開できる。

```bash
# Netlify CLI
npm install -g netlify-cli
npx expo export -p web
netlify deploy --dir dist --prod
```

#### AWS S3 + CloudFront

```bash
# S3バケットに同期
aws s3 sync dist/ s3://your-bucket-name/ --delete
```

S3のスタティックウェブホスティングを有効にし、CloudFrontでキャッシュ配信する。

### 6-5. 移植時の注意点

| 注意点 | 内容 |
|--------|------|
| CORS | 気象庁API（JMA）はCORS対応済みのため、ブラウザから直接アクセス可能 |
| HTTPS | 本番環境はHTTPS必須（HTTP環境では一部ブラウザでAPIが制限される） |
| `_expo/` フォルダ | Apacheなどは `_` 始まりのフォルダを無視する設定がある → `.htaccess` で対処 |
| フォント | フォントパスが正しく通るよう `baseUrl` を設定する |
| オフライン | 静的ファイルはキャッシュできるが、JMA APIはオンライン必須 |

Apache で `_expo/` フォルダが無効になる場合の `.htaccess`:
```apache
Options +FollowSymLinks
RewriteEngine On
RewriteBase /weather/
RewriteRule ^index\.html$ - [L]
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /weather/index.html [L]
```

---

## 7. iPhone版→Web版の変換の仕組み

### 7-1. 開発ワークフロー

実際の開発は「iPhoneで動かしながらコードを書き、それをそのままWebとしても公開する」流れ。
「変換」という別工程は存在せず、**1つのコードが両方で動く**。

```
① コードを書く（TypeScript）
        ↓
② npx expo start（開発サーバー起動）
        ├─ iPhoneのExpo Goで即確認
        └─ ブラウザ(localhost)でも同時確認
        ↓
③ 問題がなければデプロイ
        ├─ eas build → App Store（iPhone）
        └─ npm run deploy → GitHub Pages（Web）
```

### 7-2. react-native-web の変換テーブル

`react-native-web` が React Native コンポーネントを自動的に対応するHTML要素に変換する。

| React Native | Web（HTML）に変換 |
|-------------|-----------------|
| `<View>` | `<div>` |
| `<Text>` | `<div>` または `<span>` |
| `<Image>` | `<img>` |
| `<TouchableOpacity>` | `<div role="button">` |
| `<ScrollView>` | スクロール可能な `<div>` |
| `<Modal>` | `<div>` + オーバーレイ |
| `StyleSheet.create()` | CSS に変換 |

`AsyncStorage` も Web版ではブラウザの **localStorage** に自動的にマッピングされる。
そのため、お気に入りや最終選択地点の記憶機能もWeb版で同様に動作する。

### 7-3. Web版で動かないもの・制限

| 機能 | iPhone版 | Web版 | 理由 |
|------|---------|------|------|
| ハプティクス（振動） | 動作 | 無効 | iOSのみ |
| プッシュ通知 | 対応可（未実装） | 制限あり | ブラウザ通知は許可が必要 |
| ファイルシステムアクセス | 対応可 | 制限あり | Webはsandbox |
| WebView | 動作 | `.native.tsx` が自動で除外 | 専用コンポーネントが分岐 |
| セーフエリア（ノッチ） | 動作 | 無視 | ブラウザにはノッチなし |

### 7-4. プラットフォーム固有コードの書き方

必要な場合は `Platform.OS` で分岐できる:
```typescript
import { Platform } from 'react-native';

const styles = StyleSheet.create({
  container: {
    paddingTop: Platform.OS === 'ios' ? 44 : 0,
  },
});
```

または `Platform.select()`:
```typescript
const message = Platform.select({
  ios: 'iPhoneです',
  android: 'Androidです',
  web: 'Webブラウザです',
});
```

---

## 8. レーダービューアの技術詳細

### 8-1. アーキテクチャの理由

Leaflet は `document.getElementById()` や `window` オブジェクトを直接操作するブラウザ専用ライブラリ。
React Nativeの仮想DOM環境では動作しない。

解決策: **HTMLを文字列として定義し、ブラウザ環境（WebView/iframe）の中で実行する**。

```
radarHtml.ts
└── HTMLテンプレートリテラルとしてエクスポート
    ├── <head>にLeaflet CSS/JSをCDNから読み込む
    ├── <body>に地図コンテナとコントロールUI
    └── <script>に地図ロジック（純粋なJavaScript）
```

### 8-2. 主要な状態変数

```javascript
var FIXED_FRAME_COUNT = 12;   // フレーム数固定（iOSメモリ管理のため）
var timeRangeHours = 2;       // アニメーション時間範囲（デフォルト2時間）
var historicalOffsetMin = 0;  // 0=現在モード、正値=過去へのオフセット（分）
var isPlaying = true;         // 再生中かどうか
var currentFrame = 0;         // 現在のフレームインデックス
```

### 8-3. フレーム生成の仕組み（メモリ管理）

フレーム数を固定12枚にし、時間範囲に応じてステップ間隔を変えることで
iOSのWebKitメモリ制限（多数のTileLayer → メモリ超過 → 黒画面）を回避。

```javascript
// レーダーの場合（RADAR_INT = 300秒 = 5分間隔）
var radarFactor = Math.max(1, Math.round(timeRangeHours * 3600 / (FIXED_FRAME_COUNT * RADAR_INT)));
var radarStepSec = radarFactor * RADAR_INT;

// ひまわり衛星の場合（params.interval = 600秒 = 10分間隔）
var satFactor = Math.max(1, Math.round(timeRangeHours * 3600 / (FIXED_FRAME_COUNT * params.interval)));
var satStepSec = satFactor * params.interval;
```

| 時間範囲 | レーダーステップ | 衛星ステップ | Leafletレイヤー総数 |
|---------|--------------|------------|------------------|
| 1時間 | 5分×12 | 10分×12 | 24枚 |
| 2時間 | 10分×12 | 10分×12 | 24枚 |
| 3時間 | 15分×12 | 20分×12 | 24枚 |

常に24枚固定でiOSのメモリ制限内に収まる。

### 8-4. レーダーフレームのprobe（存在確認）

JMAのnowcデータ（降水レーダー）はサーバー上に**60〜70分程度しか保持されない**。
そのため1時間レンジでも最古フレームが約72分前となり、前半フレームのタイルが404になる。

| 時間範囲 | 最古フレーム | 存在しないフレーム数の目安 |
|---------|-----------|----------------------|
| 1時間 | 約72分前 | 1〜2枚 |
| 2時間 | 約132分前 | 4〜5枚 |
| 3時間 | 約192分前 | 6〜8枚 |

これを放置すると「前半フレームでレーダーが静止して見える」問題が発生する（`closestRadar()` が常に最古の有効フレームを返し続けるため）。

対策として、衛星（`probe()`）と同様に `probeRadar()` で候補フレームを事前確認し、
有効フレームのみを `radarFrames` に格納してからロードを開始する。

```javascript
// 衛星・レーダーを並行probeし、両方完了後にロード開始
probe(currentArea, currentBand, satCands, function(valid){ validSat=valid; satDone=true; tryLoadAll(); });
probeRadar(radarCands, function(valid){ validRadar=valid; radarDone=true; tryLoadAll(); });
```

### 8-4. 過去データ再生

```javascript
function isHistoricalMode() {
  return historicalOffsetMin > 0;
}

// [◀5h] ボタン
function stepBack(hours) {
  historicalOffsetMin += hours * 60;
  buildFrames(true);  // true = マップビュー維持
  updateHistLabel();
}

// [▶現在] ボタン
function goNow() {
  historicalOffsetMin = 0;
  buildFrames(true);  // マップビュー（ズーム・中心位置）はリセットしない
}

// 自動更新
function autoLoop() {
  if (isHistoricalMode()) { scheduleAuto(); return; }  // 過去モード中はスキップ
  buildFrames(true);
  scheduleAuto();
}
```

### 8-5. 凡例の実装

気象庁 SVG仕様（`legend_jp_normal_hrpns.svg`）に準拠した8段階カラースケール。

| 色 | RGB | 降水強度 |
|----|-----|---------|
| 紫 | rgb(180,0,104) | ≥80 mm/h |
| 赤 | rgb(255,40,0) | ≥50 mm/h |
| 橙 | rgb(255,153,0) | ≥30 mm/h |
| 黄 | rgb(255,245,0) | ≥20 mm/h |
| 濃青 | rgb(0,65,255) | ≥10 mm/h |
| 青 | rgb(33,140,255) | ≥5 mm/h |
| 薄青 | rgb(160,210,255) | ≥1 mm/h |
| 白 | rgb(242,242,255) | <1 mm/h |

```css
/* 凡例パネル: 画面左下に固定表示 */
#legendPanel {
  position: fixed;
  bottom: 60px;
  left: 6px;
  z-index: 900;
  background: rgba(15,52,96,0.92);
  border: 1px solid #4a90e2;
  border-radius: 6px;
  padding: 6px 8px;
  display: none;  /* 初期非表示 */
}
```

### 8-6. ベースマップ（Leaflet + CARTO）

**Leaflet とは**: オープンソースの軽量JS地図ライブラリ。タイル画像を並べて地図を描画し、レイヤーの重ね合わせ・ズーム・パンを扱う。8-1で述べた通り本アプリではWebView/iframe内のHTML文字列として実行している。

**CARTO とは**: 位置情報分析・地図可視化のSaaSを提供するスペインの企業（旧社名 CartoDB。2018年に CARTO へ改称）。企業向け位置データ分析が主力事業だが、その一環として無料の背景地図タイル配信（`basemaps.cartocdn.com`）を提供しており、Leaflet・Mapbox GL・deck.gl 等で広く使われる定番ベースマップの1つ。

レーダー・衛星タブ（`radarHtml.ts`）では、CARTO Dark（`dark_nolabels`）を常時表示の背景ベースマップとして使用している。ズーム中に黒画面にならない安定性が採用理由。

```javascript
L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}.png?key={key}',{
  maxZoom:19,
  subdomains:['a','b','c','d'],
  attribution:'© CARTO | データ: 気象庁',
  key:'（CARTO Basemapsで取得した無料APIキー）'
}).addTo(map);
```

**2026-08-28: APIキー必須化への対応**

CARTOが2026-08-28頃にポリシーを変更し、APIキーなし（匿名）のタイルリクエストに対して「API KEY REQUIRED」の透かし入りタイルを返すようになった（利用トラフィックを把握するための施策）。対応として無料APIキー（https://carto.com/basemaps/apikey/ で取得、メールアドレスのみでアカウント登録不要、無料枠は**月500万リクエスト**）を取得し、タイルURLに `?key={key}` パラメータとして付与した。

- Leafletの `L.tileLayer` はURLテンプレート内の `{変数名}` を options の値で自動置換する仕組みのため、URLテンプレートに `{key}` を含めた上で options に `key:'...'` を渡す必要がある（options に追加するだけではURLに反映されない）。
- キー取得フォームの「Restrictions（Referer制限・モバイルアプリ制限・IP制限）」はすべてOFFにした。Web版（GitHub Pages）・iPhone実機（Expo Go経由のWebView）・ローカル開発（`localhost`）など複数環境からアクセスするため、制限をかけると特定環境で読み込めなくなるリスクがある。個人利用の消費量（概算で月数千〜1万リクエスト程度）は無料枠に対して大きく余裕があるため、制限の必要性は薄いと判断。
- このAPIキーはブラウザ側のタイルURLに直接埋め込むクライアントサイド公開前提の設計（CARTO公式のクライアントサイド実装例もURL直書き）のため、`.env` に分離せずコードに直書きしている。サーバーサイド専用の秘密鍵とは性質が異なる。
- CARTO Basemaps利用規約により、CARTOとOpenStreetMap（フォールバック用途で使う場合）のattributionを表示し続ける必要がある。attribution表記は当時の正式社名「CARTO」を使用（旧社名「CartoDB」ではない）。

### 8-7. 台湾レーダー（中央氣象署）の重ね合わせ

> 台湾のデータの特徴・蓄積サービス・今回の修正のまとめは [taiwan-radar-frames の DATA_OVERVIEW.md](https://github.com/masauehr/taiwan-radar-frames/blob/main/DATA_OVERVIEW.md)（`pc_docs/manuals/automation/taiwan-data-overview.md` に同内容）。

コントロールの **[台湾]ボタン**で、台湾・石垣島・与那国島周辺を含む台湾中央氣象署（CWA）のレーダー合成エコー図を重ねる。衛星・気象庁レーダーとは独立した `twPane`（zIndex=360）に `L.imageOverlay` で描画する。

**配信リポジトリ `taiwan-radar-frames` の画像を読むだけ**（2026-11-07にブラウザ内蓄積方式から変更）。

**既定**: [台湾]レーダーは**OFF**（2026-11-28〜。GitHub Pagesのレート制限対策で、開くたびに約18枚の画像を取得しないよう戻した。キーは `twOnV3`。ユーザーがONにして `'1'` が保存された場合だけ次回もON）。[台湾観測]は**ON**（2026-11-08〜。`twObsOnV2`。ユーザーがOFFにして `'0'` が保存された場合だけOFF）。

| 項目 | 内容 |
|------|------|
| 配信元 | `https://masauehr.github.io/taiwan-radar-frames/`（GitHub Pages・CORS `*`）。`index.json` と `frames/YYYYMMDDHHMM.png`（透明PNG・UTC・921×881px） |
| 更新 | 配信側のGitHub Actionsが10分ごとに更新・過去3時間分（最大18コマ）。アプリは5分ごとに `index.json` を確認し、新しいコマを追加・消えたコマを削除 |
| 範囲 | `index.json` の `bounds`（緯度18.0〜29.0 / 経度115.0〜126.5）をそのまま `L.imageOverlay` に渡す |
| 時刻 | 公式JSONの観測時刻（`DateTime`）。推定ではない。ボタン横に「18枚 〜HH:MM」 |
| 出典表示 | `index.json` の `attribution` を地図右下に「台湾レーダー: 提供機關／交通部中央氣象署 雷達整合回波圖」と表示（規約上の義務） |
| 時刻合わせ | 日本側フレームに最も近い台湾の1枚だけ表示。時刻差が15分を超えたら非表示（`TW_MATCH_MS`） |
| APIキー | アプリ側は使わない。キーは配信側のGitHub secretにのみある |

配信側の仕組み（画像の透過処理・過去データでの穴埋め・運用）は `taiwan_radar_frames/MANUAL.md` を参照。

**経緯（旧方式との違い）**: 当初は、過去画像のAPIが無いため、アプリを開いている間に最新画像を取得・縮小・透過してIndexedDBに溜めていた。開いた直後は1コマで、動画になるまで約2時間かかり、観測時刻も配信時刻からの推定（誤差最大10分）だった。配信方式にしたことで、開いた直後から最大18コマの動画になり、時刻も正確になった。アプリ側のコードは約120行減った。旧方式のIndexedDB（`twRadar`）は起動時に削除する。

**メモリ**: 1コマは展開すると約3MB。最大18コマを `opacity:0` で保持する（既存の衛星・レーダーと同じ方式）。iOSで黒画面などが出る場合は、保持コマ数を減らすこと。

**未対応・注意点**

- 配信が取れないとき（ネットワーク不通・配信停止）は「取得失敗」と表示し、台湾は出さない。
- 降水強度の凡例パネルは気象庁用で、台湾（dBZ）は対象外。
- 台湾のエコーと気象庁レーダーが重なる沖縄周辺では、不透明度（台湾0.75・気象庁0.6）で重なって見える。
- 取得が30秒応答しなければ打ち切り、画面復帰・回線復帰時に即再取得する（台湾観測と共通。8-8参照）。
- 配信のcronは遅延・欠落があり得る。抜けたコマは、近いコマで代用される（時刻差15分以内）。

---

### 8-8. 台湾観測（地上観測）の表示

アメダス行の **[台湾観測]** ボタンで、台湾の地上観測（有人・主要局363地点、10分更新）を、アメダスと同じ見た目（矢羽・数値ラベル・気象庁配色）で表示する。日本のアメダス処理とは独立しており、**種別選択（`#amedasKind`）だけ共有**する。**動画のコマの時刻に追従する**（2026-11-08〜）。

| 項目 | 内容 |
|------|------|
| データ | 配信リポジトリ `taiwan-radar-frames` が10分ごとに保存した観測スナップショット（`index.json` の `obs` ＋ `obs/*.json`・値だけ約18KB・過去3時間分）＋ 地点 `obs/stations.json`。元データは CWA `O-A0003-001`（10分綜観観測）。配信に観測が無い間は、公開S3 `https://cwaopendata.s3.ap-northeast-1.amazonaws.com/Observation/O-A0003-001.json`（約670KB・最新のみ・**APIキー不要**・CORS `*`）を直接取得 |
| 更新 | 5分ごとに配信の `index.json` を確認し、新しいスナップショットだけ取得（`TWO_POLL`）。観測時刻は各局の `ObsTime` で、推定不要。ボタン横に「363局 HH:MM」（最新のみのときは「（最新のみ）」） |
| 時刻合わせ | 動画のコマの時刻に最も近い観測スナップショットを表示（`twObsPick`）。差が15分を超えるコマは非表示で「この時刻の観測なし」（`TWO_MATCH_MS`）。スナップショットが変わったときだけ再描画する |
| 対応種別 | 矢羽（風）・気温・露点温度（気温と湿度から算出）・湿度・**気圧（海面に換算・約30局のみ）**・**当日雨量（台湾のみ）** |
| 非対応種別 | 10分/1h/3h/24h雨量・降雪。選ぶと「この種別は台湾非対応」と表示 |
| 出典表示 | 地図右下に「台湾観測: 提供機關／交通部中央氣象署」（規約上の義務） |
| 地点名・リンク | 日本のアメダスと同じ操作。**PC: 地点に近づくと地点名（例「臺中（臺中市）」）を表示、ダブルクリックで気象署の観測ページを開く／スマホ: ダブルタップで開く**（アプリ内は `openUrl` でOSのブラウザへ）。日本のアメダスと台湾観測は `nearestStation` で最寄りの1地点を選ぶ（どちらもオンのときは近い方） |

**データ上の注意（仕様を確認済み）**

- **気圧は海面に換算して出す（約30局のみ）**: `AirPressure` は測站気圧（観測所の高さの気圧）で、**363局のうち観測しているのは約29局だけ**（山の観測所は欠測）。そこで、標高500m以下の局だけ、標高と気温から標準大気の式（`P×(1−0.0065h/(T+0.0065h+273.15))^−5.257`）で海面気圧に換算して表示する（`twObsSlp`・`TWO_SLP_MAX_ALT`）。実データで、標高100m未満の25局が1020.5〜1026.9 hPa（標準偏差1.67）と整合することを確認した。**簡易的な推定で、気象庁・気象署が発表する海面気圧とは別物**。配色は気象庁アメダスの気圧と同じ。
- **リンク先（気象署の測站ページ）**: `https://www.cwa.gov.tw/V8/C/W/OBS_Station.html?ID=<地点ID>`。ページは過去24時間の観測の表・変化図・地図上の位置。**ID は観測データの地点ID（`StationId`）の末尾1文字を除いたもの**（基隆 `466940`→`46694`、臺中 `466490`→`46749`、新竹 `467571`→`46757`、自動観測局 `C2K301`→`C2K30` など。気象署の県市別一覧 `OBS_County.html?ID=<県市コード>` のリンクと照合し、新北・高雄・台北の地点でも実際にページが開くことを確認した。存在しないIDでは表が空になる）。
- **リンクの注意**: 気象署は「ファイルの名前・位置・形式は予告なく変わるため、特定のページへの直リンクは勧めない」としている（リンク自体は自由・名称表示は必要）。URLの形式が変わるとリンクが開かなくなる可能性がある。県市コード（`CountyCode`）を使う県市別ページ（`OBS_County.html`）は、台北・新北・高雄でファイルの取り方が異なるため使っていない。
- **状態表示で地図の表示範囲がずれる問題（2026-11-08修正）**: 台湾観測の状態表示（「取得中…」「363局 11:10」「この時刻の観測なし」など）の有無・文言で、操作パネルの折り返しが変わり、パネルの高さが約19px変わる（画面幅しだいで、文言の長さだけでも変わる）。すると地図の枠が上下に動くが、Leaflet は枠の大きさの変化に気づかず、地図の中身が一緒にずれて**表示範囲が北側にずれて見えた**（意図した動作ではなく、レイアウトの副作用）。`ResizeObserver` で `#map` の大きさを監視し、変わったら `map.invalidateSize({animate:false})` で**中心を保ったまま**更新する。修正前はパネルが19px高くなると中心に対して9pxずれ、修正後は−1px（丸め誤差）。
- **雨量は当日累積**: `Now.Precipitation` は当日降水量（10分雨量ではない）。そのため専用の種別「当日雨量（台湾のみ）」とし、気象庁の雨量種別とは分けた。この種別では日本のアメダスは何も描かない。
- **欠測は -99**: `twObsNum` で `-90` 以下を null として扱い、表示しない。
- **風向は度（0〜360）**: 矢羽は `(風向+180)%360` 回転（吹先方向）。既存アメダスの `WIND_ROTATE`（16方位コード）と同じ向きになる。風速0.2m/s以下は静穏の丸印。
- **過去は配信が溜めた分だけ**: 気象署の公開ファイルは最新のみで過去が無いため、配信側が10分ごとに保存する。配信を始めてから溜まる分だけ（初回は1回分、約3時間で18回分）。溜まるまでは、古いコマで「この時刻の観測なし」が出る。
- **更新が止まらない工夫**: 取得が30秒応答しなければ打ち切り（`withTimeout`）、画面に戻ったとき（`visibilitychange`）と回線復帰時（`online`）に即再取得する。応答が止まると「取得中」フラグが戻らず以降の更新が全部止まる、スリープ復帰後に古いまま残る、という不具合の対策（台湾レーダーも同じ）。
- **表示時刻は常に少し遅れる**: 観測時刻（`ObsTime`）から公開までに数分〜十数分かかる。ボタン横の「363局 HH:MM」は観測時刻で、10分ごとに更新されても、現在時刻より15〜25分前を指すのは正常。
- ズーム6未満は非表示、ズーム6〜8はセルごとに先頭1局へ間引き（アメダスと同じ格子）。観測地点名のホバー表示は未対応。

### 8-9. 表示画像のコピー・保存と動画の保存

[コピー]でクリップボードへ、[保存]でファイルへ、表示中の地図を PNG にする。

- ブラウザには画面をそのまま撮る機能がないため、`makeShot()` が地図のレイヤーを順に canvas へ描いて合成する。順番は ベースマップ → 衛星 → レーダー → 台湾レーダー → 海岸線 → 観測値
- 地図画像は `crossOrigin='anonymous'` で読み込む（付けないと canvas が汚染されて PNG にできない）。存在確認（probe）の読み込みも同じ条件にする
- 海岸線は SVG の `d` を `Path2D` で描き、矢羽・数値ラベルは DOM の位置と色を読んで描き直す。**観測値の見た目を変えたら `shotMarkers()` も合わせること**
- 画像には観測時刻（上）と出典（下）を入れる。凡例は表示中のときだけ入る
- iPhone の Safari はタップ直後でないとコピー・共有ができないため、PNG は同期的に作る
- [保存]はタッチ端末なら共有シート（「画像を保存」で写真へ）、PC はダウンロード
- 解像度は端末の倍率（最大2倍）で、約800万画素までに抑える

**動画の保存（[動画]ボタン）**
- アニメーション1周分を動画にする。コマごとの時間は画面の再生速度と同じ（画面と違い、最後のコマで止めない）
- 通信の遅れが動画に出ないよう2段階で作る。①各コマを表示し、タイルとアメダスの読み込みを待って画像にする（1コマ最長8秒）②その画像を描きながら `MediaRecorder` で録画する
- 形式は MP4（H.264）を優先し、使えないブラウザでは WebM。1コマは約120万画素まで（iPhone のメモリ対策）
- 作成後に[保存]を押す（共有・ダウンロードはタップ直後でないと実行できないため）
- 作成中は自動更新を止める。画面が裏に回ると中止する
- ブラウザは動画のクリップボードコピーに対応していないため、コピーは画像のみ

---

## 9. 天気予報画面の技術詳細

### 9-1. 永続化ストレージ（AsyncStorage）

```typescript
import AsyncStorage from '@react-native-async-storage/async-storage';

// 保存
await AsyncStorage.setItem('favorites', JSON.stringify(favorites));
await AsyncStorage.setItem('lastArea', selectedArea.code);

// 読み込み
const raw = await AsyncStorage.getItem('favorites');
if (raw) setFavorites(JSON.parse(raw));
const lastCode = await AsyncStorage.getItem('lastArea');
```

iPhone版は **NSUserDefaults**（iOSのキーバリューストア）に保存される。
Web版は **localStorage**（ブラウザのストレージ）に自動的にマッピングされる。

### 9-2. 地域階層構造

JMA APIの地域構造:
```
centers（地方）
  └─ offices（都道府県・地域）  ← forecast/{code}.json のcode
       └─ class10s（市区町村群）← JSON内に複数含まれる
            └─ class15s・class20s（詳細地区）
```

このアプリでは **offices** 単位でAPIを叩き、レスポンスに含まれる **class10s** をサブ地域として表示する。
追加のAPIコールなしに1回のfetchで全サブ地域のデータを取得できる。

### 9-3. 気温取得ロジック

週間予報APIの `tempsMax[0]`（明日分）が空文字になる問題への対処:

```typescript
// 短期予報から今日・明日の気温を取得
function getShortTemp(json: any, aIdx: number, dateStr: string): {max: string, min: string} {
  const ts2 = json[0]?.timeSeries?.[2];
  const areas = ts2?.areas ?? [];
  const cap = Math.min(aIdx, areas.length - 1);
  const temps = areas[cap]?.temps ?? [];
  const times = ts2?.timeDefines ?? [];
  // 対象日付のtempをすべて集め、min/maxを算出
  const dayTemps = times
    .map((t: string, i: number) => t.slice(0, 10) === dateStr ? Number(temps[i]) : NaN)
    .filter((v: number) => !isNaN(v));
  return {
    max: dayTemps.length ? String(Math.max(...dayTemps)) : '',
    min: dayTemps.length ? String(Math.min(...dayTemps)) : '',
  };
}
```

### 9-4. 天気絵文字の変換

天気テキスト（「晴れ時々くもり」等）を絵文字に変換する際の区切り記号:

| 日本語 | 区切り | 例 |
|--------|--------|-----|
| のち | `→` | ☁️→☀️ |
| 時々 | `//` | ☀️//⛅ |
| 一時 | `/` | ☀️/🌧️ |

---

## 10. キキクルビューアの技術詳細

### 10-1. アーキテクチャ概要

キキクルタブはレーダー・衛星タブと同じアーキテクチャ（Leaflet HTML を WebView/iframe に閉じ込める方式）で実装している。

```
kikikuruHtml.ts（Leaflet HTML・純粋なJavaScript）
        │
        ├─── kikikuru.native.tsx → WebView でHTML文字列を読み込む（iPhone/Android）
        └─── kikikuru.tsx        → <iframe> でHTML文字列を読み込む（Web）
```

### 10-2. JMA キキクルタイルURL一覧

| 種類 | URL パターン | 時刻依存 |
|------|-------------|---------|
| 大雨キキクル（rain_mesh） | `bosai/jmatile/data/risk/{ymdhms}/none/{ymdhms}/surf/rain_mesh/{z}/{x}/{y}.png` | ✅ |
| 土砂キキクル（land） | `bosai/jmatile/data/risk/{ymdhms}/none/{ymdhms}/surf/land/{z}/{x}/{y}.png` | ✅ |
| 浸水キキクル（inund） | `bosai/jmatile/data/risk/{ymdhms}/none/{ymdhms}/surf/inund/{z}/{x}/{y}.png` | ✅ |
| 洪水危険度PBF（flood） | `bosai/jmatile/data/risk/{ymdhms}/none/{ymdhms}/surf/flood/{z}/{x}/{y}.pbf` | ✅ |
| 全河川背景PNG（静的） | `bosai/jmatile/data/map/none/none/none/surf/flood/{z}/{x}/{y}.png` | ❌（時刻なし） |
| 降水レーダー（nowc） | `bosai/jmatile/data/nowc/{ymdhms}/none/{ymdhms}/surf/hrpns/{z}/{x}/{y}.png` | ✅ |
| 色別標高図（国土地理院） | `cyberjapandata.gsi.go.jp/xyz/relief/{z}/{x}/{y}.png` | ❌（native 5–15） |
| 洪水浸水想定区域（重ねるハザードマップ） | `disaportaldata.gsi.go.jp/raster/01_flood_l2_shinsuishin_data/{z}/{x}/{y}.png` | ❌（2–17） |
| 土砂災害警戒区域（重ねるハザードマップ） | `disaportaldata.gsi.go.jp/raster/05_{dosekiryukeikaikuiki\|kyukeishakeikaikuiki\|jisuberikeikaikuiki}/{z}/{x}/{y}.png` | ❌（2–17） |
| 津波浸水想定（重ねるハザードマップ） | `disaportaldata.gsi.go.jp/raster/04_tsunami_newlegend_data/{z}/{x}/{y}.png` | ❌（2–17） |

- `{ymdhms}` : `yyyyMMddHHmmss` 形式、10分刻み
- flood PBFのタイル: 偶数ズームのみ存在（z=4,6,8,10,12,14）/ rain_mesh・land・inund PNGのnativeZoom: 4〜13（同様に偶数のみ）
- 奇数ズームでは z-1 の親タイル座標でPBFを取得し、canvas scale(2,2)＋translate でクアドラント表示（後述）

### 10-3. 洪水キキクルの2層構造（最重要）

JMA公式サイトのキキクルビューアは、洪水キキクルを **2レイヤーを重ねて** 表現している。

| 層 | 役割 | レイヤー種類 | 表示内容 |
|----|------|------------|---------|
| 第1層（z=204） | 全河川の背景 | PNG ラスタータイル（時刻なし） | 全河川を水色で常時表示 |
| 第2層（z=205） | 危険度の色付き | PBF ベクタータイル（時刻あり） | 危険度1〜4の河川だけ上書き着色 |

**なぜPBFだけでは全河川が表示されないか**:
JMAのflood PBFには「危険度データが存在する河川」しか含まれていない。危険度0（問題なし）の河川はPBF自体に入っていないため、PBFのみ描画すると一部しか現れない。
この2層構造は `web/webapp/kikikuruViewer/js/image_util2.js` の165行目（`river_channel`エントリ）を参照して発見した。

危険度ごとの配色は以下の通り（JMA仕様準拠）:

| level（PBFプロパティ） | 色 |
|---------------------|-----|
| 未設定（level=0） | 水色（第1層PNG） |
| 1 | 黄（`#f2e700`） |
| 2 | 赤（`#ff2800`） |
| 3 | 紫（`#aa00aa`） |
| 4 | 黒（`#0c000c`） |

### 10-4. Leaflet ペイン構成（z-index 設計）

```javascript
// tilePane のデフォルト z=200 より大きい値を割り当てる
map.createPane('rainPane');                map.getPane('rainPane').style.zIndex                = 201; // 大雨
map.createPane('landPane');                map.getPane('landPane').style.zIndex                = 202; // 土砂
map.createPane('inundPane');               map.getPane('inundPane').style.zIndex               = 203; // 浸水
map.createPane('floodBasePane');           map.getPane('floodBasePane').style.zIndex           = 204; // 静的河川PNG
map.createPane('floodRiskPane');           map.getPane('floodRiskPane').style.zIndex           = 205; // 危険度PBF
map.createPane('designatedRiverPane');     map.getPane('designatedRiverPane').style.zIndex     = 300; // 指定河川
map.createPane('radarPane');               map.getPane('radarPane').style.zIndex               = 350; // レーダー
map.createPane('designatedRiverLabelPane');map.getPane('designatedRiverLabelPane').style.zIndex= 600; // 指定河川ラベル（最前面）
map.createPane('hazardPane');              map.getPane('hazardPane').style.zIndex              = 220; // 重ねるハザードマップ
```

### 10-5. ベースマップ（国土地理院淡色地図）

当初は CartoDB 暗色地図を使用し、その後 `blank` タイル → `pale` タイルへと変更してきた。
現在は **国土地理院淡色地図**（`pale`）に `grayscale(100%) brightness(X)` フィルターを適用して陸地/海の色を調整している。

**陸地・海の色分離の仕組み**:
- `pale` タイルの陸地ピクセルはほぼ白（grayscale 後 ≈ 255）、海ピクセルは薄い青（grayscale 後 ≈ 209）
- `brightness(X)` でスケールダウンすることで海を暗く、陸地を薄い灰色にする
- `.leaflet-container { background: #333333 }` はタイル読み込み前のローディング時の海色として機能

```javascript
var BASE_CHIRIIN = 'https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png';
var BASE_FILTERS  = ['grayscale(100%) brightness(0.45)', 'grayscale(100%) brightness(0.55)', 'grayscale(100%) brightness(0.65)'];
var BASE_OPACITIES = [0.8, 0.9, 1.0];   // 地図暗 / 地図中 / 地図明
var BASE_LABELS    = ['地図暗', '地図中', '地図明'];
var baseOpacityIdx = 1;  // デフォルト: 地図中

baseLayer.on('tileload', function(e){
  e.tile.style.filter = BASE_FILTERS[baseOpacityIdx];
});
```

| 設定 | 陸地の明度 | 海の明度 |
|------|-----------|---------|
| 地図明（brightness 0.65） | 約 #A9A9A9 | 約 #888 |
| 地図中（brightness 0.55） | 約 #909090 | 約 #737373 |
| 地図暗（brightness 0.45） | 約 #747474 | 約 #5E5E5E |

**参照**: JMA公式キキクルビューア（`/web/webapp/kikikuruViewer`）は `pale` + `grayscale(100%)` を標準設定として採用している。

### 10-6. 時間範囲選択・過去データ再生

レーダー・衛星タブと同方式で実装した。

- **時間範囲選択**: 1時間 / 2時間（デフォルト）/ 3時間
- **フレーム数**: `timeRangeHours × 6`（10分間隔固定）→ 6/12/18フレーム
- **過去モード変数**: `historicalOffsetMin`（0 = 現在、正値 = 現在から遡る分数）

| ボタン | 動作 |
|--------|------|
| ◀6h | 6時間前へ（`historicalOffsetMin += 360`） |
| ◀1h | 1時間前へ（`historicalOffsetMin += 60`） |
| 1h▶ | 1時間後へ（`historicalOffsetMin = Math.max(0, …-60)`） |
| ▶現在 | 現在に戻る（`historicalOffsetMin = 0`、ボタン非表示） |

過去モード中は自動更新（10分ごとの `buildFrames` 再構築）をスキップする。

### 10-7. 試行錯誤の記録（ハマりポイント）

#### ① VectorGrid の `setOpacity()` が効かない

Leaflet.VectorGrid には `setOpacity()` メソッドが存在しないか動作しない。

- **失敗**: `floodLayer.setOpacity(0)` → 無効
- **解決**: `map.removeLayer(layer)` / `layer.addTo(map)` で着脱制御に統一

#### ② VectorGrid 2インスタンス同時ロードで描画競合

当初「level=0河川（水色）用VectorGrid」と「危険度色VectorGrid」の2インスタンスが同一PBF URLを読み込む実装にしていた。

- **症状**: 「全河川が表示されていない」（一部の河川が消える）
- **原因**: 同じPBFへの2重リクエストでタイル描画が競合する
- **解決**: level=0専用インスタンスを廃止し、静的PNG（第1層）を背景に採用。PBFは1インスタンスのみ

#### ③ CSSペインのopacityがWebView内で効かない

`map.getPane('floodBasePane').style.opacity = '0.3'` をJSから設定したが、WebView環境では期待通りに動作しなかった（表示が消えた）。

- **解決**: paneのCSS opacityは使わず、addTo/removeLayerによる着脱に統一

#### ④ 洪水PBFが「全河川が表示されていない」ように見える

- **原因**: JMAのflood PBFには危険度データのある河川しか含まれない（❸ 参照）
- **発見**: `web/webapp/kikikuruViewer/js/image_util2.js` 165行目に静的PNG URLが記録されていた
- **解決**: 時刻なし静的PNG（`…/map/none/none/none/surf/flood/…`）を第1層として追加

#### ⑤ 洪水レイヤーON/OFF切替の同期漏れ

- `riverBaseLayer`（静的PNG）と `floodBaseLayer`（PBF）の2レイヤーは必ず同期して着脱する
- `visible['flood']` を直接変更する箇所（個別トグルボタン・`inundFloodMode` ボタン）の両方で `updateRiverBaseLayer()` と `updateFloodBaseLayer()` を呼ぶこと

#### ⑥ 洪水PBFがアニメーションフレームと同期しない

- **症状**: スライダーを動かしても洪水危険度の色が変わらない。動画時間範囲（1h/2h/3h）を切り替えると変化するが、同じ時刻を指していても時間帯によって色が異なって見えた
- **原因**: `updateFloodBaseLayer()` が常に `frames[frames.length-1].ymdhms`（最終フレームの固定タイムスタンプ）でVectorGridを生成していた。`showFrame()` 内でPNG系レイヤーの `reapplyOpacity()` しか呼んでおらず、flood PBFの時刻が更新されなかった
- **解決**: `showFrame()` に `scheduleFloodToFrame(frames[idx].ymdhms)` を追加し、表示フレームのymdhmsでflood VectorGridを再生成するようにした。400msデバウンス（`floodFrameTimer`）を挟んで高速スライダー操作時の過剰リクエストを抑制
- **備考**: 間引きは行っていない。フレームは常に10分間隔固定で、1h=6枚・2h=12枚・3h=18枚

#### ⑦ 洪水キキクルがズームレベルにより交互に表示されない

- **症状**: zoom偶数（10,12…）では表示されるが、zoom奇数（9,11,13…）では消えるという「交互消え」が発生
- **原因**: JMAの洪水PBFタイルは他レイヤー（rain_mesh等）と同様に**偶数ズームのみ存在**する気象庁仕様。奇数ズームでは `{z}/{x}/{y}` が404を返すためタイルが空白になる
- **解決**: `floodFetchCoords()` 関数で奇数ズームを検出し、z-1（偶数）の親タイル座標 `(floor(x/2), floor(y/2))` でPBFを取得。canvas描画時に `scale(2,2)` + `translate(-qx*128, -qy*128)` で正しいクアドラント（左上/右上/左下/右下）を切り出して表示する

```javascript
function floodFetchCoords(displayZ, x, y){
  if(displayZ % 2 === 0) return { z:displayZ, x:x, y:y, qx:0, qy:0, isOdd:false };
  // 奇数ズーム: 親タイル(z-1)を取得、クアドラント(qx,qy)を算出
  return { z:displayZ-1, x:Math.floor(x/2), y:Math.floor(y/2), qx:x%2, qy:y%2, isOdd:true };
}
// 描画: isOdd=true の場合
ctx.scale(2, 2);
ctx.translate(-quadX * 128, -quadY * 128);
// → lineWidth は scale後に2倍になるため lw/2 で指定
```

- **既知の制限**: 奇数ズームでは scale(2,2)の影響で線幅が偶数ズームの約半分になる（今後の検討課題）

#### ⑧ 奇数ズームで別クアドラントの河川が混入する

- **症状**: 奇数ズームにすると、その地点とは別の場所にあるはずの洪水キキクル線が地図上に出現する
- **原因**: `odd` フラグの判定を `(quadX !== 0 || quadY !== 0)` にしていたため、ディスプレイタイルの x・y が**両方偶数**（qx=0, qy=0 = 親タイルの左上クアドラント）のとき `odd=false` と判定されてしまった。この場合 `scale(2,2)` が適用されず親タイルの全フィーチャーが1:1で描かれ、他クアドラントの河川が混入した
- **解決**: `isOdd` フラグを `floodFetchCoords()` の戻り値で明示的に渡す。qx/qy の値ではなく**ズームが奇数かどうか**で判定する

```javascript
// 誤: var odd = (quadX !== 0 || quadY !== 0);  // qx=qy=0 のとき false になる
// 正: isOdd フラグを明示的に渡す
var odd = !!isOdd;  // ズームが奇数なら必ず true
```

#### ⑨ VectorGrid + setUrl() 方式ではアニメーション中に洪水が更新されない

- **症状**: `L.vectorGrid.protobuf` に `setUrl()` で ymdhms を更新しようとすると、アニメーション中（600ms/フレーム）に洪水が一切更新されなくなった
- **原因1**: `setUrl()` → `redraw()` → `_removeAllTiles()` で全タイルを即座に削除するため、ブランク期間が生じる。毎フレーム呼ぶと常に空白になる
- **原因2**: 上記を避けるため 1400ms デバウンスを設定したが、これが 600ms フレーム間隔より長いため「常に直前のタイマーがリセットされ永遠に発火しない」状態になった
- **解決**: VectorGrid 方式を断念し、canvas GridLayer 方式（⑦）に戻す。canvas はその場で再描画するためタイル除去がなく、50ms デバウンスでもアニメーションに追随できる

#### ⑩ スマホWebアプリでキキクルが点滅・異常終了する

- **症状**: PCブラウザでは正常動作するが、スマホ（Safari/Chrome）でキキクルタブを開くと画面が点いたり消えたりを繰り返して異常終了する
- **原因1**: `kikikuruHtml.ts` の `srcDoc` に 海岸線GeoJSON（403KB） + VectorGrid JS（47KB） ≈ 470KB が埋め込まれており、モバイルブラウザがプロセスメモリ/処理制限でクラッシュ → 自動リロード → またクラッシュ のループになる
- **原因2**: `buildFrames()` で全フレーム（12枚）× 4タイプ = 48 `L.TileLayer` を一括 `addTo(map)` し、同時タイルフェッチが数百件に達して OOM（メモリ不足）
- **解決1**: 海岸線GeoJSON の import を `kikikuruHtml.ts` から削除。国土地理院ベースマップが海岸線を内包するため表示への影響はない。`srcDoc` サイズが 470KB → 約 70KB に削減
- **解決2**: `showFrame()` 内でオンデマンドにレイヤーを生成・`addTo`。現フレーム + 次フレームのみ map で管理（最大8レイヤー固定）し、前フレームのレイヤーは `removeLayer` で解放

### 10-8. 指定河川洪水予報の表示

#### 概要

国が指定した約 340 本の指定河川洪水予報河川を、常時水色の細い線で表示し、
洪水危険度が 2 以上（黄色以上）の河川を太い色付き線と水系名称ラベルで上書きする。

#### API

| API | URL | 説明 |
|-----|-----|------|
| 静的全河川 | `bosai/jmatile/data/map/none/none/none/surf/designated_river/data.geojson?id=map_designated_river` | 全 340 河川（時刻なし） |
| 動的危険度 | `bosai/jmatile/data/risk/{ymdhms}/none/{ymdhms}/surf/designated_river/data.geojson?id=designated_river` | level≥2 の河川のみ（時刻あり） |

動的 API には `level≥2` の河川しか含まれないため、全河川を常時表示するには**静的・動的の完全分離**が必要。

#### 層構造

| 層 | ペイン | zIndex | 内容 |
|----|--------|--------|------|
| 静的外縁（黒）| designatedRiverPane | 300 | 全河川・黒縁取り（常時） |
| 静的内色（水色） | designatedRiverPane | 300 | 全河川・水色（常時） |
| 動的外縁（黒）| designatedRiverPane | 300 | level≥2 河川・黒縁取り（危険度色） |
| 動的内色（危険度色）| designatedRiverPane | 300 | level≥2 河川・危険度色 |
| 水系名称ラベル | designatedRiverLabelPane | 600 | level≥2 河川のラベル（ズーム8以上） |

ラベルペインを zIndex:600 に配置することで河川線より前面に表示する。

#### 危険度配色

| level | 色 |
|-------|-----|
| 1 | 水色 `#3cffff`（静的層のみ） |
| 2 | 黄 `#f2e700` |
| 3 | 赤 `#ff2800` |
| 4 | 紫 `#aa00aa` |
| 5 | 黒 `#0c000c` |

#### 線幅テーブル（ズーム別）

```javascript
var DESIGNATED_RIVER_WIDTHS = [2,2,2,2,2,2,2,8,8,10,10,10,12,14,16,16,16,16,16];
// インデックス = ズームレベル（0〜18）
// 外縁 = drW()、内色 = Math.max(1, drW()-2)
```

#### 水系名称ラベルの実装

- ズーム 8 以上のみ表示
- `properties.name`（水系名）を `L.divIcon` で配置
- 8方向のテキストシャドウ（`text-shadow: 1px 1px 0 #000, ...`）で黒輪郭
- 文字色は危険度色と同色

```javascript
var icon = L.divIcon({
  html: '<div style="color:' + color + ';font-size:12px;font-weight:bold;' +
        'white-space:nowrap;text-shadow:1px 1px 0 #000,-1px -1px 0 #000,' +
        '1px -1px 0 #000,-1px 1px 0 #000,0 1px 0 #000,0 -1px 0 #000,' +
        '1px 0 0 #000,-1px 0 0 #000">' + name + '</div>',
  className:'', iconAnchor:[0,0]
});
L.marker([labelLat,labelLon],{icon:icon, pane:'designatedRiverLabelPane'}).addTo(map);
```

#### データフロー

```
起動
  ↓ fetch(静的全河川 GeoJSON)
  → designatedRiverStaticData を保持
  → initDesignatedRiverStatic()：静的2層（黒縁+水色）を描画（洪水ON時のみ）

showFrame(idx) 呼び出し
  → scheduleDesignatedRiverToFrame(ymdhms)（400ms デバウンス）
  → applyDesignatedRiverToYmdhms(ymdhms)
    ↓ キャッシュあり → drawDesignatedRiverDynamic(cachedData)
    ↓ キャッシュなし → fetch(動的 GeoJSON)
      ↓ 200 OK → キャッシュ保存 → drawDesignatedRiverDynamic()
      ↓ 404    → キャッシュに null 保存（再リクエスト抑制）
```

#### 洪水レイヤー ON/OFF との連動

- 洪水ボタン OFF 時 → `clearDesignatedRiverLayers()`（静的・動的・ラベルすべて除去）
- 洪水ボタン ON 時 → `initDesignatedRiverStatic()` + 現フレームの動的データ再適用

---

### 10-9. タブアイコン（PNG画像方式）



React Native の `View` 組み合わせによるカスタム描画から、Python（PIL）で生成した PNG 画像方式に変更した。

```
assets/images/kikikuru-icon.png  （84×84px RGBA・3x Retina 対応）
```

生成内容:
- グレーの地図背景（角丸10px）
- 黄色の洪水リスクゾーン
- 赤の高危険区域
- 水色の幹川（polygon で斜め）
- 水色の支川（上から合流）

`KikikuruTabIcon.tsx` で `require()` して `<Image>` に渡す。`focused` props で opacity（1.0/0.45）を切り替えることでアクティブ/非アクティブを表現。

### 10-10. 凡例SVGの文字色処理

JMA提供の凡例SVG（`legend_jp_normal_*.svg`）はもともと黒字テキストで構成されている。
背景が暗い（黒・紫・赤）箇所では黒字が見えないため、SVG取得後にJavaScriptでテキスト色を変換している。

```javascript
wrap.querySelectorAll('text').forEach(function(t){
  var content = (t.textContent || '').trim();
  var f = t.getAttribute('fill');
  // 黄・白背景上の「危険度」「低」は黒字のまま
  var isDark = (content === '低' ||
                content === '危険度' ||
                content === '危' || content === '険' || content === '度');
  if(isDark){
    t.setAttribute('fill', '#000000');
  } else if(!f || f==='black' || f==='#000' || f==='#000000'){
    t.setAttribute('fill', 'white');  // それ以外は白字に変換
  }
});
```

| テキスト | 背景色 | 文字色 |
|---------|--------|--------|
| 高 | 暗い紺 | 白 |
| 危険度（各文字） | 黒〜黄のグラデーション | **黒**（黄・白部分で視認性確保） |
| 低 | 黄・白 | **黒** |
| その他ラベル | 黒・紫・赤 | 白 |

### 10-11. アメダス観測値オーバーレイ

レーダー・衛星ビューアに、気象庁アメダスの観測値をリアルタイム重ね合わせする機能。  
起動時デフォルトON（矢羽モード）。[アメダス]ボタンでON/OFF切替、セレクトで種別切替。

#### 対応観測種別（12種）

| セレクト値 | 表示名 | データフィールド | 単位 |
|-----------|--------|----------------|------|
| `wind` | 矢羽（風） | `wind` + `windDirection` | m/s |
| `temp` | 気温 | `temp` | ℃ |
| `dewPoint` | 露点温度 | `temp` + `humidity`（計算値） | ℃ |
| `humidity` | 湿度 | `humidity` | % |
| `normalPressure` | 気圧 | `normalPressure` | hPa |
| `precipitation10m` | 10分雨量 | `precipitation10m` | mm |
| `precipitation1h` | 1h雨量 | `precipitation1h` | mm |
| `precipitation3h` | 3h雨量 | `precipitation3h` | mm |
| `precipitation24h` | 24h雨量 | `precipitation24h` | mm |
| `snow1h` | 1h降雪 | `snow1h` | cm |
| `snow6h` | 6h降雪 | `snow6h` | cm |
| `snow24h` | 24h降雪 | `snow24h` | cm |

露点温度は `humidity` が無い局では計算できないため非表示。Magnus近似式を使用:
```javascript
var g = Math.log(rh/100) + 17.62*t / (243.12+t);
dewPoint = 243.12*g / (17.62-g);
```

#### カラースケール

| スケール名 | 用途 | 閾値 |
|-----------|------|------|
| `wind` | 風速 | 0/5/10/15/20/25 m/s |
| `temp` | 気温・露点温度 | -50/-5/0/5/10/15/20/25/30/35 ℃ |
| `precip_10m` | 10分雨量 | 0/1/3/5/10/15/20/30 mm |
| `precip_1h` | 1h雨量 | 0/1/5/10/20/30/50/80 mm |
| `precip_3h` | 3h雨量 | 0/20/40/60/80/100/120/150 mm |
| `precip_24h` | 24h雨量 | 0/50/80/100/150/200/250/300 mm |
| `humidity` | 湿度 | 0/10/20…100 %（乾燥=赤茶〜多湿=濃青） |
| `pressure` | 気圧 | 800/988/992…1024 hPa（低圧=赤茶〜高圧=濃青） |
| `snow` | 降雪量 | 0/1/5/10/15/20/30/50 cm |

#### 縁取り色ルール

地図が暗背景のため、塗りつぶし色に応じて縁取り色を切り替える:

```javascript
var BLUE_FILL = {
  'rgb(0,32,128)':1, 'rgb(0,65,255)':1, 'rgb(0,150,255)':1,
  'rgb(33,140,255)':1, 'rgb(0,114,154)':1, 'rgb(0,75,150)':1, 'rgb(1,31,125)':1
};
function outlineColor(c){ return BLUE_FILL[c] ? '#fff' : '#000'; }
```

- 青系（暗背景に溶ける色）→ 白縁取り
- 黄・橙・赤・紫・白系 → 黒縁取り（暗背景でも明瞭）

矢羽SVGのstrokeにも同じルールを適用（`arrowStroke`）。

#### 時刻同期

アメダスデータURLは JST 10分丸めのタイムスタンプを使う。衛星タイルURLは UTC なので変換が必要:

```javascript
function fmtJst(d){
  var t = d.getTime() + 9*3600*1000;   // UTC → JST
  t = t - (t % (10*60*1000));           // 10分丸め
  var j = new Date(t);
  return '' + j.getUTCFullYear() + pad2(...) + '00';
}
```

アニメーション中は `lastAmedasJst` で前回フレームのJSTバケットを記録し、バケットが変わった時のみ50msデバウンスで再取得（同一バケットの連続フレームはスキップ）。

#### ズームに応じた間引き

観測局が密集しすぎるズームアウト時は格子セルで間引く:

```javascript
var THIN = {6: 1.0, 7: 0.5, 8: 0.2};  // 度単位のグリッド幅
```

間引き時は **elemsスコア方式** で観測要素数が多い地点を優先:
1. 全局をスキャンし、各セル内で `elems` フィールドの `'1'` の個数（elemsスコア）を算出
2. 各グリッドセル内でスコアが最大の地点を `cellBest` に登録
3. `cellBest` から `selectedCodes` セットを作成し、そのコードの局のみ描画

`elems` は気象庁 `amedastable.json` の各局エントリに含まれる文字列（例: `"11112010"`）。`'1'` は観測要素あり、`'0'` はなし、`'2'` は計算値を意味する。スコアが高い＝観測項目が多い主要局として優先的に表示される。

| ズーム | グリッド幅 | 目安間隔 |
|--------|-----------|---------|
| 6 | 1.0° | 約110km に1点 |
| 7 | 0.5° | 約55km に1点 |
| 8 | 0.2° | 約22km に1点 |
| 9以上 | なし | 全点表示 |

#### キャッシュ

取得済みデータは `amedasDataCache` オブジェクトに最大30タイムスタンプ分キャッシュ（`AMEDAS_CACHE_MAX=30`）。観測局リスト（`amedastable.json`）は初回1回のみ取得し `amedasStations` に保持。

#### 地点名ホバー表示・ダブルクリック/ダブルタップで観測ページを開く

マーカーに `interactive:false` を維持したまま、**マップレベルのイベント**で地点名表示とリンク開放を実現。マーカーへの個別リスナー登録を避けることでメモリ消費を抑制する。

| 操作 | 動作 |
|------|------|
| マウスホバー（PC） | カスタムツールチップDOMで地点名を表示（例：「大阪」） |
| ダブルクリック（PC） | 気象庁アメダス観測ページを新しいタブで開く |
| ダブルタップ（スマホ・350ms/30px以内の2回タップ） | 気象庁アメダス観測ページを開く |

**実装の仕組み**:

```javascript
// ① ツールチップDOM（1つだけ生成して再利用）
var _amTooltip = (function(){
  var el = document.createElement('div');
  el.style.cssText = 'position:fixed;background:rgba(10,30,60,0.92);...pointer-events:none;z-index:2000;display:none;';
  document.body.appendChild(el);
  return el;
})();

// ② 最寄りアメダス地点をピクセル距離で検索
function nearestAmedas(latlng, threshPx){ /* amedasPositions[] を線形探索 */ }

// ③ PC: mousemove（80msスロットル）で地点名表示
map.on('mousemove', function(e){ /* nearestAmedas(22px) → showAmLabel */ });

// ④ PC: ダブルクリックでリンクを開く（マップズームを止める）
map.on('dblclick', function(e){
  var hit = nearestAmedas(e.latlng, 25);
  if(!hit) return;
  L.DomEvent.stop(e);  // dblclickによるズームインを防止
  window.open('https://www.jma.go.jp/bosai/amedas/#area_type=offices&amdno=' + hit.code, '_blank');
});

// ⑤ スマホ: touchendで自前ダブルタップ検知
//   Leaflet の tap:false 設定により dblclick イベントが発火しないため自前実装が必要
document.getElementById('map').addEventListener('touchend', function(e){
  // 350ms以内・30px以内の2回タップ → ダブルタップと判定
  if(dt < DTAP_MS && dist < DTAP_PX){
    var hit = nearestAmedas(ll, 25);
    if(hit){
      e.preventDefault();  // ダブルタップズームを防止
      if(window.ReactNativeWebView){
        window.ReactNativeWebView.postMessage(JSON.stringify({type:'openUrl', url:url}));
      } else {
        window.open(url, '_blank');  // Webブラウザ版
      }
    }
  }
}, {passive:false});
```

**スマホ WebView（iOS）でのURL開放**:

`radar.native.tsx` の `onMessage` ハンドラで `postMessage` を受け取り `Linking.openURL` で外部ブラウザを開く。

```typescript
// app/(tabs)/radar.native.tsx
onMessage={(event) => {
  try {
    const data = JSON.parse(event.nativeEvent.data);
    if (data.type === 'openUrl' && data.url) {
      Linking.openURL(data.url);
    }
  } catch {}
}}
```

**なぜ `<a>` タグ方式を使わないか**:

`<a>` タグ方式はタップ1回でリンクが開いてしまい、地図操作（スクロール・ズーム）と混在して使いにくい。また `interactive:false` を外すとマーカー生成時に Leaflet が DOM イベントリスナーを多数登録し、大量地点表示時のメモリ増加の原因となる。

### 10-12. 標高地図・重ねるハザードマップレイヤー（2026-09-30追加）

キキクルタブに、国土地理院「色別標高図」と国交省「重ねるハザードマップ」のXYZタイルを追加した。タイルURL一覧は10-2参照、pane設計は10-4参照。

**標高地図（ベースマップと排他切替）**:

```javascript
var reliefLayer = L.tileLayer(BASE_RELIEF, {
  minZoom:4, maxZoom:14, minNativeZoom:5, maxNativeZoom:15,
  attribution:'© 国土地理院（色別標高図）'
});
var reliefMode = false;
window.toggleReliefMap = function(){
  reliefMode = !reliefMode;
  if(reliefMode){
    map.removeLayer(baseLayer);
    reliefLayer.addTo(map);
  } else {
    map.removeLayer(reliefLayer);
    baseLayer.addTo(map);
  }
  ...
};
```

pale淡色地図と色別標高図を同時に表示する必要はないため、`addTo`/`removeLayer` で単純に入れ替える方式にした（filterやopacityの併存管理をせずに済む）。

**重ねるハザードマップ（3ボタン・土砂は3レイヤーを1ボタンでグルーピング）**:

```javascript
var HAZARD_GROUP = { hazDosha:['hazDosha1','hazDosha2','hazDosha3'] };
window.toggleHazard = function(group){
  hazardVisible[group] = !hazardVisible[group];
  var keys = HAZARD_GROUP[group] || [group];
  keys.forEach(function(k){
    var layer = getHazardLayer(k);
    if(hazardVisible[group]){ if(!map.hasLayer(layer)) layer.addTo(map); }
    else { if(map.hasLayer(layer)) map.removeLayer(layer); }
  });
  ...
};
```

土砂災害警戒区域は「土石流・急傾斜地の崩壊・地すべり」の3種類がそれぞれ別タイルURLで提供されているが、UI上はボタン1個（土砂HM）にまとめてグループ管理している。`HAZARD_GROUP` に定義がない場合（洪水・津波）は `[group]` にフォールバックして単一レイヤーとして扱う汎用実装。

**ハザードタイルが低ズームで見えない**:

重ねるハザードマップのタイルはzoom 2–17に対応と謳われているが、低ズーム（zoom6程度・都道府県〜広域表示）ではデータが提供されているタイル座標がまばらで、実際にはほぼ全タイルが404になり見た目上何も表示されない。zoom10前後までズームインして初めて着色が確認できる（洪水浸水想定は河川沿いの低地、土砂災害警戒区域は山間部斜面、津波浸水想定は太平洋沿岸などデータが密なエリアで顕著）。動作確認時にこれを「動いていない」と誤認しないよう注意。

**国土数値情報（KSJ）は今回見送り**:

国土数値情報ダウンロードサービスは重ねるハザードマップと異なりXYZタイル配信ではなく、shapefile/GeoJSONの静的ダウンロードが基本。動的にLeafletへ重ねるには事前にダウンロード・変換してassetsに同梱する作業が必要なため、今回は対象外とした。

---

## 11. JMA API 構造メモ

### 天気予報 API

```
GET https://www.jma.go.jp/bosai/forecast/data/forecast/{code}.json
```

```
json[0] — 短期予報（3日間）
  timeSeries[0].timeDefines           : 天気日時（3要素）
  timeSeries[0].areas[i].weatherCodes : 天気コード（areas[i] = サブ地域i）
  timeSeries[0].areas[i].weathers     : 天気テキスト
  timeSeries[1].timeDefines           : 降水確率日時（時間帯別）
  timeSeries[1].areas[i].pops         : 降水確率（%）
  timeSeries[2].areas[i].temps        : 今日・明日の気温

json[1] — 週間予報（7日間）
  timeSeries[0].areas[i].weatherCodes : 天気コード
  timeSeries[0].areas[i].pops         : 降水確率
  timeSeries[0].areas[i].reliabilities: 信頼度（A/B/C）
  timeSeries[1].areas[i].tempsMax     : 最高気温（index[0]は空文字の場合あり）
  timeSeries[1].areas[i].tempsMin     : 最低気温（同上）
```

### 降水レーダー API（ナウキャスト）

```
https://www.jma.go.jp/bosai/jmatile/data/nowc/{time}/surf/hrpns/{z}/{x}/{y}.png
```
- `{time}` : yyyyMMddHHmm00 形式（5分刻み）
- `{z}/{x}/{y}` : Leafletのタイル座標

### ひまわり衛星 API

```
https://www.jma.go.jp/bosai/himawari/data/satimg/{time}/fd/{type}/{z}/{x}/{y}.jpg
```
- `{type}` : `B03` (可視) / `B13` (赤外)
- `{time}` : yyyyMMddHHmm00 形式（10分刻み）

### 主要地域コード

| 地域 | code | サブ地域の例 |
|------|------|------------|
| 北海道（札幌） | 016000 | |
| 北海道（函館） | 017000 | |
| 北海道（旭川） | 012000 | |
| 北海道（釧路） | 014100 | |
| 北海道（帯広） | 014030 | |
| 北海道（網走） | 013000 | |
| 北海道（室蘭） | 015000 | |
| 北海道（稚内） | 011000 | |
| 東京 | 130000 | |
| 大阪 | 270000 | |
| 鹿児島 | 460100 | |
| 奄美 | 460040 | |
| 沖縄本島 | 471000 | 本島中南部・本島北部・久米島 |
| 大東島 | 472000 | |
| 宮古島 | 473000 | |
| 八重山 | 474000 | 石垣島・与那国島 |

---

## 12. GitHub Pages デプロイ手順

### deploy.js の処理フロー

```javascript
// 1. Webビルド（predeploy として npm run predeploy が事前実行される）
//    → npx expo export -p web → dist/ を生成

// 2. .nojekyll を作成（_expo/ フォルダの Jekyll 除外を防止）
fs.writeFileSync('dist/.nojekyll', '');

// 3. dist/ 内で一時的な git リポジトリを作成し gh-pages ブランチとして push
run('cd dist && git init -b gh-pages');
run('cd dist && git add -A');
run('cd dist && git commit -m "Deploy to GitHub Pages"');
run('cd dist && git push -f https://github.com/masauehr/iphone-weather-app.git gh-pages');

// 4. 一時 git を削除（dist/.git を削除）
fs.rmSync('dist/.git', { recursive: true, force: true });
```

### app.json の重要設定

```json
{
  "expo": {
    "web": { "output": "static" },
    "experiments": {
      "baseUrl": "/iphone-weather-app",
      "typedRoutes": true,
      "reactCompiler": true
    }
  }
}
```

### ハマりポイントまとめ

| 問題 | 原因 | 解決策 |
|------|------|--------|
| JSバンドルが404 | サブディレクトリでパスがずれる | `app.json` に `baseUrl` を設定 |
| `_expo/` が無視される | GitHub PagesのJekyll処理がアンダースコアフォルダをスキップ | `.nojekyll` を dist に追加 |
| フォントが404 | `gh-pages` npmパッケージがnode_modulesを除外 | カスタム `deploy.js` でgit直接pushに変更 |

### 自動デプロイフック（Claude Code）

`.claude/settings.json` の `PostToolUse` フックにより、**`git push` 実行後に自動的に `npm run deploy` が走る**。
Claude Code でコードを修正・push するだけでWebアプリが自動更新される。

```json
// .claude/settings.json（抜粋）
{
  "hooks": {
    "PostToolUse": [{
      "matcher": "Bash",
      "hooks": [{
        "type": "command",
        "if": "Bash(git *)",
        "command": "cmd=$(jq -r '.tool_input.command'); if echo \"$cmd\" | grep -qE 'git( -C [^ ]+)? push' && echo \"$cmd\" | grep -qv 'gh-pages' && echo \"$cmd\" | grep -qv 'pc_docs'; then cd /Users/masahiro/projects/mobile_app && npm run deploy 2>&1; fi",
        "timeout": 180,
        "statusMessage": "Webアプリをデプロイ中..."
      }]
    }]
  }
}
```

**フィルタリングルール**

| git pushコマンド | 自動デプロイ |
|-----------------|------------|
| `git push origin main`（mobile_app内） | 実行 ✅ |
| `git -C .../mobile_app push origin main` | 実行 ✅ |
| `git -C .../pc_docs push origin main` | スキップ（別リポジトリ） ⏭ |
| `git push -f ... gh-pages`（deploy.js内部） | スキップ（ループ防止） ⏭ |

---

## 13. 改修履歴

### 2026-12-29 全球表示の前半でレーダーが止まる問題を修正

| 改修 | 内容 |
|------|------|
| 原因 | 全球は衛星が10分間隔のため、1時間・3時間では衛星の範囲（1時間50分・3時間40分）がレーダー（55分・2時間45分）より長く、前半は一番古いレーダーが表示されたままになっていた |
| 対応（radarHtml.ts `getRadarStepSec`） | 全球のときだけレーダーのコマ間隔を衛星と同じにする。日本域は変更なし。表示範囲は衛星に合わせるので「1時間」は「2時間」と同じ1時間50分 |
| 確認 | Chrome で全球の3つの時間範囲の全コマで衛星とレーダーの時刻が一致することを確認 |

### 2026-12-29 アニメーションの動画保存を追加

| 改修 | 内容 |
|------|------|
| レーダー・衛星タブ（radarHtml.ts） | [動画]ボタンを追加。アニメーション1周分を動画にして保存（仕組みは8-9） |
| 確認 | `tsc --noEmit` と Web版ビルドが通り、Chrome で MP4 の作成・保存・中止を確認。公開版で保存できることをユーザー確認 |
| 最後の静止を解消 | 最後のコマを1秒止めていたため、動画の約4分の1が静止していた。全コマを同じ長さにした |

### 2026-12-29 表示画像のコピー・保存を追加

| 改修 | 内容 |
|------|------|
| レーダー・衛星タブ（radarHtml.ts） | [コピー][保存]ボタンを追加。表示中の地図を観測時刻・出典付きの PNG にする（仕組みは8-9） |
| 地図画像の読み込み | 合成できるように `crossOrigin` を指定 |
| 確認 | `tsc --noEmit` と Web版ビルドが通り、Chrome で PC幅・スマホ幅の合成画像が画面どおりになることを確認。公開版で保存を確認（PC はダウンロードフォルダ、スマホは共有シートから保存・ユーザー確認）。コピーの貼り付けも PC・スマホで確認済み |

### 2026-12-03 web版のタブバーを低くする

| 改修 | 内容 |
|------|------|
| タブ（app/(tabs)/_layout.tsx） | web版の高さを60px→40pxに縮小。アイコンを24→18px、ラベルを10pxにして、切れないように寸法を指定（iOSアプリは変更なし） |
| 再生操作（radarHtml.ts・kikikuruHtml.ts） | ▶⏸を高さ20px、スライダーを20px、読み込み表示を12pxにして、再生操作部を約49px→約38pxに縮小。凡例パネルの下端位置も11px下げた（HTMLを共有するiOSアプリにも反映） |
| 確認 | `tsc --noEmit` と Web版ビルドが通り、スマホ幅・PC幅のスクリーンショットで文字が切れず配置が崩れないことを確認 |

### 2026-12-03 PCなど幅の広い画面ではタブと再生操作を上部に配置

| 改修 | 内容 |
|------|------|
| 目的 | PCの広い画面では、下部のタブ・再生操作が上部の選択ボタンから離れすぎていた |
| タブ（app/(tabs)/_layout.tsx） | web版で幅768px以上なら `tabBarPosition: 'top'` で画面上部に表示 |
| 再生操作（radarHtml.ts・kikikuruHtml.ts） | `@media (min-width:768px)` で地図を後ろに回し、▶⏸・スライダーを操作パネルの直下に表示。凡例パネルは下端寄りに移動 |
| 狭い画面 | 768px未満（スマホ縦向きなど）は従来どおり下部。iPadや横向きのスマホは上部になる場合がある |
| 確認 | `tsc --noEmit` と Web版ビルドが通り、1280px・500px幅のスクリーンショットで配置を確認 |

### 2026-11-08 台湾観測の状態表示で地図の表示範囲がずれる問題を修正

#### レーダー・衛星タブ（radarHtml.ts）

| 改修 | 内容 |
|------|------|
| 原因 | 台湾観測の状態表示の有無・文言で操作パネルの高さが変わり（例: 65px→84px）、地図の枠が動くが、Leaflet は気づかず地図の中身がずれて、表示範囲が北側にずれて見えた（意図した動作ではない）。画面幅1320px以上や720〜740pxなどで、文言の長さだけでも起きる |
| 対策 | `ResizeObserver` で地図の枠の大きさを監視し、変わったら `invalidateSize({animate:false})` で中心を保ったまま更新 |
| 確認 | パネルが19px高くなったとき、中心に対する地図のずれが 9px → −1px（丸め誤差）。元に戻すと0。日本のアメダスの状態表示でも同じ問題が起き得たが、同じ対策で防げる |
| 公開 | 2026-11-08 にデプロイ（`gh-pages` 7ce44d8）し、公開版に `ResizeObserver`・`invalidateSize` が入っていることを確認。スマホのWebアプリ（ブラウザ）で確認し、問題なし（ユーザー報告・2026-11-08）。Expo Go は使っていない |

### 2026-11-08 台湾観測の地点名表示と観測ページへのリンクを追加

#### レーダー・衛星タブ（radarHtml.ts）

| 改修 | 内容 |
|------|------|
| 地点名の表示 | 日本のアメダスと同様に、台湾の観測地点に近づくと地点名（中国語＋県市。例「臺中（臺中市）」）をホバーで表示 |
| 観測ページへのリンク | ダブルクリック（スマホはダブルタップ）で、気象署の測站ページ `OBS_Station.html?ID=…` を開く。IDは観測データの地点IDの末尾1文字を除いたもの（詳細: 8-8） |
| 共通化 | ホバー・ダブルクリック・ダブルタップの処理を、日本のアメダスと台湾観測で共通の `nearestStation` に整理（`nearestAmedas` は削除）。日本側の動作は変更なし |
| 確認 | 基隆・新北・高雄・台北（大安森林）の地点ページが開くこと、存在しないIDでは表が空になることを実ブラウザで確認。ローカルで、台湾（臺中→ID 46749）と日本（アメダス）の両方で、ホバーとダブルクリックを確認。**スマホのWebアプリ（ブラウザ）で、地点名の表示と、ダブルタップでの気象署ページへの移動が問題なく動くことを、ユーザーが確認（2026-11-08）**。Expo Go は使っていない |

### 2026-11-08 台湾観測に気圧（海面換算）を追加

#### レーダー・衛星タブ（radarHtml.ts）

| 改修 | 内容 |
|------|------|
| 気圧の表示 | 既存の種別「気圧」を台湾観測でも有効化。測站気圧を、標高500m以下の局だけ海面気圧に換算して表示（約28局）。換算は標準大気の式による簡易的な推定（詳細: 8-8） |
| 背景 | 測站気圧を観測しているのは363局中約29局だけで、山の観測所は欠測。換算の妥当性は、標高100m未満の25局が1020.5〜1026.9 hPaにそろうことで確認 |

### 2026-11-08 台湾観測を動画の時刻に追従させる

#### レーダー・衛星タブ（radarHtml.ts）／配信 taiwan-radar-frames

| 改修 | 内容 |
|------|------|
| 観測の時刻追従 | 台湾観測を「最新のみ」から、動画のコマの時刻に最も近い観測を表示する方式に変更（詳細: 8-8）。日本のアメダスと同じ動き |
| 配信側で観測を保存 | `taiwan-radar-frames` が観測（O-A0003-001）を10分ごとに保存（過去3時間分・約18KB/回）。`index.json` の `obs` と `obs/*.json`・`obs/stations.json` |
| 代替経路 | 配信に観測が無い間は、気象署の最新ファイルを直接取得（「最新のみ」と表示） |
| 範囲外の表示 | 動画のコマと観測の時刻差が15分を超えるときは、台湾観測を消して「この時刻の観測なし」と表示 |

### 2026-11-07 台湾レーダー・台湾観測の更新が止まる不具合を修正

#### レーダー・衛星タブ（radarHtml.ts）

| 改修 | 内容 |
|------|------|
| 取得のタイムアウト | 取得が応答しないままだと「取得中」フラグが戻らず、以降の定期更新が全てスキップされた。30秒で打ち切る `withTimeout` を追加 |
| 復帰時の即再取得 | 画面に戻ったとき（`visibilitychange`）・回線復帰時（`online`）に、台湾レーダーと台湾観測を即再取得 |
| 検証 | 取得を止めた状態を再現し、30秒後に「取得失敗」→画面復帰イベントで「363局」へ回復することを確認 |

### 2026-11-07 台湾レーダーを配信読み込み方式に変更

#### レーダー・衛星タブ（radarHtml.ts）／新規リポジトリ taiwan-radar-frames

| 改修 | 内容 |
|------|------|
| 配信を読む方式へ変更 | ブラウザ内蓄積（取得・縮小・透過・IndexedDB）をやめ、`taiwan-radar-frames` の `index.json` と透明PNGを読むだけに変更。開いた直後から最大18コマ（3時間）の動画になる（詳細: 8-7） |
| 時刻が正確に | 配信時刻からの推定をやめ、公式の観測時刻を使用。「約」表記を削除 |
| コード削減 | キー不要のまま、取得・透過・保存の処理約120行を削除 |
| 新規リポジトリ | `masauehr/taiwan-radar-frames`（公開）。GitHub Actionsが10分ごとに最新画像を透過処理して追加し、過去の格子データ（O-A0059-001）で穴埋めする。APIキーはGitHub secretのみ |

### 2026-11-07 レーダー・衛星タブに台湾観測（地上観測）を追加

#### レーダー・衛星タブ（radarHtml.ts）

| 改修 | 内容 |
|------|------|
| [台湾観測]ボタン追加 | 中央氣象署 `O-A0003-001`（10分観測・363局）をアメダスと同じ見た目で表示。キー不要の公開S3 JSONを10分ごとに取得（詳細: 8-8） |
| 種別連動 | 風・気温・露点温度・湿度は既存の種別選択と連動。「当日雨量（台湾のみ）」を選択肢に追加 |
| 気圧は対象外 | `AirPressure` が測站気圧（海面気圧でない）のため |
| 出典表示 | 「台湾観測: 提供機關／交通部中央氣象署」を地図右下に表示 |

### 2026-11-07 レーダー・衛星タブに台湾レーダーを追加

#### レーダー・衛星タブ（radarHtml.ts）

| 改修 | 内容 |
|------|------|
| [台湾]ボタン追加 | 中央氣象署の雷達整合回波圖（`O-A0058-001`）を `twPane` に `L.imageOverlay` で重畳。衛星・気象庁レーダーと重ね合わせ可能（詳細: 8-7） |
| ブラウザ内蓄積 | 過去画像APIが無いため、ON中に5分ごと最新画像を取得し1000pxに縮小、IndexedDBに最大13枚・3時間分を保持 |
| 透過処理 | 不透明な元画像の灰色背景・格子・文字・凡例を彩度で透明化（`twKeyOut`） |
| 時刻合わせ | Last-Modified−7分を10分切捨てで観測時刻を推定し、日本側フレームに最も近い1枚を表示（差15分超は非表示） |
| 出典表示 | 「提供機關／交通部中央氣象署 雷達整合回波圖」を地図右下に表示（規約上の義務） |
| `.gitignore` | `.env`・`.env.*` を除外対象に追加 |

### 2026-09-30 キキクルタブに標高地図・重ねるハザードマップレイヤーを追加

#### キキクルタブ（kikikuruHtml.ts）

| 改修 | 内容 |
|------|------|
| 標高地図ボタン追加 | 国土地理院「色別標高図」（`cyberjapandata.gsi.go.jp/xyz/relief/`）を追加し、淡色ベース地図と`addTo`/`removeLayer`で排他切替（詳細: 10-12） |
| 重ねるハザードマップ3ボタン追加 | 国交省「重ねるハザードマップ」の洪水浸水想定区域・土砂災害警戒区域（土石流/急傾斜地/地すべりを1ボタンでグルーピング）・津波浸水想定をタイル重畳表示。専用に`hazardPane`（zIndex=220）を新設（詳細: 10-12） |
| 国土数値情報は見送り | shapefile/GeoJSON静的配布でXYZタイル未提供のため、動的重畳には事前変換作業が別途必要と判断し今回は対象外 |

### 2026-09-28 出典表記の追加・CARTO APIキー対応

#### 全タブ共通

| 改修 | 内容 |
|------|------|
| 気象庁データの出典表記追加 | レーダー・衛星タブ（`radarHtml.ts`）とキキクルタブ（`kikikuruHtml.ts`）で、地図タイル提供元（CartoDB/国土地理院）のattributionのみで気象庁データ自体の出典表記が欠けていたため、`| データ: 気象庁` を追加 |

#### レーダー・衛星タブ（radarHtml.ts）

| 改修 | 内容 |
|------|------|
| CARTO APIキー対応 | CARTOが2026-08-28頃にポリシー変更し、キーなしタイルリクエストに「API KEY REQUIRED」の透かしが入るようになったため、無料APIキーを取得しタイルURLに `?key={key}` を付与（詳細は「8-6. ベースマップ（Leaflet + CARTO）」参照） |
| attribution表記修正 | 旧社名「CartoDB」→現在の正式社名「CARTO」に修正 |

#### 設定（.claude/settings.json）

| 改修 | 内容 |
|------|------|
| 自動デプロイフックの条件修正 | PostToolUseフックの `"if": "Bash(git *)"` 条件により、`cd ... && git push` のような複合コマンド実行時にフックが発火しない不具合を修正（条件を削除し、フック内部のgrep判定のみで動作するよう変更） |

### 2026-06-26 キキクルビューア機能拡張・地図スタイル変更

#### キキクルタブ（kikikuruHtml.ts）

| 改修 | 内容 |
|------|------|
| ループアニメーション一時停止 | 最新フレームに達した際に 1 秒停止してから先頭に戻るよう変更（`tick()` 内で最終フレーム判定し `delay = 1000`）。最新フレームで止まることで「現在時刻まで描画した」ことが一目でわかるように改善 |
| 起動デフォルト変更 | 起動時の表示レイヤーを「大雨のみ」→「土砂・浸水・洪水（inundFloodMode）」に変更（`visible = { rain_mesh:false, land:true, inund:true, flood:true, radar:false }` + `inundFloodMode = true`） |
| 指定河川洪水予報の表示追加 | JMA 気象庁の指定河川洪水予報約 340 河川を常時水色で表示。危険度 level≥2 の河川を黄/赤/紫/黒の危険度色で上書き描画。参考実装: `/web/webapp/kikikuruViewer` |
| 指定河川の2層構造 | 静的全河川（`map_designated_river` GeoJSON）を常時水色で下層描画し、動的危険度データ（`designated_river` GeoJSON・時刻付き）で level≥2 のみ上書き。静的/動的を完全分離することで「水色が危険度色に上書きされる」問題を解消 |
| 水系名称ラベル表示 | ズーム 8 以上で level≥2 河川の水系名（`properties.name`）を危険度色で表示。`designatedRiverLabelPane`（zIndex:600）に配置してラベルが河川線に隠れないよう前面に固定。8方向テキストシャドウで黒輪郭を付与し視認性を向上 |
| 指定河川の404キャッシュ | `designatedRiverCache[ymdhms] = null` で 404 レスポンスをキャッシュし、同一時刻への無駄なリクエストを抑制 |
| ベースマップを pale に変更 | 地図タイルを `blank`（国土地理院白地図）から `pale`（国土地理院淡色地図）に変更。JMA公式キキクルビューアと同じスタイルに統一 |
| 陸地/海の色を分離 | `pale` タイルに `grayscale(100%) brightness(X)` CSS フィルターを適用し、陸地（元が白→薄灰色）と海（元が薄青→暗い灰色）を視覚的に区別。`.leaflet-container { background: #333333 }` がタイルロード前の海色として機能 |
| 地図明暗フィルター連動 | 「地図暗/中/明」ボタン切替時に `baseLayer.setOpacity()` と CSS filter（brightness）の両方を更新するよう変更 |

**ペイン構成の変更**:

| 追加ペイン | zIndex | 用途 |
|-----------|--------|------|
| `designatedRiverPane` | 300 | 指定河川の線（静的＋動的） |
| `designatedRiverLabelPane` | 600 | 水系名称ラベル（最前面） |

---

### 2026-06-29 アメダス地点インタラクション・クラッシュ対策・間引き優先度改善

#### レーダー・衛星タブ（radarHtml.ts / radar.native.tsx）

| 改修 | 内容 |
|------|------|
| アメダス地点名ホバー表示（新実装） | マーカーに `interactive:false` を維持したままマップレベルの `mousemove` イベントで処理。固定DOMツールチップ（`_amTooltip`）を1つだけ生成して再利用。80ms スロットルで `nearestAmedas()` を呼び、22px以内の最寄り地点名を表示 |
| ダブルクリックで観測ページを開く（PC） | `map.on('dblclick')` でマップレベル検知。25px以内にアメダス地点があれば `L.DomEvent.stop(e)` でズームインをキャンセルし `window.open` でリンクを開く |
| ダブルタップで観測ページを開く（スマホ） | Leaflet の `tap:false` 設定により `dblclick` が発火しないため自前実装。`touchend` で350ms・30px以内の2回タップを検知。`e.preventDefault()` でダブルタップズームを防止 |
| スマホ WebView でのURL開放 | `window.ReactNativeWebView` 検出時は `postMessage({type:'openUrl', url})` を送信。`radar.native.tsx` の `onMessage` ハンドラが `Linking.openURL` で外部ブラウザを起動 |
| ズームアウトクラッシュ対策 | `map.setMinZoom(4→5)` でズームアウト上限を制限。`keepBuffer:2→1` に削減してタイルメモリを圧縮。TileLayer の `minZoom:4→5` も統一 |
| アメダス間引き優先度改善 | humidity優先2パス方式 → elemsスコア（`amedastable.json` の `elems` フィールドで `'1'` の個数）方式に変更。観測要素数が多い主要局（那覇・名護・久米島・糸数等）がズームアウト時も優先表示される |

**背景・経緯**:

初期実装（`<a>` タグ方式）は `interactive:false` 除去 + `<a>` タグラップで実装したが、タップ1回でリンクが開いて使いにくい・メモリ増加の懸念があったため廃止。現実装はマーカー自体を完全非インタラクティブに保ったまま、マップレベルのイベントのみで操作を完結させる。

---

### 2026-06-17 キキクル透過色・高解像度対応

#### キキクルタブ（大雨・土砂・浸水レイヤー）

| 改修 | 内容 |
|------|------|
| PNG 3レイヤーをCanvas GridLayer方式に変更 | 大雨（rain_mesh）・土砂（land）・浸水（inund）をラスタータイルからcanvas GridLayer方式に統一。高解像度（ズーム11以上）でも表示されるよう改善 |
| `calcFetchCoords` 共通関数を実装 | rain_mesh・land・inund・flood全4レイヤーで使用する親タイル座標変換関数を統一実装。奇数ズーム→z-1偶数丸め、nativeMax上限（z=10）適用、scale/quadX/quadY算出を1関数に集約 |
| `mix-blend-mode: multiply` で白背景透過 | canvas個別への設定ではLeaflet paneがstacking contextを作るため地図と合成されない問題に対処。`map.getPane('rainPane').style.mixBlendMode = 'multiply'` のように**paneレベル**で設定することで、気象庁タイルの白背景（非データ領域）が透過し下の地図が見えるよう改善 |
| `getImageData` 廃止 | 従来の白ピクセル除去処理（`getImageData` → pixel操作）はiframe `about:srcdoc`環境のCORS制限（SecurityError）で無効だったため完全廃止。`mix-blend-mode`方式に一本化 |
| 404タイルのキャッシュ化 | 気象庁タイルは危険度のある地域のみ存在するため404は正常。`cache[url] = false`で404確認済みタイルをキャッシュし、毎フレームの無駄なリクエストを防止 |

**技術メモ（透過の仕組み）**:

`mix-blend-mode: multiply` では白（1,1,1）× 地図色 = 地図色となり白背景が消える。Leaflet paneは CSS `transform` により独立した stacking context を持つため、canvas個別ではなくpane要素に設定しないと地図とのブレンドが効かない。

---

### 2026-06-16 コントロールボタン横一列レイアウト変更

#### レーダー+衛星タブ・キキクルタブ共通（radarHtml.ts / kikikuruHtml.ts）

| 改修 | 内容 |
|------|------|
| ボタン横一列化 | コントロール領域のボタンを縦複数行 → 横1行（PC幅）に変更。スマホ幅では自動折り返しで複数行になる |
| CSS変更（2行のみ） | `#controls` を `flex-direction:column` → `flex-direction:row; flex-wrap:wrap; align-items:center` に変更。`.ctrl-row` を `display:contents` にして行ラッパーを透明化 |
| 地図の縦スペース最大化 | ボタン行が1行に収まることで上部コントロール領域の高さが削減され、地図表示領域が広がる |

**技術メモ**: `display:contents` はブラウザのフレックスレイアウト上でラッパー要素を「透明」にする。`ctrl-row` の子要素が直接 `#controls` フレックスコンテナに参加するため、HTML構造を変えずにレイアウトを変更できる。

---

### 2026-06-16 スマホWebアプリ異常終了修正

#### キキクルタブ（Web版・スマホ）

| 改修 | 内容 |
|------|------|
| coastline GeoJSON除去 | `kikikuruHtml.ts` の海岸線GeoJSON（403KB）を `srcDoc` 埋め込みから削除。国土地理院ベースマップが海岸線を内包するため表示上の影響なし。`srcDoc` サイズが 470KB → 約70KB に削減 |
| タイルレイヤーのオンデマンド管理 | 全フレーム（12枚）×4タイプ=48レイヤーを一括 `addTo(map)` → 現フレーム+次フレームのみ管理に変更。同時フェッチ数を最大768タイル→128タイル（1/6）に削減 |
| プリロード対象を縮小 | 再生開始まで「全フレーム完了」待ちだったのを「現フレーム4レイヤー完了」待ちに変更 |
| `showFrame` にオンデマンド生成を実装 | フレーム切替時に現フレームのレイヤーを生成・表示し、前フレームのレイヤーをmap除去。次フレームをopacity=0で先読み（スムーズ再生を維持） |

**症状と原因**:

```
症状: スマホ(Safari/Chrome)でキキクルタブを開くと
      画面が点いたり消えたりを繰り返して異常終了する
      （PCブラウザでは問題なし）

原因:
  ① 470KBのHTML文字列がiframeのsrcDocに渡され
     モバイルブラウザのプロセスメモリ/処理制限に抵触
  ② 48レイヤーが同時にaddTo→数百のPNGを並行フェッチ
     → OOM(メモリ不足)でブラウザタブがクラッシュ
     → 自動リロード → またクラッシュ → ループ
```

### 2026-06-15 タブアイコン刷新・webタブバー修正

#### 全タブ共通

| 改修 | 内容 |
|------|------|
| アイコンサイズ縮小 | 全タブのアイコンを28px → 24pxに縮小 |
| webタブバー高さ修正 | webのみ `tabBarStyle: { height: 60, paddingBottom: 8 }` を適用し、ラベルが画面外に切れる問題を修正（`Platform.OS === 'web'` 条件分岐でiOSには影響なし） |
| 天気予報アイコン変更 | `house.fill`（家） → `cloud.sun.fill`（太陽+雲）。web版は `icon-symbol.tsx` に `'cloud.sun.fill': 'wb-sunny'` マッピングを追加 |
| キキクルアイコン変更 | 道路マップ風PNG → 川の流れ図PNG（S字本流・2支流・流向矢印）に再生成（Python/PIL、4x超解像→84pxリサイズ） |

---

### 2026-06-15 アメダスオーバーレイ追加・拡張

#### レーダー・衛星タブ

| 改修 | 内容 |
|------|------|
| アメダスオーバーレイ実装 | `radarHtml.ts` にアメダス重ね合わせ機能を追加。[アメダス]ボタンでON/OFF、セレクトで12種類の観測要素を切替可能 |
| 対応種別（12種） | 矢羽（風）・気温・露点温度・湿度・気圧・10分/1h/3h/24h雨量・1h/6h/24h降雪 |
| 露点温度 | JMA APIに直接フィールドなし → temp + humidity から Magnus 近似式で計算 |
| 縁取り色の色依存化 | 青系の塗りつぶし色 → 白縁取り、それ以外 → 黒縁取り（暗背景での視認性向上） |
| マーカーサイズ拡大 | 矢羽 14×22px → 18×28px、テキスト 11px → 13px に統一 |
| デフォルトON | `amedasOn=true` に変更、起動時にボタンをアクティブ化 |
| ズーム間引き | ズーム6〜8でグリッド間引き（1.0°/0.5°/0.2°）。humidity観測局を優先する2パス方式（後日elemsスコア方式に改善、→ 2026-06-29節参照） |
| 時刻同期 | `lastAmedasJst` でJST10分バケット変化時のみ再取得（アニメーション中の過剰リクエスト防止） |

### 2026-06-15 洪水キキクルズームバグ修正

#### キキクルタブ（洪水レイヤー）

| 改修 | 内容 |
|------|------|
| 奇数ズーム交互消え修正 | JMA洪水PBFタイルが偶数ズームのみ存在する仕様に対応。奇数ズームでは z-1 の親タイル座標 `(floor(x/2), floor(y/2))` でPBFを取得し、canvas `scale(2,2)` + `translate` で正しいクアドラントを切り出して描画するよう変更 |
| 奇数ズーム他クアドラント混入修正 | クアドラント判定を `(qx≠0 or qy≠0)` から `isOdd` フラグに変更。左上クアドラント（qx=0,qy=0）でも必ず scale(2,2) を適用し、他エリアの河川線が混入しないよう修正 |
| アニメーション中の洪水更新回復 | `L.vectorGrid.protobuf` + `setUrl()` 方式では 1400ms デバウンスが 600ms フレーム間隔より長く更新が止まる問題が判明。canvas GridLayer 方式（その場再描画）に戻し、デバウンスを 50ms 固定に変更 |
| PBFキャッシュ実装 | `floodPbfCache[url]` で取得済みPBFをメモリキャッシュ。同一フレームへの戻り操作・ズーム変化で即時再描画可能 |
| `done` コールバックによるズーム保持 | `createTile(coords, done)` の `done` 呼び出しで Leaflet の `_retainParent` 機構を有効化。新ズームのタイル読み込み中は旧ズームのタイルが保持され、ブランク期間を低減 |
| 既知の制限 | 奇数ズームでは `scale(2,2)` の影響で線幅が約半分になる（今後の検討課題） |

### 2026-06-14 キキクルビューアタブ追加

#### キキクルタブ（新規）

| 改修 | 内容 |
|------|------|
| タブ新規追加 | `kikikuru.tsx / kikikuru.native.tsx / kikikuruHtml.ts` を作成。`_layout.tsx` に3枚目タブとして登録 |
| 大雨・土砂・浸水・洪水レイヤー | JMAキキクルの4種レイヤー（rain_mesh/land/inund/flood）を個別トグル |
| 浸水+洪水同時モード | 1ボタンで浸水・洪水を同時ON/OFFする `inundFloodMode` 実装 |
| 洪水2層構造 | 静的PNG（全河川背景）＋動的PBF（危険度色）の2層構造を実装（JMA公式ビューアと同方式） |
| ベースマップ変更 | CartoDB暗色 → 国土地理院淡色地図（opacity 3段階切替: 地図暗/地図中/地図明） |
| 時間範囲選択 | 1時間/2時間（デフォルト）/3時間 切替 |
| 過去データ再生 | ◀6h/◀1h/1h▶/▶現在 ボタンで過去キキクル閲覧 |
| レーダー重ね合わせ | キキクル画像に降水レーダーを重ねるオプション |
| 位置記憶 | localStorage（`kikikuruState` キー）で最後の地図位置を保存・復元 |
| タブアイコン変更 | View描画 → 地図風PNG画像（`assets/images/kikikuru-icon.png`・84×84px・Python生成）に切り替え |
| 凡例文字色修正 | JMA SVG凡例の「危険度」「低」を黒字固定（黄・白背景での視認性向上）、「高」他は白字 |
| 洪水PBFフレーム同期修正 | `showFrame()` 内で `scheduleFloodToFrame(ymdhms)` を呼ぶよう変更。アニメーションフレームと洪水危険度色が一致しなかった問題を修正（400msデバウンス付き） |

#### 全タブ共通

| 改修 | 内容 |
|------|------|
| Homeタブのラベル変更 | "Home" → "天気予報"（`_layout.tsx` の `title` プロパティ変更） |

### 2026-06-14 レーダーprobe修正

#### レーダー・衛星タブ

| 改修 | 内容 |
|------|------|
| レーダーフレームprobe導入 | 衛星と同様にレーダーも `probeRadar()` で事前存在確認するよう変更 |
| 前半フレーム静止バグ修正 | JMAのnowcデータは約60〜70分しか保持されないため、1時間・3時間レンジで前半フレームが空になる問題を修正 |
| 並行probe | 衛星・レーダーのprobeを並行実行して待ち時間を短縮 |

---

### 2026-05-19 天気予報・レーダー機能拡張

#### レーダー・衛星タブ

| 改修 | 内容 |
|------|------|
| アニメーション時間拡張 | 1時間のみ → 1時間/2時間/3時間を選択可能に |
| デフォルト変更 | 1時間 → 2時間 |
| 過去データ再生 | [◀5h][◀1h][1h▶][▶現在] ボタンで最大5時間前まで遡れるように |
| 過去モード中の自動更新停止 | 過去モード中は autoLoop で再構築をスキップ |
| マップビュー維持 | `goNow()` で `buildFrames(true)` に変更（表示範囲リセットを防止） |
| iPhone黒画面対策 | 動的フレーム数 → 固定12フレーム＋可変ステップ方式（WebKitメモリ超過防止） |
| 降水強度凡例 | [凡例]ボタンで8段階カラースケールをオン/オフ |

#### 天気予報タブ

| 改修 | 内容 |
|------|------|
| お気に入り地点 | 3地点登録・長押し編集・起動時復元（AsyncStorage） |
| 最終地点記憶 | 最後に選んだ地点を AsyncStorage に保存し次回復元 |
| 更新ボタン | 右上に🔄ボタンを追加 |
| 地域拡張 | area.json に合わせて全47都道府県58地点（10セクション）に拡充 |
| デフォルト変更 | 沖縄本島・東京・大阪の3地点をデフォルトお気に入りに |
| サブ地域切替 | class10s レベルのサブ地域を取得し、複数ある場合に切替バーを表示 |
| 安全なインデックス参照 | サブ地域数が異なる場合のクラッシュを防ぐ `cap()` 関数を追加 |

---

*最終更新: 2026-06-29（アメダス地点名ホバー・ダブルクリック/ダブルタップ実装、ズームクラッシュ対策、間引き優先度改善）*
