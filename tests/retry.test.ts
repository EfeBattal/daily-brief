import { describe, expect, it, vi } from "vitest";
import { withRetry } from "../src/retry.js";

describe("withRetry", () => {
    const options = { attempts: 3, delayMs: 0 };

    it("returns the first success", async () => {
        const operation = vi.fn().mockRejectedValueOnce(new Error("once")).mockResolvedValue("ok");

        await expect(withRetry(operation, options)).resolves.toBe("ok");
        expect(operation).toHaveBeenCalledTimes(2);
    });

    it("throws the last error once the attempts run out", async () => {
        const operation = vi.fn().mockRejectedValue(new Error("still down"));

        await expect(withRetry(operation, options)).rejects.toThrow("still down");
        expect(operation).toHaveBeenCalledTimes(3);
    });
});
