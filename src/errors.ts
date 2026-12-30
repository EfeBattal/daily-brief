/** Readable text for anything that can be thrown, including what caused it. */
export function errorMessage(error: unknown): string {
    if (!(error instanceof Error)) return String(error);
    return error.cause ? `${error.message}: ${errorMessage(error.cause)}` : error.message;
}
