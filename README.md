# KuralCivic (குரல்சிவிக்)

Voice-first civic services prototype for the **Scaler × Wispr Flow hackathon – Round 2**.
Citizens speak (or dictate with Wispr Flow) in **Tamil, Tanglish, Hindi or English** to:

1. **Issue Ticket** – turn a spoken complaint into a structured grievance (category, department, severity, location, bilingual summary + formal letter) and submit it as `KC-2026-XXXX`.
2. **Scheme Match** – match household context against a built-in welfare scheme dataset with a documents checklist and follow-up questions.
3. **Triage Board** – filter/search tickets, update status, read bilingual formal letters.

Extraction and matching are **fully local and deterministic** — no API key needed. If `OPENAI_API_KEY` is set, ticket wording is optionally polished; otherwise the UI shows a subtle **"key not set"** badge.

## Run with Docker (Round 2 verification)
```bash
docker compose up --build
# Open http://localhost:3002
# Test the API: curl http://localhost:3002/api/health
```
The container listens on port `3000`; Compose publishes it on host port `3002` so it does not conflict with existing services using ports `3000` and `3001`.

## Run locally (dev)
```bash
cd server && npm install && npm start          # API on :3000
cd client && npm install && npm run dev        # UI on :5173 (proxies /api)
```
Production-style without Docker: `cd client && npm run build`, then `cd server && npm start` and open :3000.

## API
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | status + `key not set` / `configured` per AI key |
| POST | `/api/grievances/extract` | `{text, location?}` → structured ticket draft |
| POST | `/api/grievances` | submit confirmed ticket (requires specific location) |
| GET | `/api/grievances?status=&q=&category=` | list + counts |
| PATCH | `/api/grievances/:id/status` | `Open` / `In Progress` / `Resolved` |
| POST | `/api/schemes/match` | `{text}` → schemes, bilingual summary, follow-up |

## Demo script (≤ 3 min)
1. Issue Ticket → tap **தமிழ் · Water** → Analyse → Read aloud → Confirm & Submit.
2. Tap **No location demo** → note the inline location prompt → type "Ward 3, Nehru Street" → Submit.
3. Triage Board → change a status, open the Tamil letter.
4. Scheme Match → **Tanglish · Shopkeeper** → show matches, checklist, and the follow-up question.

## Submission notes
- Browser speech recognition works best in Chrome/Edge; the transcript box is always editable (works with Wispr Flow dictation).
- Tickets persist to `server/data/grievances.json` (memory fallback if read-only). Three seed tickets are created on first boot.
- Scheme data is representative prototype guidance — verify with official portals (e.g. myscheme.gov.in).
