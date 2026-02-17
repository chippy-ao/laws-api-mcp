# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

e-Gov法令APIを利用したMCPサーバー。AIアシスタントが日本の法令を検索・参照するための `search_laws` / `get_law_content` / `get_law_structure` ツールを提供する。

## 開発コマンド

```bash
bun install          # 依存関係インストール
bun test             # テスト実行
bun run lint         # リント（biome check .）
bun run format       # フォーマット（biome format --write .）
bun run start        # MCPサーバー起動（stdio transport）
```

## アーキテクチャ

- **ランタイム**: Bun（Node.jsではない）
- **MCP SDK**: `@modelcontextprotocol/sdk` の `McpServer` クラスを使用
- **リンター/フォーマッター**: Biome

### レイヤー構成

```
src/index.ts          … エントリーポイント。StdioServerTransportでMCPサーバーを起動
src/server.ts              … createServer()でMcpServerインスタンスを生成し、ツール（search_laws, get_law_content, get_law_structure）を登録
src/lib/api-client.ts      … e-Gov法令API（https://laws.e-gov.go.jp/api/2）へのHTTPクライアント
src/lib/structure-parser.ts … 法令JSONツリーから目次構造を抽出するパーサー
```

`server.ts` がツール定義とAPIクライアントの橋渡しを行う。ツールのバリデーションは Zod スキーマで `server.tool()` に直接定義。

### テスト

- テストランナー: `bun:test`
- テストファイル: `test/` ディレクトリ配下
- fetchモックパターン: `globalThis.fetch` を `mock()` で差し替え、`afterEach` で復元

### e-Gov法令API

- ベースURL: `https://laws.e-gov.go.jp/api/2`
- キーワード検索: `GET /keyword?keyword=...&limit=...&offset=...`
- 法令全文取得: `GET /law_data/{lawRevisionId}`
- 法令部分取得: `GET /law_data/{lawRevisionId}?elm=Article_1` （elm で章・条単位の取得が可能）
- レスポンスは `accept: application/json` ヘッダーで取得
