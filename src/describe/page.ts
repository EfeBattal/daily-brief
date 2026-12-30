import { parse } from "node-html-parser";
import { collapseWhitespace } from "../text.js";

/** Where pages publish a summary of themselves, best first. */
const DESCRIPTION_TAGS = ["og:description", "description", "twitter:description"];

/** Read the summary a web page publishes about itself in its meta tags. */
export function extractDescription(html: string): string | undefined {
    const contentByName = new Map<string, string>();
    for (const tag of parse(html).querySelectorAll("meta")) {
        const name = (tag.getAttribute("property") ?? tag.getAttribute("name"))?.toLowerCase();
        const content = collapseWhitespace(tag.getAttribute("content") ?? "");
        if (name && content && !contentByName.has(name)) contentByName.set(name, content);
    }
    return DESCRIPTION_TAGS.map((name) => contentByName.get(name)).find(Boolean);
}
