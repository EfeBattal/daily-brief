import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { fetchText } from "../src/http.js";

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

    it.each([
        ["the header", "text/html; charset=iso-8859-1", "café"],
        ["an XML declaration", "text/xml", '<?xml version="1.0" encoding="ISO-8859-1"?>café'],
        ["a meta tag", "text/html", '<head><meta charset="windows-1252"></head>café'],
    ])("decodes the charset given in %s", async (_case, contentType, body) => {
        const url = await serve((_req, res) =>
            res.writeHead(200, { "content-type": contentType }).end(Buffer.from(body, "latin1")),
        );
        expect(await fetchText(url, LIMITS)).toBe(body);
    });

    it.each(["text/plain", "text/plain; charset=made-up"])(
        "reads %s as UTF-8, even when a character arrives in two parts",
        async (contentType) => {
            const [first, second] = [Buffer.from([0xc3]), Buffer.from([0xa9])];
            const url = await serve((_req, res) => {
                res.writeHead(200, { "content-type": contentType }).write(first);
                setTimeout(() => res.end(second), 20);
            });
            expect(await fetchText(url, LIMITS)).toBe("é");
        },
    );

    it("closes the connection when a server never answers", async () => {
        const closed = Promise.withResolvers<void>();
        const url = await serve((req) => req.socket.once("close", () => closed.resolve()));

        await expect(fetchText(url, { ...LIMITS, timeoutMs: 50 })).rejects.toThrow(/timeout/);
        await closed.promise;
    });
});
