import { Resend } from "resend";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EmailDeliverer } from "../../src/deliver/email.js";
import { DIGEST } from "../helpers/digest.js";

vi.mock("node:timers/promises", () => ({ setTimeout: async () => {} }));

const ADDRESSES = { from: "Daily Brief <brief@example.com>", to: "reader@example.com" };
const ALREADY_SENT = { name: "invalid_idempotent_request", statusCode: 409, message: "Key reused" };

const accepted = () => Response.json({ id: "email-id" });
const refused = (message: string) =>
    Response.json({ name: "validation_error", statusCode: 403, message }, { status: 403 });

/** The real SDK with only the network replaced. */
const network = vi.fn<typeof fetch>();
const deliver = (onceADay = false) =>
    new EmailDeliverer(new Resend("re_test"), { ...ADDRESSES, onceADay }).deliver(DIGEST);
const request = (call: number) => network.mock.calls[call]?.[1];
const idempotencyKey = (call: number) => new Headers(request(call)?.headers).get("idempotency-key");

beforeEach(() => {
    network.mockReset();
    vi.stubGlobal("fetch", network);
});

describe("EmailDeliverer", () => {
    it("sends both versions of the digest, marked as important", async () => {
        network.mockImplementation(async () => accepted());
        await deliver();

        expect(network).toHaveBeenCalledOnce();
        expect(JSON.parse(String(request(0)?.body))).toMatchObject({
            from: ADDRESSES.from,
            to: ADDRESSES.to,
            subject: DIGEST.subject,
            text: DIGEST.text,
            html: DIGEST.html,
            headers: { Importance: "high", "X-Priority": "1" },
        });
    });

    it("gives every attempt a time limit", async () => {
        network.mockImplementation(async () => accepted());
        await deliver();

        expect(request(0)?.signal).toBeInstanceOf(AbortSignal);
    });

    it("retries with the same idempotency key, so only one copy can arrive", async () => {
        network.mockRejectedValueOnce(new Error("network down")).mockResolvedValueOnce(accepted());
        await deliver();

        expect(network).toHaveBeenCalledTimes(2);
        expect(idempotencyKey(0)).toMatch(/^[0-9a-f-]{36}$/);
        expect(idempotencyKey(1)).toBe(idempotencyKey(0));
    });

    it("uses the date as the key when it may only send once a day", async () => {
        network.mockImplementation(async () => accepted());

        await expect(deliver(true)).resolves.toBe("delivered");
        expect(idempotencyKey(0)).toBe("daily-brief/2026-07-09");
    });

    it("reports a duplicate, without retrying, when today's digest was already sent", async () => {
        network.mockImplementation(async () => Response.json(ALREADY_SENT, { status: 409 }));

        await expect(deliver(true)).resolves.toBe("duplicate");
        expect(network).toHaveBeenCalledOnce();
    });

    it("fails when Resend keeps refusing, without exposing an address", async () => {
        network.mockImplementation(async () =>
            refused("You can only send testing emails to your own address (me@example.com)."),
        );

        await expect(deliver()).rejects.toThrow(
            "Could not send the email: You can only send testing emails to your own address ([address]).",
        );
        expect(network).toHaveBeenCalledTimes(3);
    });
});
