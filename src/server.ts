import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getLawContent, searchLaws } from "./lib/api-client.js";

export function createServer(): McpServer {
	const server = new McpServer({
		name: "laws-api-mcp",
		version: "1.0.0",
	});

	server.tool(
		"search_laws",
		"e-Gov法令APIを使って法令をキーワード検索します。AND/OR/NOT演算子が使えます。",
		{
			keyword: z
				.string()
				.describe(
					"検索キーワード。AND/OR/NOT演算子、括弧による組み合わせが可能",
				),
			limit: z
				.number()
				.int()
				.min(1)
				.max(100)
				.default(100)
				.describe("取得件数（1-100、デフォルト100）"),
			offset: z
				.number()
				.int()
				.min(0)
				.default(0)
				.describe("取得開始位置（デフォルト0）"),
		},
		async ({ keyword, limit, offset }) => {
			try {
				const result = await searchLaws(keyword, limit, offset);
				const summary = result.items.map((item) => ({
					law_revision_id: item.revision_info.law_revision_id,
					law_title: item.revision_info.law_title,
					category: item.revision_info.category,
				}));
				return {
					content: [
						{
							type: "text" as const,
							text: JSON.stringify(
								{
									total_count: result.total_count,
									next_offset: result.next_offset,
									items: summary,
								},
								null,
								2,
							),
						},
					],
				};
			} catch (error) {
				return {
					content: [
						{
							type: "text" as const,
							text: `検索エラー: ${error instanceof Error ? error.message : String(error)}`,
						},
					],
					isError: true,
				};
			}
		},
	);

	server.tool(
		"get_law_content",
		"e-Gov法令APIを使って法令の全文を取得します。search_lawsで得たlaw_revision_idをlaw_idとして指定してください。",
		{
			law_id: z.string().describe("法令ID（law_revision_id）"),
			elm: z
				.string()
				.optional()
				.describe(
					"取得する法令要素（例: Article_1, Chapter_2）。指定すると部分取得できる",
				),
		},
		async ({ law_id, elm }) => {
			try {
				const result = await getLawContent(law_id, elm);
				return {
					content: [
						{
							type: "text" as const,
							text: JSON.stringify(result, null, 2),
						},
					],
				};
			} catch (error) {
				return {
					content: [
						{
							type: "text" as const,
							text: `法令取得エラー: ${error instanceof Error ? error.message : String(error)}`,
						},
					],
					isError: true,
				};
			}
		},
	);

	return server;
}
