import type { DigestView, StoryView } from "./view.js";

const FONT = "font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/**
 * The digest as an HTML email. Styles are inline and the layout is a single table,
 * because mail clients, Outlook above all, drop most other CSS.
 */
export function renderHtml({ heading, notices, stories }: DigestView): string {
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Daily Brief</title>
</head>
<body style="margin:0;padding:0;background:#ffffff">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td align="center" style="padding:32px 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;${FONT};color:#1a1a1a">
<tr><td style="padding-bottom:20px;border-bottom:2px solid #1a1a1a">
<h1 style="margin:0;font-size:26px;line-height:32px">Daily Brief</h1>
<p style="margin:4px 0 0;font-size:15px;line-height:22px;color:#595959">${escapeHtml(heading)}</p>
${notices.map(renderNotice).join("\n")}
</td></tr>
${stories.map(renderStory).join("\n")}
</table>
</td></tr>
</table>
</body>
</html>`;
}

function renderNotice(notice: string): string {
    return `<p style="margin:12px 0 0;font-size:14px;line-height:20px;color:#8a4b00">${escapeHtml(notice)}</p>`;
}

function renderStory({ title, url, description, byline }: StoryView): string {
    const summary = description
        ? `\n<p style="margin:6px 0 0;font-size:15px;line-height:22px">${escapeHtml(description)}</p>`
        : "";
    return `<tr><td style="padding:20px 0;border-bottom:1px solid #e0e0e0">
<h2 style="margin:0;font-size:18px;line-height:25px"><a href="${escapeHtml(url)}" style="color:#0b57d0;text-decoration:none">${escapeHtml(title)}</a></h2>${summary}
<p style="margin:6px 0 0;font-size:13px;line-height:18px;color:#595959">${escapeHtml(byline)}</p>
</td></tr>`;
}

const ENTITIES: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
};

/** Headlines and links come from the open web, so none of them reach the HTML raw. */
function escapeHtml(text: string): string {
    return text.replace(/[&<>"']/g, (character) => ENTITIES[character] ?? character);
}
