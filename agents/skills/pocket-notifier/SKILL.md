---
name: pocket-notifier
description: Send the user phone notifications through the Pocket Notifier MCP server - only when the whole task is done and verified, when you are blocked on their decision, or on a critical failure you cannot fix. Never for milestones, builds, CI or opened PRs. Use where the pocket-notifier MCP tools (send_notification, list_projects, list_features) are available, or when the user asks to be notified, pinged or told on their phone.
---

# Pocket Notifier

The user steps away from the screen while you work and gets a phone notification for three things only: it is done, it needs them, or it failed. The global "Notifications" rules decide when to send; this skill covers how.

Server: `https://notifier.bartuozel.com/api/mcp` (MCP, OAuth). Tools: `list_projects`, `create_project`, `update_project`, `list_features`, `create_feature`, `update_feature_status`, `create_upload`, `send_notification`.

## The model

| Level | What it is | On the phone |
| --- | --- | --- |
| **Project** | A product or repo: `notifier`, `my-app`. `name` = lowercase slug, usually the repo folder. | A project in the Projects tab. The user can mute it. |
| **Feature** | One workstream inside a project: `mvp`, `login-flow`, `cache-layer`. Status `active` → `done` → `archived`. | One chat thread. Every message about that workstream stacks there. |
| *(no feature)* | Project-wide news: deploys, CI, releases, incidents. | The project's own thread. |
| *(no project)* | Only for work that belongs to no repo. | The private General project. |

Pick the feature by **workstream**, the thing the user would track as a ticket or branch. Many notifications in one feature is the goal; a new feature per notification is wrong.

## Setup, once per session

1. `list_projects`. If the repo's project is missing, `create_project` with `name` (repo slug), `displayName` and a one-line `description`.
2. `list_features` for that project (default `active`). Reuse the feature that matches the current work by name and description. Matching hints: the branch name (`feat/login-flow` → `login-flow`), the ticket, the task the user gave you.
3. No match: `create_feature` with a short slug-like name and a one-line description, or pass the new name in `send_notification` (it creates the feature on first use). Prefer `create_feature` when a description helps the user recognise the thread.
4. **In T3 Code** (`$T3CODE_THREAD_ID` is set): nothing to do. The MCP client sends your thread id as a header, and the server files every notification in your T3 thread's own conversation, named after the thread, with an **Open in T3** button the user taps to reply in your thread. `feature` is ignored there. Only if a notification's result shows a feature that is not your thread, pass `t3: { environmentId: <cat ~/.t3/userdata/environment-id>, threadId: $T3CODE_THREAD_ID }`.
5. Keep that feature for the whole workstream, across sessions and turns.

If you cannot tell which feature fits and a wrong guess would scatter messages, ask the user in the session; do not invent a near-duplicate of an existing feature.

## When to send

### Send

| Moment | Priority | Tags | Example title |
| --- | --- | --- | --- |
| **Task done**: everything the user asked for is done and verified | 3 | `done` | `Login flow done` |
| **Blocked** on the user's decision (an open question in the session) | 4 | `ask` | `Need a decision: cache` |
| **Failure** you cannot fix yourself | 4 | `fail` | `Build broken: auth tests` |
| **Prod or data at risk** | 5 | `fail`, `urgent` | `Prod deploy failing` |

### Pacing

- One notification per event. After a failed send, retry once; then mention it in your reply and stop.
- Name something concrete: a check result (`42 tests pass`), an artifact (`PR #12 open`) or an exact failure (`auth.spec.ts:42 gets 401`).
- Only the top-level agent the user talks to sends. Subagents and delegated tasks report to their parent instead.

### Never send for

Milestones, plan steps, build or CI results, an opened PR, plain Q&A, turns under ~2 minutes, things starting, progress, subagent or retry events, anything the user is watching you do right now in an interactive back-and-forth.

## Writing it

