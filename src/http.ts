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
    const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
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
    const chunks: Uint8Array[] = [];
    let bytesRead = 0;
    for await (const chunk of response.body ?? []) {
        chunks.push(chunk);
        bytesRead += chunk.length;
        if (bytesRead >= maxBytes) break;
    }
    const body = Buffer.concat(chunks).subarray(0, maxBytes);
    return createDecoder(findCharset(contentType, body)).decode(body);
}

/** The charset from the header, or else the one an XML or HTML document declares itself. */
function findCharset(contentType: string, body: Buffer): string | undefined {
    const start = body.toString("latin1", 0, 1024);
    return (
        /charset="?([^\s;"]+)/i.exec(contentType)?.[1] ??
        /^\s*<\?xml[^>]+encoding=["']([^"']+)/i.exec(start)?.[1] ??
        /<meta[^>]+charset=["']?([^\s"'/>]+)/i.exec(start)?.[1]
    );
}

function createDecoder(charset: string | undefined): TextDecoder {
    try {
        return new TextDecoder(charset);
    } catch {
        return new TextDecoder();
    }
}
