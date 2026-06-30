# Boreas-Web

Debug workbench for [Boreas](https://github.com/striker561/Boreas). Batch uploads, per-stage SSE vs poll timing, health metrics, and result URL retention checks.

Built to benchmark the `optimization/sse` branch and validate rate-limit behavior.

## Setup

```bash
cp .env.example .env
bun install
bun dev
```

Open [http://localhost:3000](http://localhost:3000). Run Boreas locally first (`../Boreas ./start.sh`, port 8000). Use the `optimization/sse` branch for the pub/sub SSE backend.

## Point at a different Boreas

```bash
# Local (default) — Vite proxies /api → :8000
VITE_BOREAS_API_URL=/api

# Deployed — needs CORS_ORIGINS on the Boreas server
VITE_BOREAS_API_URL=https://boreas.your-domain.com
```

Restart the dev server after editing `.env`.

## Routes

- `/` — workbench (uploads, SSE vs poll, latency, health)
- `/retention` — IndexedDB probes for result URL expiry

## Workbench controls

| Control        | Purpose                                                                                 |
| -------------- | --------------------------------------------------------------------------------------- |
| **Mode**       | SSE + poll, SSE only, or poll only (compare transports on the same job)                 |
| **Poll ms**    | Client poll interval when polling is enabled                                            |
| **Upload gap** | Delay between sequential uploads — **No gap (429 test)** hammers the 5/min upload limit |
| **Gap ms**     | Custom gap in milliseconds                                                              |

Drop many images, set gap to **0**, run batch, and watch for HTTP 429 in the upload errors and rate-limit callout.

## What we discovered

While benchmarking Boreas job status delivery, an unexpected pattern showed up in this workbench’s **SSE vs Poll** inspector:

| Status     | Winner (before fix) |
| ---------- | ------------------- |
| queued     | Polling             |
| preparing  | SSE                 |
| processing | Polling             |
| complete   | SSE                 |

A client polling every 3 seconds was often seeing state changes **before** the SSE stream — even though the UI used SSE. That pointed at the backend, not the browser.

### Root cause

The SSE endpoint was **not event-driven**. It ran a server-side loop: sleep → read Redis → emit if changed. That is polling wearing an SSE costume. Workers updated Redis immediately, but the stream only noticed on the next sleep cycle, so a 3s client poll could legitimately win depending on timing.

### Fix (Boreas `optimization/sse`)

Server-side polling was removed. Workers now **publish on `save_job`**; a Redis pub/sub hub wakes in-process SSE waiters. Flow:

```text
Worker → update job → publish → SSE hub → browser
```

After the change, benchmarks from this UI showed SSE winning (or tying within ~10–20ms) on every stage except negligible `queued` jitter. Aggressive client polling also started hitting **429** while a single SSE connection kept receiving updates.

## Scripts

```bash
bun dev
bun run build
bun run lint
bun run typecheck
```

## License

MIT — see [LICENSE](LICENSE).
