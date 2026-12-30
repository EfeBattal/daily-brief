import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadFeeds } from "../../src/feeds/index.js";
import { NOW } from "../helpers/articles.js";
import { fixture } from "../helpers/fixtures.js";

vi.mock("node:timers/promises", () => ({ setTimeout: async () => {} }));

const GOOD = { name: "Good", url: "https://example.com/good" };
const BAD = { name: "Bad", url: "https://example.com/bad" };

describe("loadFeeds", () => {
    let atom: string;
    beforeEach(async () => {
        atom = await fixture("atom.xml");
    });

    it("keeps the feeds that work and names the ones that do not", async () => {
        const result = await loadFeeds([BAD, GOOD], 24, NOW, async (url) => {
            if (url === BAD.url) throw new Error("HTTP 503");
            return atom;
        });

        expect(result.failedFeeds).toEqual(["Bad"]);
        expect(result.articles.map((a) => a.title)).toEqual(["Complete entry"]);
    });

    it("tries a failing feed once more before giving up on it", async () => {
        const fetchText = vi
            .fn()
            .mockRejectedValueOnce(new Error("HTTP 503"))
            .mockResolvedValue(atom);
        const result = await loadFeeds([GOOD], 24, NOW, fetchText);

        expect(result.failedFeeds).toEqual([]);
        expect(fetchText).toHaveBeenCalledTimes(2);
    });

    it("applies the lookback window", async () => {
        const result = await loadFeeds([GOOD], 1, NOW, async () => atom);
        expect(result.articles).toEqual([]);
    });

    it("throws when every feed fails", async () => {
        const fetchText = vi.fn().mockRejectedValue(new Error("offline"));
        await expect(loadFeeds([GOOD, BAD], 24, NOW, fetchText)).rejects.toThrow(
            "None of the feeds could be loaded",
        );
    });
});
