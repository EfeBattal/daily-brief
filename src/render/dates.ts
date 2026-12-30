const LOCALE = "en-CA";

/** The calendar date in a timezone, as YYYY-MM-DD. */
export function isoDate(date: Date, timeZone: string): string {
    const parts = new Intl.DateTimeFormat(LOCALE, {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(date);
    const get = (type: string) => parts.find((part) => part.type === type)?.value;
    return `${get("year")}-${get("month")}-${get("day")}`;
}

/** For the heading, such as "Thursday, July 9, 2026". */
export function longDate(date: Date, timeZone: string): string {
    return new Intl.DateTimeFormat(LOCALE, { timeZone, dateStyle: "full" }).format(date);
}

/** For a story, such as "Jul 9, 5:00 a.m.". */
export function shortDateTime(date: Date, timeZone: string): string {
    return new Intl.DateTimeFormat(LOCALE, {
        timeZone,
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
    }).format(date);
}
