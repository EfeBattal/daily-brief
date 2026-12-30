import type { Digest, RankedArticle } from "./types.js";

/** Assemble the digest for the given moment. */
export function buildDigest(articles: RankedArticle[], now: Date = new Date()): Digest {
    const date = now.toISOString().slice(0, 10);
    return {
        date,
        markdown: renderDigestMarkdown(articles, date),
        storyCount: articles.length,
    };
}

/** Render ranked articles as the markdown body of a digest. */
export function renderDigestMarkdown(articles: RankedArticle[], date: string): string {
    const header = `# Daily Brief — ${date}`;
    return [header, ...articles.map(renderArticle)].join("\n\n");
}

function renderArticle(article: RankedArticle): string {
    const meta = `*${article.source} — ${article.publishedAt.toISOString()}*`;
    const body = article.description ? `\n\n${article.description}` : "";
    return `## ${article.title}\n\n${meta}${body}\n\n[Read the full story →](${article.url})`;
}
