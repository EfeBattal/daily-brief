import { randomUUID } from "node:crypto";
import type { Resend } from "resend";
import { withRetry } from "../retry.js";
import type { Deliverer, DeliveryOutcome, Digest } from "../types.js";

const TIMEOUT_MS = 30_000;
const RETRY = { attempts: 3, delayMs: 5_000 };

/** Mail clients disagree on how importance is marked, so set all three headers. */
const HIGH_IMPORTANCE = {
    Importance: "high",
    Priority: "urgent",
    "X-Priority": "1",
};

const EMAIL_ADDRESS = /[^\s<>()"']+@[^\s<>()"']+/g;

export interface EmailOptions {
    from: string;
    to: string;
    /** Send at most one digest per date, however many times the program runs. */
    onceADay: boolean;
}

/** Sends the digest through Resend, marked as important. */
export class EmailDeliverer implements Deliverer {
    readonly name = "email";
    private readonly client: Resend;
    private readonly options: EmailOptions;

    constructor(client: Resend, options: EmailOptions) {
        this.client = client;
        this.options = options;
    }

    async deliver({ date, subject, text, html }: Digest): Promise<DeliveryOutcome> {
        const { from, to, onceADay } = this.options;
        const email = { from, to, subject, text, html, headers: HIGH_IMPORTANCE };
        // Resend remembers a key for 24 hours and never sends twice for it. That makes a retry
        // safe, and a key made from the date extends the promise to every run that day.
        const idempotencyKey = onceADay ? `daily-brief/${date}` : randomUUID();

        return withRetry(async () => {
            const signal = AbortSignal.timeout(TIMEOUT_MS);
            const { error } = await this.client.emails.send(email, { idempotencyKey, signal });
            if (!error) return "delivered";
            // The key was used before with other content, so an earlier run sent today's digest.
            if (error.name === "invalid_idempotent_request") return "duplicate";
            throw new Error(`Could not send the email: ${redactAddresses(error.message)}`);
        }, RETRY);
    }
}

/** Resend's errors can quote addresses, and logs of a public repository are public too. */
function redactAddresses(message: string): string {
    return message.replace(EMAIL_ADDRESS, "[address]");
}
