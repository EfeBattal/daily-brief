import { truncate } from "../text.js";
import type { Ranking } from "../types.js";
import { longDate, shortDateTime } from "./dates.js";

const MAX_DESCRIPTION = 280;

/** Everything a digest shows, already worded. The templates only lay it out. */
export interface DigestView {
    heading: string;
    /** Anything the reader should know about how this digest was put together. */
    notices: string[];
    stories: StoryView[];
}

export interface StoryView {
    title: string;
    url: string;
    description: string | undefined;
    /** Where and when it was published. */
    byline: string;
}

export interface DigestContent {
    ranking: Ranking;
    failedFeeds: string[];
    now: Date;
    timezone: string;
}

export function createView({ ranking, failedFeeds, now, timezone }: DigestContent): DigestView {
    const notices: string[] = [];
    if (ranking.order === "recency") {
        notices.push("Ranking was unavailable today, so these are the newest stories first.");
    }
    if (failedFeeds.length > 0) notices.push(`Could not load: ${failedFeeds.join(", ")}.`);

    return {
        heading: longDate(now, timezone),
        notices,
        stories: ranking.articles.map(({ title, url, description, source, publishedAt }) => ({
            title,
            url,
            description: description && truncate(description, MAX_DESCRIPTION),
            byline: `${source} · ${shortDateTime(publishedAt, timezone)}`,
        })),
    };
}
