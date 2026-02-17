const BASE_URL = "https://laws.e-gov.go.jp/api/2";

export interface LawSearchResult {
	total_count: number;
	sentence_count: number;
	next_offset: number | null;
	items: LawSearchItem[];
}

export interface LawSearchSentence {
	position: string;
	text: string;
}

export interface LawSearchItem {
	law_info: {
		law_type: string;
		law_id: string;
		law_num: string;
	};
	revision_info: {
		law_revision_id: string;
		law_title: string;
		law_title_kana: string;
		abbrev: string;
		category: string;
	};
	sentences?: LawSearchSentence[];
}

export interface LawContent {
	law_info: {
		law_type: string;
		law_id: string;
		law_num: string;
	};
	revision_info: {
		law_revision_id: string;
		law_title: string;
	};
	law_full_text: unknown;
}

export async function searchLaws(
	keyword: string,
	limit = 100,
	offset = 0,
): Promise<LawSearchResult> {
	const params = new URLSearchParams({
		keyword,
		limit: String(limit),
		offset: String(offset),
	});
	const response = await fetch(`${BASE_URL}/keyword?${params}`, {
		headers: { accept: "application/json" },
	});
	if (!response.ok) {
		throw new Error(
			`e-Gov API error: ${response.status} ${response.statusText}`,
		);
	}
	return response.json();
}

export async function getLawContent(
	lawId: string,
	elm?: string,
): Promise<LawContent> {
	const url = elm
		? `${BASE_URL}/law_data/${lawId}?elm=${encodeURIComponent(elm)}`
		: `${BASE_URL}/law_data/${lawId}`;
	const response = await fetch(url, {
		headers: { accept: "application/json" },
	});
	if (!response.ok) {
		throw new Error(
			`e-Gov API error: ${response.status} ${response.statusText}`,
		);
	}
	return response.json();
}
