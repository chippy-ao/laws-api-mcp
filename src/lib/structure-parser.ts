export interface StructureNode {
	elm: string;
	title: string;
	children?: StructureNode[];
}

export interface LawStructure {
	law_title: string;
	structure: StructureNode[];
}

interface LawNode {
	tag: string;
	attr?: Record<string, string>;
	children?: (LawNode | string)[];
}

const CONTAINER_TAGS = [
	"Part",
	"Chapter",
	"Section",
	"Subsection",
	"Division",
] as const;

const TITLE_TAG_MAP: Record<string, string> = {
	Part: "PartTitle",
	Chapter: "ChapterTitle",
	Section: "SectionTitle",
	Subsection: "SubsectionTitle",
	Division: "DivisionTitle",
};

function getChildNodes(node: LawNode): LawNode[] {
	return (node.children ?? []).filter(
		(c): c is LawNode => typeof c === "object" && c !== null,
	);
}

function getChildByTag(node: LawNode, tag: string): LawNode | undefined {
	return getChildNodes(node).find((c) => c.tag === tag);
}

function getTextContent(node: LawNode): string {
	return (node.children ?? [])
		.filter((c): c is string => typeof c === "string")
		.join("");
}

function extractArticleTitle(article: LawNode): string {
	const titleNode = getChildByTag(article, "ArticleTitle");
	const captionNode = getChildByTag(article, "ArticleCaption");

	const titleText = titleNode ? getTextContent(titleNode) : "";
	const captionText = captionNode ? getTextContent(captionNode) : "";

	return captionText ? `${titleText}${captionText}` : titleText;
}

function processArticle(article: LawNode): StructureNode {
	const num = article.attr?.Num ?? "";
	return {
		elm: `Article_${num}`,
		title: extractArticleTitle(article),
	};
}

function processContainer(container: LawNode): StructureNode {
	const tag = container.tag;
	const num = container.attr?.Num ?? "";
	const titleTag = TITLE_TAG_MAP[tag];
	const titleNode = titleTag ? getChildByTag(container, titleTag) : undefined;
	const title = titleNode ? getTextContent(titleNode) : "";

	const children: StructureNode[] = [];

	// Process nested containers and articles in order
	for (const child of getChildNodes(container)) {
		if (child.tag === "Article") {
			children.push(processArticle(child));
		} else if ((CONTAINER_TAGS as readonly string[]).includes(child.tag)) {
			children.push(processContainer(child));
		}
	}

	const node: StructureNode = {
		elm: `${tag}_${num}`,
		title,
	};

	if (children.length > 0) {
		node.children = children;
	}

	return node;
}

// biome-ignore lint/suspicious/noExplicitAny: e-Gov API JSON is untyped
export function extractStructure(lawFullText: any): LawStructure {
	if (!lawFullText) {
		return { law_title: "", structure: [] };
	}

	const law = lawFullText as LawNode;
	const lawBody = getChildByTag(law, "LawBody");
	if (!lawBody) {
		return { law_title: "", structure: [] };
	}

	const lawTitleNode = getChildByTag(lawBody, "LawTitle");
	const lawTitle = lawTitleNode ? getTextContent(lawTitleNode) : "";

	const mainProvision = getChildByTag(lawBody, "MainProvision");
	if (!mainProvision) {
		return { law_title: lawTitle, structure: [] };
	}

	const structure: StructureNode[] = [];

	for (const child of getChildNodes(mainProvision)) {
		if (child.tag === "Article") {
			structure.push(processArticle(child));
		} else if ((CONTAINER_TAGS as readonly string[]).includes(child.tag)) {
			structure.push(processContainer(child));
		}
	}

	return { law_title: lawTitle, structure };
}
