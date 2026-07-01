# Google Analytics 4 (GA4) Integration Documentation

This document explains the architecture, events, initialization, debugging practices, and verification steps for the Google Analytics 4 (GA4) integration in QuizForge.

---

## 1. Architecture

The analytics architecture consists of three layers:
1. **Analytics Service (`src/lib/analytics.ts`)**: A wrapper around `react-ga4` that provides safe, typed functions for tracking pages, events, timing, errors, and custom user properties. It handles cases where GA4 is not initialized or offline gracefully.
2. **SPA Router Tracker (`src/components/AnalyticsTracker.tsx`)**: A router listener component that uses React Router's `useLocation` hook to automatically log page views upon route transition.
3. **Core Instrumentation**: Direct calls placed strategically within UI pages and hook providers to capture user actions and operational lifecycle events.

```mermaid
graph TD
    User([User Interaction / Navigation]) --> Router[React Router DOM]
    Router --> AnalyticsTracker[AnalyticsTracker.tsx]
    AnalyticsTracker --> Service[analytics.ts Wrapper]
    User --> Pages[Auth, Upload, Quiz pages]
    Pages --> Service
    Service --> ReactGA[react-ga4 Library]
    ReactGA --> GoogleAnalytics[[Google Analytics 4 server]]
```

---

## 2. Initialization

Google Analytics 4 is initialized once at application startup inside `src/main.tsx` using the `initAnalytics()` function:

```typescript
import { initAnalytics } from "@/lib/analytics";

initAnalytics();
```

The Measurement ID configured for this project is:
**`G-59YQ6RK9RZ`**

---

## 3. Implemented Events

The following events are captured by the system:

### 3.1. Page Views
* Automatically tracks route transitions (e.g. `/`, `/dashboard`, `/quiz/:id`, `/upload`, etc.) using SPA location hooks.

### 3.2. Authentication (`authentication` category)
* `sign_up`: Captured when a user signs up successfully.
* `login`: Captured when a user logs in successfully using email/password.
* `google_login`: Captured when the "Continue with Google" button is clicked.
* `logout`: Captured when a user logs out successfully.

### 3.3. PDF Upload & Processing (`pdf_features` category)
* `pdf_upload`: Dispatched when the dropzone accepts a PDF file.
* `pdf_processing_started`: Triggered before calling the document extraction function.
* `pdf_processing_completed`: Triggered on successful document processing completion.
* `pdf_upload_failed`: Captured when file upload fails.

### 3.4. Quiz Generation (`quiz_generation` category)
* `quiz_generation_started`: Triggered when the user clicks the "Generate Quiz" button.
* `quiz_generated`: Triggered when a quiz is successfully generated.
* `quiz_generation_failed`: Triggered when quiz generation fails.

### 3.5. Smart Topic Practice (`topic_practice` category)
* `topic_practice_started`: Triggered when topic quiz generation begins.
* `topic_scraping_started`: Triggered when SerpAPI and Firecrawl scraping begins.
* `topic_scraping_completed`: Triggered when scraping successfully finishes.
* `topic_quiz_generated`: Triggered when the topic practice quiz is generated.
* `topic_scraping_failed`: Triggered if scraping or parsing fails.

### 3.6. Quiz Attempts (`quiz_attempt` category)
* `quiz_opened`: Dispatched when the quiz completes loading.
* `question_answered`: Dispatched when an option is selected.
* `correct_answer`: Dispatched when a correct answer is confirmed (in practice mode or on submission).
* `wrong_answer`: Dispatched when a wrong answer is confirmed.
* `quiz_submitted`: Captured when a user clicks submit.
* `quiz_completed`: Triggered when completion screen is shown.
* `quiz_score`: Dispatched with parameters: `score`, `percentage`, `questions`.

### 3.7. Search Analytics (`search_topic` event)
* Captured during Topic Practice, carrying `topic` and `category` (difficulty level).

### 3.8. Performance Analytics (`timing_complete` event)
* `Quiz Generation Time`: Duration of quiz generation API call.
* `PDF Processing Time`: Duration of PDF upload and processing.
* `Topic Scraping Time`: Duration of Topic Practice scraping.
* `API Response Time`: General API response duration.

### 3.9. Error Tracking (`app_error` event)
Captured automatically for exceptions, carrying `error_type`, `page`, and `feature` parameters.

---

## 4. Custom User Properties

Upon successful authentication, the following properties are attached to the GA4 user session:
- **User ID**: Matches Supabase Auth `user.id`.
- **Login Method**: `google`, `email`, etc.
- **Plan**: Defaults to `Free`.
- **Browser**: Automatically parsed from `navigator.userAgent` (e.g. `Chrome`, `Safari`, `Firefox`, `Edge`).
- **Device**: Derived from viewport bounds (e.g. `Mobile`, `Tablet`, `Desktop`).

---

## 5. How to Add New Events

To track a new event, use the `trackEvent` function exported from `src/lib/analytics.ts`:

```typescript
import { trackEvent } from '@/lib/analytics';

// Call the function on user action:
trackEvent('category_name', 'action_name', 'optional_label', optional_value, {
  custom_param_1: 'value_1',
});
```

For performance timings:
```typescript
import { trackTiming } from '@/lib/analytics';

const start = performance.now();
// ... run logic ...
const duration = performance.now() - start;
trackTiming('Metric Name', duration, 'category_name');
```

---

## 6. Verification Steps

### 6.1. Verification via Console/Script
Confirm that `window.gtag` exists in your browser console by executing:
```javascript
console.log(typeof window.gtag); // Should print "function"
```

### 6.2. Network Requests Verification
1. Open Chrome DevTools (F12).
2. Go to the **Network** tab.
3. Filter requests by typing `collect` in the filter field.
4. Interact with the application (e.g. navigate to `/support`, log in/out, generate a quiz).
5. You should see outgoing POST requests to `https://www.google-analytics.com/g/collect` with payload parameters corresponding to the pages and events.

### 6.3. Realtime Report Verification
1. Log into your Google Analytics Console.
2. Go to **Reports -> Realtime**.
3. You should see active user counts and event cards updating in real-time as users interact with the QuizForge app.
