import { setTimeout as sleep } from "node:timers/promises";

const USER_AGENT = "daily-brief/1.0 (+https://github.com/EfeBattal/daily-brief)";

export interface FetchTextOptions {
    /** Media type to ask for. A response of any other type is an error. */
    accept?: string;
    timeoutMs: number;
    /** Reading stops here, so one huge response cannot exhaust memory. */
    maxBytes: number;
}

export type FetchText = (url: string, options: FetchTextOptions) => Promise<string>;

/**
 * GET a URL as text. The timeout covers the whole exchange and closes the connection,
 * so a server that never answers cannot keep the process alive.
 */
export const fetchText: FetchText = async (url, { accept, timeoutMs, maxBytes }) => {
    const response = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: accept ?? "*/*" },
        signal: AbortSignal.timeout(timeoutMs),
    });
    const contentType = response.headers.get("content-type") ?? "";
    const problem = !response.ok
        ? `HTTP ${response.status}`
        : accept && !contentType.includes(accept)
          ? `expected ${accept}, got ${contentType || "no content type"}`
          : undefined;
    if (problem) {
        await response.body?.cancel();
        throw new Error(problem);
    }
    return readText(response, contentType, maxBytes);
};

async function readText(
    response: Response,
    contentType: string,
    maxBytes: number,
): Promise<string> {
    const decoder = createDecoder(contentType);
    let text = "";
    let bytesRead = 0;
    for await (const chunk of response.body ?? []) {
        text += decoder.decode(chunk.subarray(0, maxBytes - bytesRead), { stream: true });
        bytesRead += chunk.length;
        if (bytesRead >= maxBytes) break;
    }
    return text + decoder.decode();
}

function createDecoder(contentType: string): TextDecoder {
    const charset = /charset="?([^\s;"]+)/i.exec(contentType)?.[1];
    try {
        return new TextDecoder(charset);
    } catch {
        return new TextDecoder();
    }
}

/** Run an operation again after a failure, up to `attempts` times in total. */
export async function withRetry<T>(
    operation: () => Promise<T>,
    { attempts, delayMs }: { attempts: number; delayMs: number },
): Promise<T> {
    for (let attempt = 1; ; attempt++) {
        try {
            return await operation();
        } catch (error) {
            if (attempt >= attempts) throw error;
            await sleep(delayMs * attempt);
        }
    }
}
