/** A single news article collected from a feed. */
export interface Article {
    /** Name of the feed it came from, as written in the config. */
    source: string;
    title: string;
    /** Normalized URL, which doubles as the deduplication key. */
    url: string;
    publishedAt: Date;
    /** What the story is about, in the publisher's words, when they provide it. */
    description?: string | undefined;
}

/** An article with its place in the digest decided. */
export interface RankedArticle extends Article {
    /** Relevance from 0 to 10. Zero when the story was not scored. */
    score: number;
}

/** The stories chosen for a digest, and how they were ordered. */
export interface Ranking {
    order: "relevance" | "recency";
    articles: RankedArticle[];
}

/** A finished digest, ready for delivery. */
export interface Digest {
    /** Calendar date in the reader's timezone, as YYYY-MM-DD. */
    date: string;
    subject: string;
    text: string;
    html: string;
}

/** A place a digest can be sent. */
export interface Deliverer {
    readonly name: string;
    deliver(digest: Digest): Promise<void>;
}
