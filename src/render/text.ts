import type { DigestView } from "./view.js";

/** The digest as plain text, for the terminal and for mail clients that do not show HTML. */
export function renderText({ heading, notices, stories }: DigestView): string {
    const blocks = stories.map(({ title, byline, description, url }, index) =>
        [`${index + 1}. ${title}`, byline, description, url]
            .filter((line) => line !== undefined)
            .join("\n"),
    );
    return ["Daily Brief", heading, ...notices, ...blocks].join("\n\n");
}
