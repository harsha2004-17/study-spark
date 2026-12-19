# Environment Variables Configuration

This document lists and explains all environment variables required or optional for the QuizForge application.

## Required Variables

### Feedback System (SMTP)
These variables are critical for sending user feedback to the target inbox via SMTP.

#### `SMTP_HOST`
- **Purpose**: Hostname of the SMTP server (e.g. Hostinger SMTP server).
- **Example**: `smtp.hostinger.com`

#### `SMTP_PORT`
- **Purpose**: Port used to connect to the SMTP server.
- **Example**: `465` (SSL) or `587` (TLS)

#### `SMTP_USER`
- **Purpose**: The email address of the authenticated sender account.
- **Example**: `your-email@example.com`

#### `SMTP_PASS`
- **Purpose**: Password for the authenticated sender email account.
- **Example**: `********` (Never store real credentials in config/code templates)

#### `SMTP_FROM`
- **Purpose**: The email address displayed in the "From" header of received emails.
- **Example**: `your-email@example.com`

#### `SMTP_TO`
- **Purpose**: The recipient email address where feedback reports should be sent.
- **Example**: `your-email@example.com`

---

### Core Application (Supabase)
These variables configure database connectivity and client authentication.

#### `VITE_SUPABASE_PROJECT_ID`
- **Purpose**: Unique identifier for your Supabase project.
- **Example**: `evkahinyabbyeixiakbj`

#### `VITE_SUPABASE_ANON_KEY`
- **Purpose**: Public key used by the browser Supabase client. Use a publishable key (`sb_publishable_...`) or the legacy anon JWT.
- **Example**: `sb_publishable_your_public_key`
- **Security**: Never use a secret key (`sb_secret_...`) or service-role key in a `VITE_*` variable; Vite exposes these values in the browser bundle.

#### `VITE_SUPABASE_URL`
- **Purpose**: Connection endpoint URL for Supabase API services.
- **Example**: `https://evkahinyabbyeixiakbj.supabase.co`

---

### RAG Chatbot Service
These variables enable chatbot and retrieval-augmented generation (RAG) backend integrations.

#### `VITE_PROJECT_ID`
- **Purpose**: Identity label for the current chatbot workspace.
- **Example**: `quizforge`

#### `RAG_API_KEY`
- **Purpose**: API key for authorizing secure proxy routing to the Railway RAG backend.
- **Example**: `your_rag_api_key_here` (Required for Netlify serverless proxy functions)

---

## Optional Variables

### Analytics
These variables enable Google Analytics tracking.

#### `VITE_GA_MEASUREMENT_ID` (or `VITE_GA_ID`)
- **Purpose**: Google Analytics property identifier.
- **Example**: `G-59YQ6RK9RZ`

#### `VITE_ENABLE_ANALYTICS`
- **Purpose**: Toggle Google Analytics scripts.
- **Example**: `false`

---

### Site Configurations

#### `VITE_SITE_URL`
- **Purpose**: Base production hostname used for sitemaps and indexing.
- **Example**: `https://quizforge.in`

#### `VITE_GSC_VERIFICATION`
- **Purpose**: Google Search Console verification code.
- **Example**: `True`
