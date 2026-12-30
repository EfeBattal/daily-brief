import { describe, expect, it } from "vitest";
import { renderDigest } from "../../src/render/index.js";
import type { DigestContent } from "../../src/render/view.js";
import { NOW, rankedArticle } from "../helpers/articles.js";

function render(overrides: Partial<DigestContent> = {}) {
    return renderDigest({
        ranking: { order: "relevance", articles: [rankedArticle()] },
        failedFeeds: [],
        now: NOW,
        timezone: "America/Winnipeg",
        ...overrides,
    });
}

const withArticle = (overrides: Parameters<typeof rankedArticle>[0]) =>
    render({ ranking: { order: "relevance", articles: [rankedArticle(overrides)] } });

describe("renderDigest", () => {
    it("dates the digest in the reader's timezone, not in UTC", () => {
        const eveningInWinnipeg = new Date("2026-07-10T02:00:00Z");
        const digest = render({ now: eveningInWinnipeg });

        expect(digest.date).toBe("2026-07-09");
        expect(digest.subject).toBe("Daily Brief: Thursday, July 9, 2026");
    });

    it("lists the stories in ranked order in both versions", () => {
        const articles = [rankedArticle({ title: "Winner" }), rankedArticle({ title: "Second" })];
        const { text, html } = render({ ranking: { order: "relevance", articles } });

        expect(text).toMatch(/1\. Winner[\s\S]*2\. Second/);
        expect(html).toMatch(/Winner[\s\S]*Second/);
    });

    it("shows source, local time, description and link for each story", () => {
        const { text, html } = withArticle({ description: "What happened." });

        expect(text).toMatch(
            /1\. Title\nTest Feed · Jul 9, 5:00.a\.m\.\nWhat happened\.\nhttps:\/\/example\.com\/a$/,
        );
        expect(html).toContain('href="https://example.com/a"');
        expect(html).toContain("What happened.");
        expect(html).toMatch(/Test Feed · Jul 9, 5:00.a\.m\./);
    });

    it("leaves no gap or placeholder when a story has no description", () => {
        const { text, html } = withArticle({ description: undefined });

        expect(text).toMatch(/a\.m\.\nhttps:/);
        expect(text + html).not.toContain("undefined");
    });

    it("shortens long descriptions", () => {
        const { text } = withArticle({ description: "word ".repeat(200) });
        expect(text).toMatch(/word…\n/);
        expect(text.length).toBeLessThan(450);
    });

    it("escapes everything that came from a feed", () => {
        const { html } = withArticle({
            title: "<script>alert('x')</script>",
            description: 'A "quoted" <b>claim</b> & more',
            url: 'https://example.com/?a=1&b="2"',
            source: "R&D",
        });

        expect(html).not.toContain("<script>");
        expect(html).toContain("&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;");
        expect(html).toContain("A &quot;quoted&quot; &lt;b&gt;claim&lt;/b&gt; &amp; more");
        expect(html).toContain('href="https://example.com/?a=1&amp;b=&quot;2&quot;"');
        expect(html).toContain("R&amp;D");
    });

    it("says nothing extra when all went well", () => {
        const { text } = render();
        expect(text).not.toMatch(/unavailable|Could not load/);
    });

    it("tells the reader when ranking or a feed failed", () => {
        const { text, html } = render({
            ranking: { order: "recency", articles: [rankedArticle()] },
            failedFeeds: ["Hacker News", "R&D"],
        });

        for (const version of [text, html]) {
            expect(version).toContain("Ranking was unavailable today");
            expect(version).toContain("Could not load: Hacker News, R&");
        }
        expect(html).toContain("R&amp;D.");
    });
});
