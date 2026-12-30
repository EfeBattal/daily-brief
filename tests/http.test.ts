import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchText, withRetry } from "../src/http.js";

const LIMITS = { timeoutMs: 2_000, maxBytes: 1_000 };

let server: Server | undefined;

async function serve(handler: RequestListener): Promise<string> {
    const started = createServer(handler);
    server = started;
    await new Promise<void>((resolve) => started.listen(0, "127.0.0.1", resolve));
    return `http://127.0.0.1:${(started.address() as AddressInfo).port}/`;
}

afterEach(() => {
    server?.closeAllConnections();
    server?.close();
    server = undefined;
});

describe("fetchText", () => {
    it("identifies itself honestly and returns the body", async () => {
        const url = await serve((req, res) => res.end(req.headers["user-agent"]));
        expect(await fetchText(url, LIMITS)).toMatch(/^daily-brief\/.*github\.com/);
    });

    it("rejects an error status", async () => {
        const url = await serve((_req, res) => res.writeHead(404).end("missing"));
        await expect(fetchText(url, LIMITS)).rejects.toThrow("HTTP 404");
    });

    it("rejects a response of the wrong type", async () => {
        const url = await serve((_req, res) =>
            res.writeHead(200, { "content-type": "application/pdf" }).end("%PDF"),
        );
        await expect(fetchText(url, { ...LIMITS, accept: "text/html" })).rejects.toThrow(
            "expected text/html, got application/pdf",
        );
    });

    it("stops reading at the size limit", async () => {
        const url = await serve((_req, res) => res.end("x".repeat(100_000)));
        expect(await fetchText(url, LIMITS)).toHaveLength(LIMITS.maxBytes);
    });

    it("decodes the charset the server declares", async () => {
        const url = await serve((_req, res) =>
            res
                .writeHead(200, { "content-type": "text/html; charset=iso-8859-1" })
                .end(Buffer.from("café", "latin1")),
        );
        expect(await fetchText(url, LIMITS)).toBe("café");
    });

    it("closes the connection when a server never answers", async () => {
        const closed = Promise.withResolvers<void>();
        const url = await serve((req) => req.socket.once("close", () => closed.resolve()));

        await expect(fetchText(url, { ...LIMITS, timeoutMs: 50 })).rejects.toThrow(/timeout/);
        await closed.promise;
    });
});

describe("withRetry", () => {
    const options = { attempts: 3, delayMs: 0 };

    it("returns the first success", async () => {
        const operation = vi.fn().mockRejectedValueOnce(new Error("once")).mockResolvedValue("ok");

        await expect(withRetry(operation, options)).resolves.toBe("ok");
        expect(operation).toHaveBeenCalledTimes(2);
    });

    it("throws the last error once the attempts run out", async () => {
        const operation = vi.fn().mockRejectedValue(new Error("still down"));

        await expect(withRetry(operation, options)).rejects.toThrow("still down");
        expect(operation).toHaveBeenCalledTimes(3);
    });
});
