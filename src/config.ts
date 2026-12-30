import { readFile } from "node:fs/promises";
import { parse } from "yaml";
import { z } from "zod";
import { errorMessage } from "./errors.js";

const FeedSchema = z.strictObject({
    name: z.string().min(1),
    url: z.url({ protocol: /^https?$/ }),
});

const DigestSchema = z.strictObject({
    maxStories: z.number().int().positive().default(12),
    lookbackHours: z.number().positive().default(24),
    timezone: z.string().refine(isTimeZone, "Unknown timezone").default("UTC"),
});

const DeliverySchema = z.discriminatedUnion("channel", [
    z.strictObject({ channel: z.literal("stdout") }),
    z.strictObject({ channel: z.literal("email"), from: z.string().includes("@") }),
]);

/**
 * Objects are strict so that a misspelled setting is reported instead of ignored.
 * `prefault({})` runs an absent section through its own schema, which keeps every
 * default declared once, at field level.
 */
const ConfigSchema = z.strictObject({
    profile: z.strictObject({
        interests: z.string().trim().min(1),
    }),
    feeds: z.array(FeedSchema).min(1),
    digest: DigestSchema.prefault({}),
    delivery: DeliverySchema.default({ channel: "stdout" }),
});

export type Config = z.infer<typeof ConfigSchema>;

/** Load and validate the YAML config. Every failure names the file and the fix. */
export async function loadConfig(path: string): Promise<Config> {
    const raw = await readConfigFile(path);
    const result = ConfigSchema.safeParse(parseYaml(raw, path));
    if (!result.success) {
        const issues = result.error.issues
            .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
            .join("\n");
        throw new Error(`Invalid config at "${path}":\n${issues}`);
    }
    return result.data;
}

async function readConfigFile(path: string): Promise<string> {
    try {
        return await readFile(path, "utf-8");
    } catch (cause) {
        throw new Error(
            `Cannot read the config file at "${path}". Create it, or set CONFIG_PATH to another file.`,
            { cause },
        );
    }
}

function parseYaml(raw: string, path: string): unknown {
    try {
        return parse(raw);
    } catch (cause) {
        throw new Error(`Config file at "${path}" is not valid YAML: ${errorMessage(cause)}`, {
            cause,
        });
    }
}

function isTimeZone(name: string): boolean {
    try {
        new Intl.DateTimeFormat("en", { timeZone: name });
        return true;
    } catch {
        return false;
    }
}
