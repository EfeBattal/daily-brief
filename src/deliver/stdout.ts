import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Deliverer, DeliveryOutcome, Digest } from "../types.js";

/** Prints the digest and saves the email version, to preview without sending anything. */
export class StdoutDeliverer implements Deliverer {
    readonly name = "stdout";
    private readonly outputDir: string;

    constructor(outputDir = "out") {
        this.outputDir = outputDir;
    }

    async deliver(digest: Digest): Promise<DeliveryOutcome> {
        console.log(`\n${digest.text}\n`);
        await mkdir(this.outputDir, { recursive: true });
        const file = path.join(this.outputDir, `${digest.date}.html`);
        await writeFile(file, digest.html, "utf-8");
        console.log(`[deliver] Saved ${file}`);
        return "delivered";
    }
}
