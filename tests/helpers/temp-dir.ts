import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

/** A fresh directory per call, so tests running in parallel never share files. */
export function makeTempDir(): Promise<string> {
    return mkdtemp(path.join(tmpdir(), "daily-brief-"));
}
