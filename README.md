# Groww Goals · PMx 2027 Round 1 (Team The Outliers)

A goal-first planning flow for young first-time earners: tell it what you're saving for and when, see honestly whether your plan gets you there, and stay on track when markets, prices or pay change.

- `prototype/` is a Next.js app (App Router, Tailwind v4, Motion).
- `prototype/lib/engine.js` is the allocation engine. It is a direct port of the team's audited spreadsheet model; `npm test` checks it against the model's numbers.
- AI (Google Gemini) runs only in server routes under `prototype/app/api/`. It reads goals and writes explanations; every number it writes is checked against the engine, and rule-based fallbacks keep the app working when the AI is unavailable.

## Run locally

```bash
cd prototype
npm install
npm run dev   # http://localhost:3456
npm test      # engine vs model checks
```

## Deploy on Vercel

1. Import this repository in Vercel.
2. Set **Root Directory** to `prototype`.
3. Add the environment variable `GEMINI_API_KEY`. Optional: `GEMINI_MODELS`, a comma-separated model order (default `gemini-3.5-flash-lite,gemini-3.8-flash,gemini-helium`).
4. Deploy.

Concept work for a case competition; not an official Groww product.
