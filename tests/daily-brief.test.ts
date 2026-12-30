import { describe, expect, it, vi } from "vitest";
import type { Config } from "../src/config.js";
import { type Dependencies, runDailyBrief } from "../src/daily-brief.js";
import type { Digest } from "../src/types.js";
import { NOW } from "./helpers/articles.js";
import { fixture } from "./helpers/fixtures.js";

vi.mock("node:timers/promises", () => ({ setTimeout: async () => {} }));

const CONFIG: Config = {
    profile: { interests: "embedded systems" },
    feeds: [{ name: "Hacker News", url: "https://feeds.example.com/hn" }],
    digest: { maxStories: 12, lookbackHours: 24, timezone: "America/Winnipeg" },
    delivery: { channel: "stdout" },
};

async function run(
    overrides: Partial<Dependencies> = {},
    config: Config = CONFIG,
): Promise<Digest | undefined> {
    const deliver = vi.fn<Dependencies["deliverer"]["deliver"]>(async () => "delivered");
    const feed = await fixture("hnrss.xml");
    await runDailyBrief(config, {
        fetchText: async (url) =>
            url === CONFIG.feeds[0]?.url
                ? feed
                : '<meta name="description" content="A kernel in 2 KB.">',
        scoreArticles: async () => [
            { id: 1, score: 2 },
            { id: 2, score: 9 },
        ],
        deliverer: { name: "test", deliver },
        now: NOW,
        ...overrides,
    });
    return deliver.mock.calls[0]?.[0];
}

describe("runDailyBrief", () => {
    it("turns a feed into a ranked, described digest", async () => {
        const digest = await run();

        expect(digest?.subject).toBe("Daily Brief: Thursday, July 9, 2026");
        expect(digest?.text).toMatch(/1\. Ask HN[\s\S]*2\. A tiny & fast RTOS/);
        expect(digest?.text).toContain("A kernel in 2 KB.");
    });

    it("still delivers when ranking is down, and says so", async () => {
        const digest = await run({ scoreArticles: () => Promise.reject(new Error("down")) });

        expect(digest?.text).toContain("Ranking was unavailable today");
        expect(digest?.text).toMatch(/1\. A tiny & fast RTOS[\s\S]*2\. Ask HN/);
    });

    it("follows the story limit and timezone in the config", async () => {
        const digest = { ...CONFIG.digest, maxStories: 1, timezone: "Asia/Tokyo" };
        const result = await run({ now: new Date("2026-07-09T16:00:00Z") }, { ...CONFIG, digest });

        expect(result?.date).toBe("2026-07-10");
        expect(result?.text).toContain("1. ");
        expect(result?.text).not.toContain("2. ");
    });

    it("names a feed that could not be loaded", async () => {
        const broken = { name: "Broken", url: "https://feeds.example.com/broken" };
        const feed = await fixture("hnrss.xml");
        const fetchText = async (url: string) => (url === broken.url ? "not a feed" : feed);
        const digest = await run({ fetchText }, { ...CONFIG, feeds: [...CONFIG.feeds, broken] });

        expect(digest?.text).toContain("Could not load: Broken.");
    });

    it("fails when there are no recent stories, so a missing digest is noticed", async () => {
        await expect(run({ now: new Date("2026-08-01T12:00:00Z") })).rejects.toThrow(
            "There are no recent stories to send",
        );
    });

    it("fails when the digest cannot be delivered", async () => {
        const deliverer = { name: "broken", deliver: () => Promise.reject(new Error("refused")) };
        await expect(run({ deliverer })).rejects.toThrow("refused");
    });
});
