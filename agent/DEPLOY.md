# Deploying the agent

The agent is one Vercel function (`api/chat.js`) in this folder. `/api/warm` is rewritten to it in `vercel.json`.

1. **Test first.** From the repo root: `cd agent && npm ci && node eval/run.js`. It costs about $0.70 and should pass about 93 to 96% of cases. Look at the failures it prints.
2. **Import the repo.** In Vercel, choose Add New, then Project, and import `dylancc5/dylancc5.github.io`. Set Root Directory to `agent` and Framework Preset to Other, with no build command. Check that the project's Node.js version is 22 or later.
3. **Turn on Blob.** In the project, open Storage, then Create, then Blob, and set Access to **Private**. Connect it to the project for all environments. Each question is then saved as one small JSON file under `turns/<date>/`. To read the files, use the store's browser in the dashboard or `vercel blob list`.
4. **Add the API key.** In the Claude Console, create a workspace for the site (Settings, then Workspaces) and create an API key in it. In Vercel, open Settings, then Environment Variables, and add `ANTHROPIC_API_KEY` for Production. Then redeploy.
5. **Cap the spend.** In the Console, set that workspace's monthly spend limit, for example $20. When it is reached, the API refuses and the chat falls back to the prepared answers and the email link.
6. **Add one rate-limit rule.** In the Vercel project, open Firewall, choose Configure, then New Rule. Set it to: if Request Path starts with `/api/`, then Rate Limit with a fixed window of 600 s and 30 requests, keyed by IP, with the action Too Many Requests (429). Choose Review Changes, then Publish. Hobby allows one rule like this.
7. **Check the deployment.** Run `curl -X POST https://<project>.vercel.app/api/warm -H 'origin: https://dylancc5.github.io' -H 'content-type: application/json' -d '{}'`. It should return `{"ok":true,...}`.
8. **Point the site at it.** Put `https://<project>.vercel.app` (no trailing slash) in `PROD_API` in `js/agent.js`, then push the site.

The function region is `iad1`, Vercel's default, in US East. Anthropic does not publish where its API is served from, so this choice is unverified. The logs record each call's time to response headers, so you can compare regions later if first words feel slow.
