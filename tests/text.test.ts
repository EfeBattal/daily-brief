import { describe, expect, it } from "vitest";
import { collapseWhitespace, truncate } from "../src/text.js";

describe("collapseWhitespace", () => {
    it("trims and joins lines with single spaces", () => {
        expect(collapseWhitespace("  a\n\t b  ")).toBe("a b");
    });
});

describe("truncate", () => {
    it("leaves text that fits unchanged", () => {
        expect(truncate("exactly ten", 11)).toBe("exactly ten");
    });

    it("ends on a whole word, without trailing punctuation", () => {
        expect(truncate("One small step, for a man", 18)).toBe("One small step…");
    });

    it("cuts inside a word only when there is no space to cut at", () => {
        expect(truncate("abcdefghij", 5)).toBe("abcd…");
    });

    it("never leaves half an emoji behind", () => {
        expect(truncate("🚀🚀🚀", 4)).toBe("🚀…");
    });
});
