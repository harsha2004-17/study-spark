# Netlify Deployment Guide

This document outlines the requirements, configuration, and steps to deploy the QuizForge application (including frontend assets and serverless feedback functions) to Netlify.

## Production Configuration

### Build & Deploy Settings
The project relies on standard Vite compilation and serverless directory discovery as configured in [netlify.toml](file:///c:/Users/Dell/OneDrive/Desktop/study-spark/netlify.toml):

* **Build Command**: `npm run build`
* **Publish Directory**: `dist`
* **Functions Directory**: `netlify/functions`

---

## Required Environment Variables
Configure the following production variables inside the Netlify Dashboard (Site settings > Build & deploy > Environment > Environment variables):

### SMTP Credentials
* `SMTP_HOST`: Hostname of the SMTP server (e.g., `smtp.hostinger.com`).
* `SMTP_PORT`: Port of the SMTP server (use `465` for SSL, `587` for TLS).
* `SMTP_USER`: The sender email address (e.g., `your-email@example.com`).
* `SMTP_PASS`: The password for the sender email account.
* `SMTP_FROM`: The display email in the "From" header of received emails (e.g., `your-email@example.com`).
* `SMTP_TO`: The destination email address where user feedback will be sent (e.g., `your-email@example.com`).

### Database & Application Config
* `VITE_SUPABASE_PROJECT_ID`: The Supabase project ID.
* `VITE_SUPABASE_ANON_KEY`: The Supabase publishable key (`sb_publishable_...`) or legacy anon key. Never use a secret (`sb_secret_...`) or service-role key in a `VITE_*` variable; Vite exposes it to browsers.
* `VITE_SUPABASE_URL`: The Supabase project API URL.
* `VITE_PROJECT_ID`: QuizForge project ID label (set to `quizforge`).
* `RAG_API_KEY`: API key for authorizing proxy queries to the AI Chatbot backend.

---

## Deployment Steps

### 1. Push to GitHub
Commit and push all local changes to the main repository branch:
```bash
git add .
git commit -m "chore: prepare repository for production Netlify deployment"
git push origin main
```

### 2. Auto-Detection
Netlify will automatically detect the new commit on the tracked branch and trigger a new build.

### 3. Build & Functions Compilation
Netlify will automatically:
1. Install project dependencies using `npm ci` or `npm install`.
2. Execute the build command `npm run build`.
3. Compile and pack Vite assets under `dist` and serverless handler files under `netlify/functions`.

### 4. Live Publication
Once the build completes successfully, Netlify publishes the static assets and mounts the serverless functions under the base route:
`/.netlify/functions/send-feedback`

---

## Post-Deployment E2E Verification
Once deployed, verify the live environment:
1. Visit the live site URL and confirm the application mounts successfully.
2. Open the Feedback modal, fill out the details (ratings, category, feedback text), and submit.
3. Verify that the API responds with success, showing a confirmation toast message and closing the modal.
4. Access the target inbox and check that the beautiful HTML card-formatted email arrived with correct details and server timestamp.
5. Inspect the Netlify deployment logs under the "Functions" tab to verify the `send-feedback` lambda executes with no unhandled warning logs.

---

## Rollback Procedure
If any production errors or crashes occur post-release:
1. Log in to the **Netlify Dashboard**.
2. Navigate to your site's **Deploys** list.
3. Select the previous stable deploy.
4. Click **Publish deploy** to immediately restore the preceding production version of the frontend assets and serverless functions.
