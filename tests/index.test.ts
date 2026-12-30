import { execFile } from "node:child_process";
import { readdir, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { makeTempDir } from "./helpers/temp-dir.js";

const ENTRY_POINT = fileURLToPath(new URL("../src/index.ts", import.meta.url));
const TSX = import.meta.resolve("tsx");

/** Runs the real program as a separate process, in its own folder and without any keys. */
function runProgram(cwd: string, args: string[]): Promise<{ exitCode: number; output: string }> {
    const env = { PATH: process.env.PATH };
    return new Promise((resolve) => {
        execFile(
            process.execPath,
            ["--import", TSX, ENTRY_POINT, ...args],
            { cwd, env },
            (error, stdout, stderr) =>
                resolve({ exitCode: Number(error?.code ?? 0), output: stdout + stderr }),
        );
    });
}

describe("the program", () => {
    let server: Server;
    let cwd: string;

    beforeAll(async () => {
        server = createServer((_req, res) => {
            res.setHeader("content-type", "text/xml");
            res.end(`<rss version="2.0"><channel><item>
                <title>Fresh story</title>
                <description>About it</description>
                <link>https://example.com/fresh</link>
                <pubDate>${new Date().toUTCString()}</pubDate>
            </item></channel></rss>`);
        });
        await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
        const { port } = server.address() as AddressInfo;

        cwd = await makeTempDir();
        await writeFile(
            path.join(cwd, "config.yaml"),
            `
profile:
  interests: anything
feeds:
  - name: Local
    url: http://127.0.0.1:${port}/
delivery:
  channel: email
  from: brief@example.com
`,
        );
    });

    afterAll(() => {
        server.close();
    });

    it("previews without sending, even when the config says email", async () => {
        const { exitCode, output } = await runProgram(cwd, ["--preview"]);

        expect(output).toContain("Fresh story");
        expect(exitCode).toBe(0);
        expect(await readdir(path.join(cwd, "out"))).toHaveLength(1);
    });

    it("exits with an error when it cannot deliver", async () => {
        const { exitCode, output } = await runProgram(cwd, []);

        expect(output).toContain("[main] Failed: RESEND_API_KEY is not set");
        expect(exitCode).toBe(1);
    });
});
