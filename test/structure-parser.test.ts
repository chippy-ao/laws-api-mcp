import { describe, expect, test } from "bun:test";
import {
	type LawStructure,
	extractStructure,
} from "../src/lib/structure-parser";

describe("extractStructure", () => {
	test("章のない法令（公衆浴場法タイプ）の構造を抽出", () => {
		const lawFullText = {
			tag: "Law",
			attr: { Era: "Showa", Lang: "ja", LawType: "Act" },
			children: [
				{
					tag: "LawNum",
					attr: {},
					children: ["昭和二十三年法律第百三十九号"],
				},
				{
					tag: "LawBody",
					attr: {},
					children: [
						{
							tag: "LawTitle",
							attr: { Kana: "こうしゅうよくじょうほう" },
							children: ["公衆浴場法"],
						},
						{
							tag: "MainProvision",
							attr: {},
							children: [
								{
									tag: "Article",
									attr: { Num: "1" },
									children: [
										{
											tag: "ArticleTitle",
											attr: {},
											children: ["第一条"],
										},
										{
											tag: "Paragraph",
											attr: { Num: "1" },
											children: [],
										},
									],
								},
								{
									tag: "Article",
									attr: { Num: "2" },
									children: [
										{
											tag: "ArticleTitle",
											attr: {},
											children: ["第二条"],
										},
										{
											tag: "Paragraph",
											attr: { Num: "1" },
											children: [],
										},
									],
								},
								{
									tag: "Article",
									attr: { Num: "3" },
									children: [
										{
											tag: "ArticleTitle",
											attr: {},
											children: ["第三条"],
										},
									],
								},
							],
						},
					],
				},
			],
		};

		const result = extractStructure(lawFullText);

		expect(result.law_title).toBe("公衆浴場法");
		expect(result.structure).toHaveLength(3);
		expect(result.structure[0]).toEqual({
			elm: "Article_1",
			title: "第一条",
		});
		expect(result.structure[1]).toEqual({
			elm: "Article_2",
			title: "第二条",
		});
		expect(result.structure[2]).toEqual({
			elm: "Article_3",
			title: "第三条",
		});
	});

	test("編・章・節のある法令の階層構造を抽出", () => {
		const lawFullText = {
			tag: "Law",
			attr: {},
			children: [
				{
					tag: "LawBody",
					attr: {},
					children: [
						{
							tag: "LawTitle",
							attr: {},
							children: ["民法"],
						},
						{
							tag: "MainProvision",
							attr: {},
							children: [
								{
									tag: "Part",
									attr: { Num: "1" },
									children: [
										{
											tag: "PartTitle",
											attr: {},
											children: ["第一編　総則"],
										},
										{
											tag: "Chapter",
											attr: { Num: "1" },
											children: [
												{
													tag: "ChapterTitle",
													attr: {},
													children: ["第一章　通則"],
												},
												{
													tag: "Article",
													attr: { Num: "1" },
													children: [
														{
															tag: "ArticleCaption",
															attr: {},
															children: ["（基本原則）"],
														},
														{
															tag: "ArticleTitle",
															attr: {},
															children: ["第一条"],
														},
													],
												},
											],
										},
										{
											tag: "Chapter",
											attr: { Num: "2" },
											children: [
												{
													tag: "ChapterTitle",
													attr: {},
													children: ["第二章　人"],
												},
												{
													tag: "Section",
													attr: { Num: "1" },
													children: [
														{
															tag: "SectionTitle",
															attr: {},
															children: ["第一節　権利能力"],
														},
														{
															tag: "Article",
															attr: { Num: "3" },
															children: [
																{
																	tag: "ArticleTitle",
																	attr: {},
																	children: ["第三条"],
																},
															],
														},
													],
												},
											],
										},
									],
								},
							],
						},
					],
				},
			],
		};

		const result = extractStructure(lawFullText);

		expect(result.law_title).toBe("民法");
		expect(result.structure).toHaveLength(1);

		const part1 = result.structure[0];
		expect(part1.elm).toBe("Part_1");
		expect(part1.title).toBe("第一編　総則");
		expect(part1.children).toHaveLength(2);

		const chapter1 = part1.children?.[0];
		expect(chapter1.elm).toBe("Chapter_1");
		expect(chapter1.title).toBe("第一章　通則");
		expect(chapter1.children).toHaveLength(1);
		expect(chapter1.children?.[0]).toEqual({
			elm: "Article_1",
			title: "第一条（基本原則）",
		});

		const chapter2 = part1.children?.[1];
		expect(chapter2.elm).toBe("Chapter_2");
		expect(chapter2.title).toBe("第二章　人");
		expect(chapter2.children).toHaveLength(1);

		const section1 = chapter2.children?.[0];
		expect(section1.elm).toBe("Section_1");
		expect(section1.title).toBe("第一節　権利能力");
		expect(section1.children).toHaveLength(1);
		expect(section1.children?.[0]).toEqual({
			elm: "Article_3",
			title: "第三条",
		});
	});

	test("ArticleCaptionがある場合はタイトルに結合", () => {
		const lawFullText = {
			tag: "Law",
			attr: {},
			children: [
				{
					tag: "LawBody",
					attr: {},
					children: [
						{
							tag: "LawTitle",
							attr: {},
							children: ["テスト法"],
						},
						{
							tag: "MainProvision",
							attr: {},
							children: [
								{
									tag: "Article",
									attr: { Num: "1" },
									children: [
										{
											tag: "ArticleCaption",
											attr: {},
											children: ["（目的）"],
										},
										{
											tag: "ArticleTitle",
											attr: {},
											children: ["第一条"],
										},
									],
								},
								{
									tag: "Article",
									attr: { Num: "2" },
									children: [
										{
											tag: "ArticleTitle",
											attr: {},
											children: ["第二条"],
										},
									],
								},
							],
						},
					],
				},
			],
		};

		const result = extractStructure(lawFullText);

		expect(result.structure[0].title).toBe("第一条（目的）");
		expect(result.structure[1].title).toBe("第二条");
	});

	test("law_full_textがnullの場合は空の構造を返す", () => {
		const result = extractStructure(null);

		expect(result).toEqual({
			law_title: "",
			structure: [],
		});
	});

	test("law_full_textがundefinedの場合は空の構造を返す", () => {
		const result = extractStructure(undefined);

		expect(result).toEqual({
			law_title: "",
			structure: [],
		});
	});

	test("Subsection（款）とDivision（目）の階層も抽出", () => {
		const lawFullText = {
			tag: "Law",
			attr: {},
			children: [
				{
					tag: "LawBody",
					attr: {},
					children: [
						{
							tag: "LawTitle",
							attr: {},
							children: ["テスト法"],
						},
						{
							tag: "MainProvision",
							attr: {},
							children: [
								{
									tag: "Chapter",
									attr: { Num: "1" },
									children: [
										{
											tag: "ChapterTitle",
											attr: {},
											children: ["第一章　総則"],
										},
										{
											tag: "Section",
											attr: { Num: "1" },
											children: [
												{
													tag: "SectionTitle",
													attr: {},
													children: ["第一節　通則"],
												},
												{
													tag: "Subsection",
													attr: { Num: "1" },
													children: [
														{
															tag: "SubsectionTitle",
															attr: {},
															children: ["第一款　定義"],
														},
														{
															tag: "Division",
															attr: { Num: "1" },
															children: [
																{
																	tag: "DivisionTitle",
																	attr: {},
																	children: ["第一目　総論"],
																},
																{
																	tag: "Article",
																	attr: { Num: "1" },
																	children: [
																		{
																			tag: "ArticleTitle",
																			attr: {},
																			children: ["第一条"],
																		},
																	],
																},
															],
														},
													],
												},
											],
										},
									],
								},
							],
						},
					],
				},
			],
		};

		const result = extractStructure(lawFullText);

		const chapter = result.structure[0];
		expect(chapter.elm).toBe("Chapter_1");
		expect(chapter.title).toBe("第一章　総則");

		const section = chapter.children?.[0];
		expect(section.elm).toBe("Section_1");
		expect(section.title).toBe("第一節　通則");

		const subsection = section.children?.[0];
		expect(subsection.elm).toBe("Subsection_1");
		expect(subsection.title).toBe("第一款　定義");

		const division = subsection.children?.[0];
		expect(division.elm).toBe("Division_1");
		expect(division.title).toBe("第一目　総論");

		const article = division.children?.[0];
		expect(article.elm).toBe("Article_1");
		expect(article.title).toBe("第一条");
	});
});
