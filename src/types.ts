/**
 * This file contains type definitions for the project.
 * Article: A single news article collected from the internet.
 * RankedArticle: Extends Article and takes this form once it is ranked by the model.
 * Digest: Fully written digest ready for delivery to the user.
 * Deliverer: A delivery channel that can be used to deliver digests to the user.
 */

/** A single news article collected from a feed. */
export interface Article {
    source: string;
    title: string;
    url: string;
    publishedAt: Date;
    snippet?: string;
}

/** An article after relevance ranking. */
export interface RankedArticle extends Article {
    score: number;
    reason?: string;
}

/** A fully written digest, ready for delivery. */
export interface Digest {
    date: string;
    markdown: string;
    storyCount: number;
}

/** A delivery channel. Email, Telegram, stdout — anything implementing this. */
export interface Deliverer {
  name: string;
  deliver(digest: Digest): Promise<void>;
}

