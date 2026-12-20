# Service Pulse

[Open the live dashboard](https://saksham84.github.io/service-pulse/)

GitHub Pages serves a static snapshot from the `gh-pages` branch. It uses the same cleaned data as the local API. Changes to `main` require a separate Pages deployment.

A morning operations dashboard for eight services, October 1–30, 2026.

**Start with search.** Its request-weighted error rate rose from 0.84% on October 17–23 to 2.70% on October 24–30. Click **View service** to isolate its daily trend. Check the latency and error logs for that period before assigning a cause.

## Run

With Node.js 18 or newer, run `npm start` in this folder and open http://127.0.0.1:3000. No install, credentials, or database needed. Set PORT to change the port. Run `npm test` for the built-in Node test suite.

## How it works

If port 3000 is busy, open the alternate local URL printed by the server. An explicitly set PORT stays fixed. Press Ctrl+C to stop the server.

- server.js reads the supplied snapshot once at startup. GET /api/usage returns normalized rows, service names, dates and quality notes. Restart to reload the file.
- public/data.js contains pure functions shared by Node and the browser. public/app.js applies the inclusive date and service filters locally. Search only narrows the table. Click a service name to filter the entire page.
- Error rate divides total errors by total requests. Peak daily p95 is the highest reported daily p95, since the raw observations needed for a combined percentile are unavailable. Known cost sums valid amounts in cents.
- The warning highlights the largest increase of at least 0.50 percentage points. This is a triage heuristic. Each window covers seven days or half the selected range rounded down, whichever is smaller. The two windows end on the last selected day and require full coverage. A single day has no comparison.

## Data decisions

The API leaves the 241 source rows untouched. It assumes one record per date, service and region and one region per service in this snapshot.

- Count the exact October 12 payments-api duplicate once.
- Trim and lowercase names. On October 19, Payments-API conflicts with an existing payments-api record. Prefer the canonical spelling and exclude the conflicting row. Web-gateway is absent that day. Its ownership of the extra record is unconfirmed, so leave the gap visible.
- Keep traffic for two missing latency measurements. Exclude the negative October 9 search charge from known cost pending confirmation of whether it is a credit.
- The resulting 239 service days contain 44,229,319 requests and 167,518 errors. Known cost is $16,713.25 across 238 priced rows. Totals cover observed records only.

## What I would change

Add a reconciliation step with the billing and service owners so disputed rows can be corrected with a recorded reason and the totals recomputed without editing the source snapshot.
