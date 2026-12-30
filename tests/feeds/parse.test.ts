import { describe, expect, it } from "vitest";
import { cleanDescription, cleanTitle, parseFeed, parseItemDate } from "../../src/feeds/parse.js";
import { fixture } from "../helpers/fixtures.js";

describe("parseFeed", () => {
    it("reads an RSS feed, without the metadata hnrss puts in descriptions", async () => {
        expect(await parseFeed(await fixture("hnrss.xml"), "Hacker News")).toEqual([
            {
                source: "Hacker News",
                title: "A tiny & fast RTOS",
                url: "https://example.com/rtos?utm_source=hn",
                publishedAt: new Date("2026-07-09T10:00:00Z"),
                description: undefined,
            },
            {
                source: "Hacker News",
                title: "Ask HN: Which debugger do you use?",
                url: "https://news.ycombinator.com/item?id=2",
                publishedAt: new Date("2026-07-09T09:00:00Z"),
                description: "Looking for something that works with RISC-V.",
            },
        ]);
    });

    it("reads an Atom feed, skipping entries without a title, link or date", async () => {
        const articles = await parseFeed(await fixture("atom.xml"), "Atom");

        expect(articles).toHaveLength(1);
        expect(articles[0]).toMatchObject({
            title: "Complete entry",
            url: "https://example.com/complete",
            description: "Has everything.",
        });
    });

    it("keeps an item whose summary holds nested XML", async () => {
        const xml = `<rss version="2.0"><channel><item>
            <title>Story</title><link>https://example.com/story</link>
            <pubDate>Thu, 09 Jul 2026 10:00:00 GMT</pubDate>
            <description>About it</description><summary><p>nested</p></summary>
        </item></channel></rss>`;
        expect(await parseFeed(xml, "Feed")).toMatchObject([
            { title: "Story", description: "About it" },
        ]);
    });

    it.each([
        ["an HTML page", "<html><body>Sign in</body></html>"],
        ["a feed that was cut off", '<rss version="2.0"><channel><item>'],
        ["nothing", ""],
    ])("rejects %s", async (_case, body) => {
        await expect(parseFeed(body, "Broken")).rejects.toThrow();
    });
});

describe("cleanTitle", () => {
    it.each([
        ["AT&amp;T&#8217;s <em>new</em> plan", "AT&T’s new plan"],
        ["<b>Nested <i>tags</i></b>", "Nested tags"],
        ["Why Vec<T> beats <ul> & friends", "Why Vec<T> beats <ul> & friends"],
        ["if (i<a && b>c)", "if (i<a && b>c)"],
        ["  Two\n lines ", "Two lines"],
    ])("reads %j as %j", (raw, expected) => {
        expect(cleanTitle(raw)).toBe(expected);
    });

    it.each([undefined, { div: ["nested"] }])("treats %j as no title", (raw) => {
        expect(cleanTitle(raw)).toBe("");
    });
});

describe("parseItemDate", () => {
    it("prefers isoDate when both fields are present", () => {
        const result = parseItemDate({
            isoDate: "2026-07-09T08:00:00Z",
            pubDate: "Wed, 08 Jul 2026 08:00:00 GMT",
        });
        expect(result?.toISOString()).toBe("2026-07-09T08:00:00.000Z");
    });

    it("uses pubDate when isoDate is absent", () => {
        const result = parseItemDate({ pubDate: "Wed, 08 Jul 2026 08:00:00 GMT" });
        expect(result?.toISOString()).toBe("2026-07-08T08:00:00.000Z");
    });

    it("returns null when both fields are garbage", () => {
        expect(parseItemDate({ isoDate: "not a date", pubDate: "nor this" })).toBeNull();
    });

    it("returns null when both fields are absent", () => {
        expect(parseItemDate({})).toBeNull();
    });
});

describe("cleanDescription", () => {
    it("puts a description that spans several lines on one", () => {
        expect(cleanDescription("  First line.\n\n  Second line. ")).toBe(
            "First line. Second line.",
        );
    });

    it("keeps links that are part of a sentence", () => {
        expect(cleanDescription("Docs: https://example.com")).toBe("Docs: https://example.com");
    });

    it.each(["Points: 10\n# Comments: 3", "https://example.com/a... https://example.com/b", " "])(
        "returns undefined for %j, which says nothing about the story",
        (raw) => {
            expect(cleanDescription(raw)).toBeUndefined();
        },
    );
});
