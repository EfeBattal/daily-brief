import { setTimeout as sleep } from "node:timers/promises";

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
