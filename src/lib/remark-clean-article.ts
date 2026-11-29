interface MdNode {
    type: string;
    depth?: number;
    value?: string;
    children?: MdNode[];
}

interface VFileLike {
    path?: string;
    history?: string[];
    data?: {
        astro?: {
            frontmatter?: Record<string, unknown>;
        };
    };
}

function textContent(node: MdNode): string {
    if (typeof node.value === 'string') return node.value;
    if (!Array.isArray(node.children)) return '';
    return node.children.map(textContent).join('');
}

function isArticleFile(file?: VFileLike): boolean {
    const filePath = file?.path ?? file?.history?.[0] ?? '';
    return /(?:^|[/\\])article[/\\]/i.test(filePath);
}

/**
 * Strip duplicate leading H1 titles (rendered by the article template),
 * empty spacer headings (`###`), and legacy `layout: article` frontmatter
 * from article Markdown/MDX ASTs.
 */
export function remarkCleanArticle() {
    return (tree: MdNode, file?: VFileLike) => {
        if (!Array.isArray(tree.children)) return;
        const stripLeadingH1 = !file || isArticleFile(file);
        if (stripLeadingH1) {
            const frontmatter = file?.data?.astro?.frontmatter;
            if (frontmatter?.layout === 'article') {
                frontmatter.layout = undefined;
            }
        }
        let strippedH1 = false;

        tree.children = tree.children.filter((node, index) => {
            if (node.type !== 'heading') return true;
            if (!textContent(node).trim()) return false;
            if (
                stripLeadingH1 &&
                !strippedH1 &&
                node.depth === 1 &&
                index === 0
            ) {
                strippedH1 = true;
                return false;
            }
            return true;
        });
    };
}
