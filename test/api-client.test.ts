import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import { getLawContent, searchLaws } from "../src/lib/api-client";

describe("searchLaws", () => {
	const originalFetch = globalThis.fetch;

	afterEach(() => {
		globalThis.fetch = originalFetch;
	});

	test("キーワード検索で正しいURLにリクエストを送る", async () => {
		const mockResponse: Response = new Response(
			JSON.stringify({
				total_count: 1,
				sentence_count: 5,
				next_offset: null,
				items: [
					{
						law_info: {
							law_type: "Act",
							law_id: "123",
							law_num: "法律第一号",
						},
						revision_info: {
							law_revision_id: "rev-123",
							law_title: "テスト法",
							law_title_kana: "テストホウ",
							abbrev: "",
							category: "法律",
						},
					},
				],
			}),
			{ status: 200 },
		);

		let capturedUrl = "";
		let capturedHeaders: HeadersInit | undefined;
		globalThis.fetch = mock(
			async (input: string | URL | Request, init?: RequestInit) => {
				capturedUrl = input.toString();
				capturedHeaders = init?.headers;
				return mockResponse;
			},
		) as typeof fetch;

		const result = await searchLaws("テスト");

		expect(capturedUrl).toBe(
			"https://laws.e-gov.go.jp/api/2/keyword?keyword=%E3%83%86%E3%82%B9%E3%83%88&limit=100&offset=0",
		);
		expect(capturedHeaders).toEqual({ accept: "application/json" });
		expect(result.total_count).toBe(1);
		expect(result.items).toHaveLength(1);
		expect(result.items[0].revision_info.law_title).toBe("テスト法");
	});

	test("limit/offsetを指定できる", async () => {
		const mockResponse = new Response(
			JSON.stringify({
				total_count: 50,
				sentence_count: 100,
				next_offset: 20,
				items: [],
			}),
			{ status: 200 },
		);

		let capturedUrl = "";
		globalThis.fetch = mock(async (input: string | URL | Request) => {
			capturedUrl = input.toString();
			return mockResponse;
		}) as typeof fetch;

		await searchLaws("法律", 10, 20);

		expect(capturedUrl).toContain("limit=10");
		expect(capturedUrl).toContain("offset=20");
	});

	test("日本語キーワードがURLエンコードされる", async () => {
		const mockResponse = new Response(
			JSON.stringify({
				total_count: 0,
				sentence_count: 0,
				next_offset: null,
				items: [],
			}),
			{ status: 200 },
		);

		let capturedUrl = "";
		globalThis.fetch = mock(async (input: string | URL | Request) => {
			capturedUrl = input.toString();
			return mockResponse;
		}) as typeof fetch;

		await searchLaws("個人情報保護");

		expect(capturedUrl).toContain(
			"keyword=%E5%80%8B%E4%BA%BA%E6%83%85%E5%A0%B1%E4%BF%9D%E8%AD%B7",
		);
	});

	test("sentences情報が含まれるレスポンスをパースできる", async () => {
		const mockResponse = new Response(
			JSON.stringify({
				total_count: 1,
				sentence_count: 2,
				next_offset: null,
				items: [
					{
						law_info: {
							law_type: "Act",
							law_id: "123",
							law_num: "法律第一号",
						},
						revision_info: {
							law_revision_id: "rev-123",
							law_title: "テスト法",
							law_title_kana: "テストホウ",
							abbrev: "",
							category: "法律",
						},
						sentences: [
							{
								position: "mainprovision",
								text: "これは<span>テスト</span>の条文です。",
							},
							{
								position: "supplprovision",
								text: "附則の<span>テスト</span>です。",
							},
						],
					},
				],
			}),
			{ status: 200 },
		);

		globalThis.fetch = mock(async () => mockResponse) as typeof fetch;

		const result = await searchLaws("テスト");

		expect(result.items[0].sentences).toHaveLength(2);
		expect(result.items[0].sentences?.[0].position).toBe("mainprovision");
		expect(result.items[0].sentences?.[0].text).toBe(
			"これは<span>テスト</span>の条文です。",
		);
		expect(result.items[0].sentences?.[1].position).toBe("supplprovision");
	});

	test("sentences情報がない場合も正常にパースできる（後方互換）", async () => {
		const mockResponse = new Response(
			JSON.stringify({
				total_count: 1,
				sentence_count: 0,
				next_offset: null,
				items: [
					{
						law_info: {
							law_type: "Act",
							law_id: "123",
							law_num: "法律第一号",
						},
						revision_info: {
							law_revision_id: "rev-123",
							law_title: "テスト法",
							law_title_kana: "テストホウ",
							abbrev: "",
							category: "法律",
						},
					},
				],
			}),
			{ status: 200 },
		);

		globalThis.fetch = mock(async () => mockResponse) as typeof fetch;

		const result = await searchLaws("テスト");

		expect(result.items[0].sentences).toBeUndefined();
	});

	test("APIエラー時に例外をスローする", async () => {
		const mockResponse = new Response("Internal Server Error", {
			status: 500,
			statusText: "Internal Server Error",
		});

		globalThis.fetch = mock(async () => mockResponse) as typeof fetch;

		expect(searchLaws("テスト")).rejects.toThrow(
			"e-Gov API error: 500 Internal Server Error",
		);
	});
});

