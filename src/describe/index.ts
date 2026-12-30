import { errorMessage } from "../errors.js";
import type { FetchText } from "../http.js";
import type { Article } from "../types.js";
import { extractDescription } from "./page.js";

/** Meta tags sit at the top of the page, so the first part is all that is needed. */
const REQUEST = { accept: "text/html", timeoutMs: 10_000, maxBytes: 500_000 };

/**
 * Fill in missing descriptions from the articles' own pages. A page that cannot be read
 * leaves its article without one, because a guess would be worse than a bare headline.
 */
export function describeArticles<T extends Article>(
    articles: T[],
    fetchText: FetchText,
): Promise<T[]> {
    return Promise.all(
        articles.map(async (article) => {
            if (article.description) return article;
            try {
                const html = await fetchText(article.url, REQUEST);
                return { ...article, description: extractDescription(html) };
            } catch (error) {
                console.warn(`[describe] ${article.url}: ${errorMessage(error)}`);
                return article;
            }
        }),
    );
}
