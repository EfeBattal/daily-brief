import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { StdoutDeliverer } from "../../src/deliver/stdout.js";
import { DIGEST } from "../helpers/digest.js";
import { makeTempDir } from "../helpers/temp-dir.js";

describe("StdoutDeliverer", () => {
    it("prints the text version and saves the HTML one, creating the folder", async () => {
        const log = vi.spyOn(console, "log").mockImplementation(() => {});
        const outputDir = path.join(await makeTempDir(), "out");
        await new StdoutDeliverer(outputDir).deliver(DIGEST);

        expect(log).toHaveBeenCalledWith(expect.stringContaining(DIGEST.text));
        expect(await readFile(path.join(outputDir, "2026-07-09.html"), "utf-8")).toBe(DIGEST.html);
    });
});
