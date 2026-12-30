import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Deliverer, Digest } from "../types.js";

/** Prints the digest and keeps a dated copy on disk. */
export class StdoutDeliverer implements Deliverer {
    readonly name = "stdout";
    private readonly outputDir: string;

    constructor(outputDir = "out") {
        this.outputDir = outputDir;
    }

    async deliver(digest: Digest): Promise<void> {
        console.log(`\n${digest.markdown}\n`);
        await mkdir(this.outputDir, { recursive: true });
        const file = path.join(this.outputDir, `${digest.date}.md`);
        await writeFile(file, digest.markdown, "utf-8");
        console.log(`[deliver] Saved ${file}`);
    }
}
