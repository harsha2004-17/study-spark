# Deployment Checklist

This document contains a checklist of tasks that must be verified before every production release of the QuizForge application.

## Pre-Deployment Verification
- [ ] **Build successful**: Local compilation runs cleanly with `npm run build`.
- [ ] **No hardcoded secrets**: Confirm all credentials, tokens, and passwords are removed from source files.
- [ ] **No localhost references**: Ensure no `http://localhost` references remain in active client-side codebase routes.
- [ ] **Git is clean**: Verify that `.env` files are ignored and all deployment-ready code is pushed to the repository.
- [ ] **Documentation updated**: Ensure environment variables (`docs/environment.md`) and deployment guide (`docs/netlify-deployment.md`) are accurate.

## Netlify Configuration
- [ ] **Environment variables configured**: Confirm all variables are defined in the Netlify site settings:
  - `SMTP_HOST`
  - `SMTP_PORT`
  - `SMTP_USER`
  - `SMTP_PASS`
  - `SMTP_FROM`
  - `SMTP_TO`
  - `VITE_SUPABASE_PROJECT_ID`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_SUPABASE_URL`
  - `VITE_PROJECT_ID`
  - `RAG_API_KEY`
- [ ] **Supabase browser key is public**: `VITE_SUPABASE_ANON_KEY` is a publishable (`sb_publishable_...`) or legacy anon key, never a secret or service-role key.
- [ ] **Functions detected**: Netlify builds show the serverless functions are discovered and deployed.

## Post-Deployment Verification
- [ ] **Production deployment completed**: Live publication status returns green on the Netlify dashboard.
- [ ] **Feedback modal functions correctly**: Confirm the feedback form opens, validates user inputs, and displays the loading status during dispatch.
- [ ] **Feedback email received**: Verify that feedback submissions trigger a successful SMTP dispatch and deliver the HTML formatted feedback card to `SMTP_TO`.
- [ ] **Security headers verified**: Confirm headers `Cache-Control: no-store` and `X-Content-Type-Options: nosniff` are present on serverless api responses.