describe("getLawContent", () => {
	const originalFetch = globalThis.fetch;

	afterEach(() => {
		globalThis.fetch = originalFetch;
	});

	test("法令IDで正しいURLにリクエストを送る", async () => {
		const mockResponse = new Response(
			JSON.stringify({
				law_info: {
					law_type: "Act",
					law_id: "123",
					law_num: "法律第一号",
				},
				revision_info: {
					law_revision_id: "rev-123",
					law_title: "テスト法",
				},
				law_full_text: { content: "法令本文" },
			}),
			{ status: 200 },
		);

		let capturedUrl = "";
		let capturedHeaders: HeadersInit | undefined;
		globalThis.fetch = mock(
			async (input: string | URL | Request, init?: RequestInit) => {
				capturedUrl = input.toString();
				capturedHeaders = init?.headers;
				return mockResponse;
			},
		) as typeof fetch;

		const result = await getLawContent("123");

		expect(capturedUrl).toBe("https://laws.e-gov.go.jp/api/2/law_data/123");
		expect(capturedHeaders).toEqual({ accept: "application/json" });
		expect(result.law_info.law_id).toBe("123");
		expect(result.revision_info.law_title).toBe("テスト法");
		expect(result.law_full_text).toEqual({ content: "法令本文" });
	});

	test("elm指定時にクエリパラメータが付与される", async () => {
		const mockResponse = new Response(
			JSON.stringify({
				law_info: {
					law_type: "Act",
					law_id: "123",
					law_num: "法律第一号",
				},
				revision_info: {
					law_revision_id: "rev-123",
					law_title: "テスト法",
				},
				law_full_text: { content: "法令本文" },
			}),
			{ status: 200 },
		);

		let capturedUrl = "";
		globalThis.fetch = mock(async (input: string | URL | Request) => {
			capturedUrl = input.toString();
			return mockResponse;
		}) as typeof fetch;

		await getLawContent("123", "Article_1");

		expect(capturedUrl).toBe(
			"https://laws.e-gov.go.jp/api/2/law_data/123?elm=Article_1",
		);
	});

	test("elm未指定時はクエリパラメータなし（後方互換）", async () => {
		const mockResponse = new Response(
			JSON.stringify({
				law_info: {
					law_type: "Act",
					law_id: "123",
					law_num: "法律第一号",
				},
				revision_info: {
					law_revision_id: "rev-123",
					law_title: "テスト法",
				},
				law_full_text: { content: "法令本文" },
			}),
			{ status: 200 },
		);

		let capturedUrl = "";
		globalThis.fetch = mock(async (input: string | URL | Request) => {
			capturedUrl = input.toString();
			return mockResponse;
		}) as typeof fetch;

		await getLawContent("123");

		expect(capturedUrl).toBe("https://laws.e-gov.go.jp/api/2/law_data/123");
	});

	test("APIエラー時に例外をスローする", async () => {
		const mockResponse = new Response("Not Found", {
			status: 404,
			statusText: "Not Found",
		});

		globalThis.fetch = mock(async () => mockResponse) as typeof fetch;

		expect(getLawContent("nonexistent")).rejects.toThrow(
			"e-Gov API error: 404 Not Found",
		);
	});
});
