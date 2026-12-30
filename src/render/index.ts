import type { Digest } from "../types.js";
import { isoDate } from "./dates.js";
import { renderHtml } from "./html.js";
import { renderText } from "./text.js";
import { createView, type DigestContent } from "./view.js";

/** Turn the chosen stories into a digest that is ready to deliver. */
export function renderDigest(content: DigestContent): Digest {
    const view = createView(content);
    return {
        date: isoDate(content.now, content.timezone),
        subject: `Daily Brief: ${view.heading}`,
        text: renderText(view),
        html: renderHtml(view),
    };
}
