# Cron and phase switch

Cloudflare Cron Triggers always use UTC. The local time in Taiwan is `UTC+8`.

## Current schedules

| Worker | Cron (UTC) | Examples in Asia/Taipei |
|---|---|---|
| CWA realtime | `8,23,38,53 * * * *` | 00:08, 00:23, 00:38, 00:53, 16:08, 16:23, ... |
| Temperature | `3,13,23,33,43,53 * * * *` | 00:03, 00:13, 00:23, 00:33, 00:43, 00:53, 11:03, ... |

The minute values are preserved when converting; the hour shifts by +8. Verify
the actual CWA publication time before fine-tuning the offset.

## Phase 1: Worker Cron

Both Wrangler configs contain:

```jsonc
"triggers": { "crons": ["..."] },
"vars": { "INGEST_MODE": "cron" }
```

The Worker fetches upstream data, builds bundles, and writes KV/R2.

## Phase 2: VPS

1. Verify the VPS with `dryRun=1`.
2. Change both Wrangler configs to `"INGEST_MODE": "vps"` and deploy.
3. The `scheduled()` handlers now return early.
4. Remove the Cron triggers:

   ```jsonc
   "triggers": { "crons": [] }
   ```

   Deploy again. Setting `triggers` or `crons` to `undefined` leaves the
   existing triggers in place; use an explicit empty array.

Cron propagation can take up to 15 minutes. A scheduled invocation may be
missed until the change reaches the edge.

## Testing

```bash
npx wrangler dev --config wrangler.cwa.jsonc --test-scheduled
curl "http://localhost:8787/cdn-cgi/local/scheduled?cron=8,23,38,53+*+*+*+*"
```

For production, use `wrangler tail` and wait for the next scheduled minute.

## CPU

Workers Paid includes 30 million CPU milliseconds per month and defaults to a
30-second CPU limit per invocation (up to 5 minutes). Measure the temperature
job with `wrangler tail`; if it consistently takes more than about 7 seconds,
reduce the resolution or move the compute to the VPS.
