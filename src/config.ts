import { readFile } from "node:fs/promises";
import { parse } from "yaml";
import { z } from "zod";

const FeedSchema = z.object({
    name: z.string().min(1),
    url: z.url(),
});

const ConfigSchema = z.object({
    profile: z.object({
        interests: z.string().min(1),
    }),
    feeds: z.array(FeedSchema).min(1),
    digest: z.object({
        maxStories: z.number().int().positive().default(10),
        targetWords: z.number().int().positive().default(3000),
        lookbackHours: z.number().positive().default(24),
    })
    .prefault({}),
    delivery: z.object({
        channel: z.enum(["stdout", "email", "telegram"]).default("stdout"),
    }).prefault({}),
});

export type Config = z.infer<typeof ConfigSchema>;

export async function loadConfig(path: string): Promise<Config> {
    let raw: string;
    try {
        raw = await readFile(path, "utf-8");
    } catch {
        throw new Error(
            'Config file not found at "${path}". Copy config.example.yaml to config.yaml and edit it.',
        );
    }

    const parsed = parse(raw);
    const result = ConfigSchema.safeParse(parsed);
    if (!result.success) {
        const issues = result.error.issues
        .map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`)
        .join("\n");
        throw new Error(`Invalid config at "${path}":\n${issues}`);
    }
    return result.data;
}
