import { parse as parseHtml } from "node-html-parser";
import Parser from "rss-parser";
import { collapseWhitespace } from "../text.js";
import type { Article } from "../types.js";
import { parseWebUrl } from "./url.js";

const parser = new Parser();

/** hnrss.org fills descriptions with these lines, which say nothing about the story. */
const HNRSS_METADATA = /^(Article URL|Comments URL|Points|# Comments):.*$/gm;

const LINK = /https?:\/\/\S+/g;

/** Formatting tags that some publishers leave in headlines. */
const INLINE_TAG = /<\/?(?:a|abbr|b|cite|code|em|i|mark|q|s|small|span|strong|sub|sup|u)\b[^>]*>/gi;

/**
 * Turn feed XML into articles, skipping items without a title, link or date. XML that is
 * broken beyond what rss-parser accepts rejects the feed as a whole.
 */
export async function parseFeed(xml: string, source: string): Promise<Article[]> {
    const feed = await parser.parseString(xml);
    return feed.items.flatMap((item) => {
        const title = cleanTitle(item.title);
        const url = parseWebUrl(item.link ?? "");
        const publishedAt = parseItemDate(item);
        if (!title || !url || !publishedAt) return [];
        // Atom feeds keep a short summary apart from the full content, still as HTML.
        const summary = item.summary && parseHtml(item.summary).textContent;
        const description = cleanDescription(summary || item.contentSnippet || "");
        return [{ source, title, url, publishedAt, description }];
    });
}

/**
 * A headline as plain text. Publishers disagree on whether titles are HTML, so entities are
 * decoded and formatting tags dropped, but any other "<" is taken literally, as in "Vec<T>".
 */
export function cleanTitle(raw: unknown): string {
    // rss-parser passes on an object when a title holds nested XML instead of text.
    if (typeof raw !== "string") return "";
    const withoutTags = raw.replace(INLINE_TAG, "");
    return collapseWhitespace(parseHtml(withoutTags.replaceAll("<", "&lt;")).textContent);
}

/** Parse a feed item's publication date. Prefers isoDate, falls back to pubDate. */
export function parseItemDate(item: { isoDate?: string; pubDate?: string }): Date | null {
    for (const candidate of [item.isoDate, item.pubDate]) {
        if (!candidate) continue;
        const date = new Date(candidate);
        if (!Number.isNaN(date.getTime())) return date;
    }
    return null;
}

/** The feed's own description, or undefined when it holds nothing but links. */
export function cleanDescription(raw: string): string | undefined {
    const text = collapseWhitespace(raw.replace(HNRSS_METADATA, ""));
    const hasWords = /\p{L}/u.test(text.replace(LINK, ""));
    return hasWords ? text : undefined;
}
