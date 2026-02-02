# QuizForge

QuizForge is a study-focused web app that turns uploaded learning material into quizzes and helps you review with explanations.

## Tech stack

- Vite + React + TypeScript
- Tailwind CSS + shadcn/ui
- Supabase (Auth, Database, Storage, Edge Functions)

## Local development

Install dependencies:

```sh
npm i
```

Start the dev server:

```sh
npm run dev
```

## Environment variables

Create a `.env` file in the project root:

```sh
VITE_SUPABASE_PROJECT_ID="..."
VITE_SUPABASE_PUBLISHABLE_KEY="..."
VITE_SUPABASE_URL="..."
```

## Supabase Edge Functions

This repo includes Edge Functions under `supabase/functions`.

- `generate-quiz`: generates quiz questions (uses optional AI provider)
- `explain-question`: generates answer explanations (uses optional AI provider)
 - `process-document`: extracts structured knowledge units from uploaded documents (uses optional AI provider)

If you want AI-powered generation, configure these function environment variables in Supabase:

```sh
AI_API_KEY="..."
AI_BASE_URL="https://openrouter.ai/api/v1"
AI_MODEL="nvidia/nemotron-3-nano-30b-a3b:free"
```

Optional (recommended for OpenRouter analytics):

```sh
AI_APP_URL="https://your-domain.example"
AI_APP_NAME="QuizForge"
```

Note: For backward compatibility, the functions also accept `AI_GATEWAY_URL`.
If you set `AI_GATEWAY_URL`, it can be either:

- A base URL (e.g. `https://openrouter.ai/api/v1`)
- A full chat completions URL (e.g. `https://openrouter.ai/api/v1/chat/completions`)

Do not commit API keys. Store `AI_API_KEY` as a Supabase Function secret in production.

If `AI_API_KEY` is not set, the functions fall back to deterministic sample output.

## Deployment

This project is compatible with Netlify (see `netlify.toml`).

- Build command: `npm run build`
- Publish directory: `dist`

