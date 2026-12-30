# Daily Brief

[![CI](https://github.com/EfeBattal/daily-brief/actions/workflows/ci.yml/badge.svg)](https://github.com/EfeBattal/daily-brief/actions/workflows/ci.yml)

A personal news editor. Every morning it reads your RSS feeds, has Claude rank the stories
against your interests, and emails you the best ones, each with a short description and a link.

It runs on a GitHub Actions schedule, so there is no server to look after.

<img src="docs/digest.png" alt="A sample digest: a dated heading, then stories with a linked headline, a short description, and the source and time" width="600">

_Sample with invented stories._

## How it works

```mermaid
flowchart LR
    F[Load feeds] --> S[Keep recent,<br>drop duplicates] --> R[Rank with<br>Claude] --> D[Add missing<br>descriptions] --> V[Render] --> E[Email]
```

| Stage    | Module         | What it does                                                                   |
| -------- | -------------- | ------------------------------------------------------------------------------ |
| Load     | `src/feeds`    | Fetches every feed at once, drops duplicates, and keeps the last day's stories |
| Rank     | `src/rank`     | Scores up to 100 stories in one request and keeps the best                     |
| Describe | `src/describe` | Reads the summary a page publishes about itself, when the feed has none        |
| Render   | `src/render`   | Builds the HTML and plain text versions                                        |
| Deliver  | `src/deliver`  | Emails the digest, or saves it to disk for a preview                           |

`src/daily-brief.ts` connects the stages, and `src/index.ts` supplies the real network, clock
and keys.

## Run your own

You need Node 22.12 or later, a [Claude API key](https://platform.claude.com), and a
[Resend](https://resend.com) account.

1. Fork this repository and clone your fork.
2. Edit [`config.yaml`](config.yaml) with your interests, feeds and timezone.
3. Preview a digest. This sends nothing, and saves the email to `out/`:

    ```sh
    npm ci
    cp .env.example .env   # then add your Claude key
    npm run preview
    ```

4. Commit and push your changes. GitHub runs the version in your fork.
5. In your fork, open **Settings → Secrets and variables → Actions** and add:

    | Secret              | Value                            |
    | ------------------- | -------------------------------- |
    | `ANTHROPIC_API_KEY` | Your Claude API key              |
    | `RESEND_API_KEY`    | A Resend key with sending access |
    | `DIGEST_EMAIL_TO`   | Where to send the digest         |

6. In the **Actions** tab, enable workflows, then run **Daily brief** once to try it.

The times are set in [`daily.yml`](.github/workflows/daily.yml). Three limits to know about:

- GitHub does not promise to start scheduled runs on time, or at all. The workflow therefore has
  several start times each morning, and only the first run that happens sends the digest. For a
  dependable time, have an outside scheduler start the workflow with `once_a_day` set to `true`.
- Resend's shared sender, `onboarding@resend.dev`, only delivers to the address of your own
  Resend account. To send anywhere else, verify a domain with Resend and change `delivery.from`.
- GitHub turns off schedules in a public repository after 60 days without activity. Any commit
  resets the clock, and the **Actions** tab has a button to turn the schedule back on.

## Configuration

| Setting                | Default            | Meaning                                      |
| ---------------------- | ------------------ | -------------------------------------------- |
| `profile.interests`    | required           | What you care about, in plain words          |
| `feeds`                | required           | A `name` and `url` for each RSS or Atom feed |
| `digest.maxStories`    | `12`               | Most stories in one digest                   |
| `digest.lookbackHours` | `24`               | How old a story can be                       |
| `digest.timezone`      | `UTC`              | Timezone for the dates and times shown       |
| `delivery.channel`     | `stdout`           | `email`, or `stdout` to print and save it    |
| `delivery.from`        | required for email | The sender                                   |

## Design decisions

**The model picks stories but never writes them.** Claude returns only story numbers and
scores. Headlines, links and descriptions always come from the publisher, so none of them can be
invented. Unknown numbers are ignored and scores are clamped.

**A failure is never silent.** If ranking fails, the digest goes out newest first and says so. If
a feed fails, the rest still run and the email names the missing one. Only when there is nothing
to send, or no way to send it, does the run fail, and then GitHub emails you about it. The one
thing it cannot report is a run that GitHub never starts, which is why there are several.

**The network is passed in.** Every stage takes what it needs as arguments, including the clock.
The tests run the whole pipeline without network access, and the Claude and Resend tests use the
real SDKs with only the network replaced.

**It says who it is.** Requests carry an honest `User-Agent`. A publisher that refuses it is left
out rather than tricked.

## Development

```sh
npm run check        # lint, typecheck and test
npm run test:watch
npm run format
```

Built with AI assistance. Released under the [MIT License](LICENSE).
