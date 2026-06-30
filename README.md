# Boreas-Web

Debug workbench for [Boreas](https://github.com/striker561/Boreas) — batch uploads, SSE vs poll timing, health metrics, and result URL retention checks.

## Setup

```bash
cp .env.example .env
bun install
bun dev
```

Open [http://localhost:3000](http://localhost:3000). Start Boreas locally first (`../Boreas ./start.sh`, port 8000).

## Point at a different Boreas

One variable in `.env`:

```bash
# Local (default) — Vite proxies /api → :8000
VITE_BOREAS_API_URL=/api

# Deployed — browser hits Boreas directly (needs CORS_ORIGINS on server)
VITE_BOREAS_API_URL=https://boreas.your-domain.com
```

Restart dev server after editing `.env`.

## Routes

- `/` — workbench (uploads, comparison, latency, SSE vs poll)
- `/retention` — IndexedDB probes to verify result URLs expire after 1h

## Scripts

```bash
bun dev
bun run build
bun run lint
bun run typecheck
```

## License

MIT — see [LICENSE](LICENSE).
