# Relay — AI Client-Project Organiser

Relay turns messy client meeting notes, voice-note transcripts, and multi-topic emails into concise summaries and **verified** action items grouped by client project.

Built as a mini-project for **The Innoverse Junior Developer** application.

**Live demo:** https://earnest-treacle-10e6d4.netlify.app/

## What it does

1. **Extracts structured meaning from messy notes (`POST /api/extract`)**
   - Uses the **Gemini API** (`gemini-2.5-flash` by default) with structured JSON schema output and Zod validation.
   - Returns a short summary, inferred client/project name, optional blocker/risk flag, and action items with owner, due date, priority, confidence flag, and a **verbatim `sourceQuote`** so you can check the AI's work.
   - Handles messy edge cases explicitly:
     - Never invents an owner when the note uses passive voice or says "someone".
     - Never invents a calendar date when timing is vague (e.g. `"ASAP"`, `"early next month"`, `"after launch"`), saving the original phrase in `dueDateNote` and flagging the item for review.
     - Resolves relative dates (`"by Friday"`, `"tomorrow"`) against an editable **reference date**.
     - Ignores work already marked done or cancelled.
2. **Human-in-the-loop review before saving**
   - Every AI extraction opens in a review modal where you can edit titles, assign missing owners/dates, remove false positives, or add missed tasks *before* committing them to the tracker.
3. **Keeps you organised across all client notes**
   - **Focus Today:** Triage view highlighting Overdue → Due within 48h → High priority → Missing owner/date items.
   - **All Actions:** Unified list with search, client filter, status tabs (`open`/`done`/`all`), and edge-case filter chips (`Overdue`, `Due in 7d`, `Needs review`, `No owner`, `No due date`), plus inline editing and jump-to-source-note.
   - **By Client:** Project cards showing progress bars, open/overdue counts, latest summary, and risk flags.
   - **Notes Log:** Archive of every processed note with expandable raw source text.

## Sample test notes included

Three realistic, intentionally messy client notes live in [`samples/`](./samples):

1. `samples/01-vula-logistics-kickoff.txt` — Kickoff transcript with clear owners, relative dates (`"by this Friday"`), a blocker, a vague post-launch item, and an already-signed NDA.
2. `samples/02-joburg-roasters-voicenote.txt` — Noisy voice-note dump with typos, missing owners, no calendar dates, and a mid-sentence change of mind.
3. `samples/03-kasi-med-status-email.txt` — Multi-topic client email with passive voice, an external vendor blocker, and already-completed work that should not become an open task.

Each sample can also be loaded with one click inside the app's note composer.

## How to run locally

### Prerequisites
- Node.js 20+ (LTS)
- A free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Configure your environment variable
cp .env.example .env.local
# Open .env.local and set GEMINI_API_KEY=your_real_key

# 3. Start the dev server
npm run dev
```

Open `http://localhost:3000`.

> **Optional quick tour:** Before adding an API key, click **Load demo workspace** on the home screen to explore the client cards, Focus Today triage, filters, and Notes Log with the 3 sample projects pre-populated in `localStorage`.

### Optional environment variables

| Variable | Default | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | *(required for extraction)* | Server-side key used only in `src/app/api/extract/route.ts` |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Override the Gemini model if needed |

## Decisions made & why

- **Next.js (App Router) + TypeScript + Tailwind CSS:** Single repo for both UI and the server-side `/api/extract` route, so `GEMINI_API_KEY` never leaks to the browser.
- **`localStorage` instead of a database:** Keeps local setup under 2 minutes with zero external database credentials required. Includes JSON export so data isn't trapped in the browser.
- **Strict nullability for missing owners and dates:** In client delivery, a *wrong* owner or hallucinated deadline is worse than a blank one. Both the Gemini JSON schema and server-side normalization (`normalizeOwner`, `isValidISODate`) force ambiguous values to `null` and flag them as `needs-review`.
- **Editable reference date:** Relative phrases like `"by Friday"` change meaning depending on when a note was written. Letting the user set the reference date makes the extraction deterministic and testable.
- **Review-before-save modal:** Forces a quick human check with verbatim `sourceQuote` evidence before any AI output enters the live tracker.

## How I used AI to build this

- Used an AI coding assistant to scaffold the Next.js project structure, TypeScript types, Gemini structured-output route handler, Tailwind UI components, and the 3 sample messy client notes.
- Reviewed and tightened the extraction rules so missing owners (`"someone"`, `"team"`, `"TBD"`) and vague dates are normalized to `null` rather than trusted blindly from the LLM output.
- Tested the app flow across the three sample notes to confirm edge cases stay visible and editable.

## One place the AI got it wrong (and what I did about it)

1. **Hardcoded Gemini model alias returned `HTTP 404` in production:**
   - **What happened:** The initial AI-generated API route hardcoded a single model string (`gemini-2.5-flash`) and returned a generic `"Gemini API returned HTTP 404"` message without surfacing Google's upstream reason. On deployment, that single model ID returned `404` for the API key/endpoint.
   - **What I did:** Replaced the single endpoint call in `src/app/api/extract/route.ts` with an ordered model fallback list (`gemini-2.5-flash` → `gemini-2.0-flash` → `gemini-2.5-flash-lite` → `gemini-3-flash-preview`) on `404`, and updated error handling to extract and display Google's specific error message when all candidates fail.
2. **Guessing owners & dates on messy notes:**
   - **What can go wrong:** On notes with vague phrases like `"someone"` or `"team"` as the owner, or `"early next month"` as a deadline, LLMs tend to fill `owner` with `"Team"` or invent an arbitrary date so the JSON looks complete.
   - **What I did:** Added explicit negative rules in the prompt (`NEVER invent an owner`, `NEVER invent a due date`), server-side normalization (`normalizeOwner` strips placeholders like `"team"`, `"someone"`, `"tbd"`, `"unknown"`, and `isValidISODate` rejects non-calendar strings), and a `sourceQuote` + review modal so the user checks every item before saving.

## What doesn't work yet / What I would improve with more time

- **Browser-only persistence:** Data lives in `localStorage` on one device. With more time I would add a database (e.g. Supabase/Postgres) and authentication so a team can share client boards.
- **Audio upload / live transcription:** Right now voice notes must be pasted as text transcripts. Adding audio upload (via Gemini multimodal input or Whisper) would make capturing calls seamless.
- **Semantic search / Q&A over past notes:** Current search is keyword-based. Adding embeddings or RAG over `notes` would let you ask questions like *"What did Vula Logistics decide about Xero?"*
- **Automated unit tests:** Add tests for `date-utils.ts` and `/api/extract` validation/normalization logic, plus mocked integration tests for malformed LLM responses.
- **Duplicate detection:** Warn when a pasted note contains an action item that closely matches an existing open task for the same client.
