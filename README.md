# laws-api-mcp

e-Gov法令APIを利用した Model Context Protocol (MCP) サーバーです。
AIアシスタントが日本の法令を検索・参照できるようにするツールを提供します。

本ソフトウェアは、デジタル庁が提供する [e-Gov法令API](https://laws.e-gov.go.jp/api/2/swagger-ui) を利用しています。

## セットアップ

[Bun](https://bun.sh/) が必要です。

```bash
bun install
```

## 提供ツール

### search_laws

e-Gov法令APIを使って法令をキーワード検索します。

| パラメータ | 型 | 必須 | 説明 |
|---|---|---|---|
| keyword | string | はい | 検索キーワード |
| limit | number | いいえ | 取得件数（1-100、デフォルト100） |
| offset | number | いいえ | 取得開始位置（デフォルト0） |

### get_law_content

法令の全文を取得します。`search_laws` で得た `law_revision_id` を `law_id` として指定してください。

| パラメータ | 型 | 必須 | 説明 |
|---|---|---|---|
| law_id | string | はい | 法令ID（law_revision_id） |

## 検索式の書き方

`keyword` パラメータでは以下の演算子が使えます:

- **AND検索**: スペース区切りまたは `AND` 演算子（例: `個人情報 保護`）
- **OR検索**: `OR` 演算子（例: `著作権 OR 特許`）
- **NOT検索**: `NOT` 演算子（例: `税法 NOT 消費税`）
- **組み合わせ**: 括弧で優先度を指定（例: `(著作権 OR 特許) AND 侵害`）

## Claude Desktop での設定

`claude_desktop_config.json` に以下を追加してください:

```json
{
  "mcpServers": {
    "laws-api": {
      "command": "bun",
      "args": ["run", "/path/to/laws-api-mcp/src/index.ts"]
    }
  }
}
```

## 開発

```bash
# 依存関係のインストール
bun install

# テスト実行
bun test

# リント
bun run lint

# フォーマット
bun run format
```

## ライセンス

MIT License - 詳細は [LICENSE](./LICENSE) を参照してください。
