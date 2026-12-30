import { describe, expect, it } from "vitest";
import { errorMessage } from "../src/errors.js";

describe("errorMessage", () => {
    it("includes what caused the error", () => {
        const cause = new Error("connect ECONNREFUSED");
        expect(errorMessage(new Error("fetch failed", { cause }))).toBe(
            "fetch failed: connect ECONNREFUSED",
        );
    });

    it("handles values that are not errors", () => {
        expect(errorMessage("just text")).toBe("just text");
    });
});
