import { describe, expect, it, vi } from "vitest";
import { createDeliverer } from "../../src/deliver/index.js";
import { DIGEST } from "../helpers/digest.js";

const EMAIL = { channel: "email", from: "brief@example.com" } as const;
const ENV = { RESEND_API_KEY: "re_test", DIGEST_EMAIL_TO: "reader@example.com" };

describe("createDeliverer", () => {
    it("builds the channel the config asks for", () => {
        expect(createDeliverer({ channel: "stdout" }, {}).name).toBe("stdout");
        expect(createDeliverer(EMAIL, ENV).name).toBe("email");
    });

    it("sends from the configured sender to the recipient in the environment", async () => {
        const network = vi.fn<typeof fetch>(async () => Response.json({ id: "email-id" }));
        vi.stubGlobal("fetch", network);
        await createDeliverer(EMAIL, ENV).deliver(DIGEST);

        const request = network.mock.calls[0]?.[1];
        expect(new Headers(request?.headers).get("authorization")).toBe("Bearer re_test");
        expect(JSON.parse(String(request?.body))).toMatchObject({
            from: EMAIL.from,
            to: ENV.DIGEST_EMAIL_TO,
        });
    });

    it.each(["RESEND_API_KEY", "DIGEST_EMAIL_TO"])("names %s when it is missing", (name) => {
        expect(() => createDeliverer(EMAIL, { ...ENV, [name]: " " })).toThrow(`${name} is not set`);
    });
});
