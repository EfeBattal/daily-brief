import { Resend } from "resend";
import type { Config } from "../config.js";
import type { Deliverer } from "../types.js";
import { EmailDeliverer } from "./email.js";
import { StdoutDeliverer } from "./stdout.js";

/** Build the configured channel. Missing settings fail here, before any work is done. */
export function createDeliverer(
    delivery: Config["delivery"],
    env: Record<string, string | undefined>,
    { onceADay }: { onceADay: boolean },
): Deliverer {
    switch (delivery.channel) {
        case "stdout":
            return new StdoutDeliverer();
        case "email":
            return new EmailDeliverer(new Resend(requireEnv(env, "RESEND_API_KEY")), {
                from: delivery.from,
                to: requireEnv(env, "DIGEST_EMAIL_TO"),
                onceADay,
            });
    }
}

function requireEnv(env: Record<string, string | undefined>, name: string): string {
    const value = env[name]?.trim();
    if (!value) {
        throw new Error(
            `${name} is not set. Add it to .env locally, or to the repository secrets on GitHub.`,
        );
    }
    return value;
}