- **`title`**: the outcome only, at most 32 characters. No project or feature prefix (the app shows both).
- **`body`**: one line, at most ~90 characters. Result first, the user's next step (or yours) last.
  - Done: `Magic-link login works, tests pass. Try it: open /login.`
  - Fail: `auth.spec.ts:42 expects 200, gets 401. Needs the staging token.`
- **`priority`** and **`tags`**: from the table above.
- **`project`** / **`feature`**: the ones chosen in setup. Omit `feature` only for project-wide news (deploys, CI, releases).

## What to attach

Attach the place the user would open to check your claim. Tapping the notification opens its thread; `url` adds an **Open** button there and on the notification.

| Notification | `url` | `actions` (up to 2 extra buttons) |
| --- | --- | --- |
| Deploy live | The live URL | The deploy run |
| Task done with something to try | The preview or local URL only if the phone can reach it | The PR |
| Blocked / ask | — (the Open in T3 button comes from `t3`) | A doc or diff the decision depends on |
| Failure | The failing run or issue | — |

Rules:

- URLs must be `https://` and reachable from the phone. Never `localhost`, LAN IPs or file paths.
- Do not put the T3 thread link in `url`: pass `t3` and the app adds the Open in T3 button.
- `actions` labels are short verbs or nouns: `Open PR`, `CI logs`, `Live site`.

### Attach proof

A file shows the user what happened faster than a sentence. Attach one when you have it:

| Notification | Attach |
| --- | --- |
| Visible change (UI, page, notification) | A screenshot, or a short screen recording for an interaction |
| Failure | The failing log or test report (`.txt`, `.log`, `.html`) |
| Something you produced | The PDF, image, APK or export itself |

How: `create_upload` with `project`, `fileName`, `contentType` and the exact `size` in bytes; run the `curl` it returns with the file's real path; then `send_notification` with its `attachmentId`. One file per notification, 95 MB max; the link works once for an hour. Images show inside the notification itself. Never attach files that contain secrets (`.env`, keys, tokens, cookies) or personal data the user did not ask for.

## When you are blocked

When you are blocked and have asked a question in the session, also send:

```json
{
  "project": "notifier",
  "feature": "cache-layer",
  "title": "Need a decision: cache",
  "body": "Redis or in-memory LRU for the search cache? Blocked until you pick.",
  "priority": 4,
  "tags": ["ask"],
  "ask": { "question": "Which cache?" }
}
```

- The question is added to the body. The notification has no reply buttons: the user taps **Open in T3** and answers in your thread. Wait for the answer there.

## Closing the workstream

When the work is merged or shipped:

1. Send the final `done` notification in the feature.
2. `update_feature_status` → `done`.

Do not reopen a `done` feature for new work; start a new feature. Follow-up fixes to the same just-merged work may reuse it.

## Examples

A finished task:

```json
{ "project": "my-app", "feature": "search-cache", "title": "Search cache done",
  "body": "p95 search 480ms to 90ms, all tests pass. Review PR #31.",
  "priority": 3, "tags": ["done"], "url": "https://github.com/acme/my-app/pull/31",
  "actions": [{ "label": "CI run", "url": "https://github.com/acme/my-app/actions/runs/123" }] }
```

## Never

- Never put secrets in any field: tokens, passwords, API keys, private keys, cookies, connection strings. Name the env var or file instead.
- Never send personal data the user did not ask to see on their phone.
- Never notify on behalf of a subagent, or let a subagent send.

## Fallback

If the pocket-notifier tools are missing, need authentication, or fail twice, use `agent-notify` (ntfy; see `agent-notify --help`) for the same moments, and tell the user the MCP is unavailable. To connect the MCP:

```bash
claude mcp add --transport http --scope user pocket-notifier https://notifier.bartuozel.com/api/mcp   # then /mcp → Authenticate
codex mcp add pocket-notifier --url https://notifier.bartuozel.com/api/mcp && codex mcp login pocket-notifier
```
