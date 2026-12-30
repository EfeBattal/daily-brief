import { writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.js";
import { makeTempDir } from "./helpers/temp-dir.js";

const MINIMAL = `
profile:
  interests: AI and embedded systems
feeds:
  - name: Example
    url: https://example.com/rss
`;

async function configFile(contents: string): Promise<string> {
    const file = path.join(await makeTempDir(), "config.yaml");
    await writeFile(file, contents, "utf-8");
    return file;
}

describe("loadConfig", () => {
    it("fills in every default when optional sections are absent", async () => {
        const config = await loadConfig(await configFile(MINIMAL));

        expect(config.digest).toEqual({ maxStories: 12, lookbackHours: 24, timezone: "UTC" });
        expect(config.delivery).toEqual({ channel: "stdout" });
    });

    it("merges a partial section with the remaining defaults", async () => {
        const config = await loadConfig(await configFile(`${MINIMAL}digest:\n  maxStories: 5\n`));

        expect(config.digest).toEqual({ maxStories: 5, lookbackHours: 24, timezone: "UTC" });
    });

    it("explains how to fix a missing file, naming the path", async () => {
        await expect(loadConfig("/no/such/config.yaml")).rejects.toThrow(
            /"\/no\/such\/config\.yaml"\. Create it/,
        );
    });

    it("names the file when the YAML is malformed", async () => {
        const file = await configFile('profile:\n  interests: "unterminated\n');

        await expect(loadConfig(file)).rejects.toThrow(`"${file}" is not valid YAML`);
    });

    it.each([
        ["no feeds", MINIMAL.replace(/feeds:[\s\S]*/, "feeds: []\n"), /feeds: /],
        [
            "a malformed feed URL",
            MINIMAL.replace("https://example.com/rss", "nope"),
            /feeds\.0\.url: /,
        ],
        ["a non-web feed URL", MINIMAL.replace("https://", "file://"), /feeds\.0\.url: /],
        ["missing interests", MINIMAL.replace(/ {2}interests.*/, "  {}"), /profile\.interests: /],
        ["a misspelled setting", `${MINIMAL}digest:\n  maxStoris: 5\n`, /digest: .*maxStoris/],
        ["an unknown timezone", `${MINIMAL}digest:\n  timezone: Mars/Base\n`, /digest\.timezone: /],
        ["email without a sender", `${MINIMAL}delivery:\n  channel: email\n`, /delivery\.from: /],
        ["an unknown channel", `${MINIMAL}delivery:\n  channel: fax\n`, /delivery\.channel: /],
        ["an empty file", "", /\(root\): /],
    ])("rejects %s and names the offending field", async (_case, contents, message) => {
        await expect(loadConfig(await configFile(contents))).rejects.toThrow(message);
    });

    it("accepts the config shipped with the project", async () => {
        const config = await loadConfig("config.yaml");
        expect(config.delivery.channel).toBe("email");
    });
});
