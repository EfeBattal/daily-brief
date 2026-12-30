import { readFile } from "node:fs/promises";

export function fixture(name: string): Promise<string> {
    return readFile(new URL(`../fixtures/${name}`, import.meta.url), "utf-8");
}
