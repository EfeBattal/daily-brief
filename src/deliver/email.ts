import { randomUUID } from "node:crypto";
import type { Resend } from "resend";
import { withRetry } from "../retry.js";
import type { Deliverer, Digest } from "../types.js";

const TIMEOUT_MS = 30_000;
const RETRY = { attempts: 3, delayMs: 5_000 };

/** Mail clients disagree on how importance is marked, so set all three headers. */
const HIGH_IMPORTANCE = {
    Importance: "high",
    Priority: "urgent",
    "X-Priority": "1",
};

const EMAIL_ADDRESS = /[^\s<>()"']+@[^\s<>()"']+/g;

export interface EmailAddresses {
    from: string;
    to: string;
}

/** Sends the digest through Resend, marked as important. */
export class EmailDeliverer implements Deliverer {
    readonly name = "email";
    private readonly client: Resend;
    private readonly addresses: EmailAddresses;

    constructor(client: Resend, addresses: EmailAddresses) {
        this.client = client;
        this.addresses = addresses;
    }

    async deliver({ subject, text, html }: Digest): Promise<void> {
        // The key lets Resend recognize a repeat, so a retry cannot send a second copy.
        const idempotencyKey = randomUUID();
        const email = { ...this.addresses, subject, text, html, headers: HIGH_IMPORTANCE };

        await withRetry(async () => {
            const signal = AbortSignal.timeout(TIMEOUT_MS);
            const { error } = await this.client.emails.send(email, { idempotencyKey, signal });
            if (error)
                throw new Error(`Could not send the email: ${redactAddresses(error.message)}`);
        }, RETRY);
    }
}

/** Resend's errors can quote addresses, and logs of a public repository are public too. */
function redactAddresses(message: string): string {
    return message.replace(EMAIL_ADDRESS, "[address]");
}
