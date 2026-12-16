---
description: Hireko - sign in, check the connection, and show what you can do
argument-hint: "[company name] | status | health"
disable-model-invocation: true
---

Help the user get started with Hireko. The tools come from the local `HirekoOpenPlugin` MCP server.

For a greeting or help request, offer “Find our Data Engineer jobs” or “Where can I watch the interviews for that job?” Answer without calling any tools.

For job lookups, follow the `hireko-recruiting` skill. Use only `search_jobs_by_title` for job data. Help the user open the selected job in Hireko to view existing recordings and summaries. If the request goes beyond lookup, explain the limit.

For an explicit connection action:

- Use `status` for sign-in status and `health` for a requested reachability check.
- Use `logout` for sign-out and `open_console` for the local settings page.
- For sign-in or a company argument, use the following browser sign-in flow.

1. Call `status`.
   - Already signed in to the requested company: say which company is connected. To switch companies, call `logout` before signing in to the new one.
   - To sign in: if the arguments name a company, call `login` with `{ "tenant": "<company>" }`. Otherwise call `login` with no arguments (it uses the company chosen at install), and only if it answers "Which Hireko company?" ask for the company name once (the `<company>` in `recruiter-<company>...`). A browser window opens on the company's usual Hireko login page.
   - Hireko tools missing after sign-in: run `/mcp` and reconnect **HirekoOpenPlugin**, or restart Claude Code.

Never ask for a password, token or API key in chat. Never pass `tenant` or `stage` to business tools. Only `login` may receive `tenant`. Never invent URLs.
