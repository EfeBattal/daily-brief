/** Trim, and turn every run of whitespace into a single space. */
export function collapseWhitespace(text: string): string {
    return text.replace(/\s+/g, " ").trim();
}

/** Half of a character, such as an emoji, that was cut in two. */
const LONE_SURROGATE = /[\uD800-\uDBFF]$/;

/** Shorten text to at most `maxLength` characters, ending on a whole word. */
export function truncate(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    const cut = text.slice(0, maxLength);
    const lastSpace = cut.lastIndexOf(" ");
    const kept =
        lastSpace > 0 ? cut.slice(0, lastSpace) : cut.slice(0, -1).replace(LONE_SURROGATE, "");
    return `${kept.replace(/[\s.,;:–—-]+$/, "")}…`;
}
