import { describe, expect, it } from "vitest";
import { createDeliverer } from "../../src/deliver/index.js";

const EMAIL = { channel: "email", from: "brief@example.com" } as const;
const ENV = { RESEND_API_KEY: "re_test", DIGEST_EMAIL_TO: "reader@example.com" };

describe("createDeliverer", () => {
    it("builds the channel the config asks for", () => {
        expect(createDeliverer({ channel: "stdout" }, {}).name).toBe("stdout");
        expect(createDeliverer(EMAIL, ENV).name).toBe("email");
    });

    it.each(["RESEND_API_KEY", "DIGEST_EMAIL_TO"])("names %s when it is missing", (name) => {
        expect(() => createDeliverer(EMAIL, { ...ENV, [name]: " " })).toThrow(`${name} is not set`);
    });
});
