import { describe, expect, it, vi } from "vitest";
import type { Config } from "../src/config.js";
import { type Dependencies, runDailyBrief } from "../src/daily-brief.js";
import type { Digest } from "../src/types.js";
import { NOW } from "./helpers/articles.js";
import { fixture } from "./helpers/fixtures.js";

const CONFIG: Config = {
    profile: { interests: "embedded systems" },
    feeds: [{ name: "Hacker News", url: "https://feeds.example.com/hn" }],
    digest: { maxStories: 12, lookbackHours: 24, timezone: "America/Winnipeg" },
    delivery: { channel: "stdout" },
};

async function run(overrides: Partial<Dependencies> = {}): Promise<Digest | undefined> {
    const deliver = vi.fn<(digest: Digest) => Promise<void>>(async () => {});
    const feed = await fixture("hnrss.xml");
    await runDailyBrief(CONFIG, {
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

    it("delivers nothing when there are no recent stories", async () => {
        expect(await run({ now: new Date("2026-08-01T12:00:00Z") })).toBeUndefined();
    });

    it("fails when the digest cannot be delivered", async () => {
        const deliverer = { name: "broken", deliver: () => Promise.reject(new Error("refused")) };
        await expect(run({ deliverer })).rejects.toThrow("refused");
    });
});
