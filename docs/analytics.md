# Google Analytics 4 (GA4) Native gtag.js Documentation

This document explains the architecture, events, initialization, debugging practices, and verification steps for the native Google Analytics 4 (GA4) integration in QuizForge.

---

## 1. Architecture

The analytics implementation has been fully migrated from `react-ga4` to Google's official, native `gtag.js` script tag, improving page load speed, debugging convenience, and tracking accuracy.

```mermaid
graph TD
    User([User Interaction / Navigation]) --> Router[React Router DOM]
    Router --> AnalyticsTracker[AnalyticsTracker.tsx]
    AnalyticsTracker --> trackPage[trackPage Helper]
    trackPage --> window.gtag[window.gtag config/event]
    User --> Pages[Auth, Upload, Quiz pages]
    Pages --> Helpers[Specialized helpers in analytics.ts]
    Helpers --> window.gtag
    window.gtag --> DataLayer[window.dataLayer]
    DataLayer --> GoogleAnalytics[[Google Analytics 4 server]]
```

### 1.1 Key Architectural Benefits
- **No Third-Party Package Dependencies**: Reduced bundle size and vulnerability surface.
- **Environment Variable Protection**: Measurement IDs are loaded via Vite's build-time replacement `%VITE_GA_ID%`.
- **Production Guard Logic**: Automatically restricts event reporting during local development. Events are only logged if `import.meta.env.PROD` is true or if `VITE_ENABLE_ANALYTICS` is explicitly configured to `true` in your `.env`.
- **Consent Mode Enabled**: Future-proofed by setting default analytics storage consent to `'granted'`.
- **Localhost Debug Mode**: Automatically enables `debug_mode` configuration parameters in development mode for immediate verification inside Google Analytics DebugView.
- **Dedicated Wrapper Functions**: Standardizes parameter maps for clean, maintainable event logging.

---

## 2. Initialization

### 2.1 index.html Script Injection
Google Analytics 4 is initialized natively inside `<head>` in `index.html`:

```html
<script async src="https://www.googletagmanager.com/gtag/js?id=%VITE_GA_ID%"></script>
<script>
window.dataLayer = window.dataLayer || [];
function gtag() {
  dataLayer.push(arguments);
}
window.gtag = gtag;
gtag("js", new Date());
gtag("consent", "default", {
  analytics_storage: "granted"
});
gtag("config", "%VITE_GA_ID%", {
  send_page_view: false
});
</script>
```

### 2.2 Environment Separation
- **Local Dev (`.env`)**: Disables analytics reporting by default.
  ```env
  VITE_GA_ID=G-59YQ6RK9RZ
  VITE_ENABLE_ANALYTICS=false
  ```
- **Production (`.env.production`)**: Activates analytics reporting on builds.
  ```env
  VITE_GA_ID=G-59YQ6RK9RZ
  VITE_ENABLE_ANALYTICS=true
  ```

---

## 3. Typings (`src/global.d.ts`)

To support native calls while preserving TypeScript safety, the `window.gtag` and `window.dataLayer` objects are defined globally:

```typescript
interface Window {
  gtag: (...args: any[]) => void;
  dataLayer: any[];
}
```

---

## 4. Specialized Analytics Helpers

All code files interact with analytics exclusively through the typed helper functions defined in `src/lib/analytics.ts`:

### 4.1. Page Views
* `trackPage(path)`: Logs a page transition, explicitly sending the `page_view` event containing `page_path` (includes search parameters), `page_location`, and `page_title`.

### 4.2. Authentication (Google Recommended Events)
* `trackLogin(method)`: Log login success with method (e.g. `'email'`). Sends recommended event name `login`.
* `trackSignup(method)`: Log signup success. Sends recommended event name `sign_up`.
* `trackGoogleLogin()`: Log google authentication redirection clicks.
* `trackLogout()`: Log user logouts.

### 4.5. Search (Google Recommended Event)
* `trackSearch(topic, category)`: Log topics practice searches. Sends recommended event name `search` with property parameters `search_term` and `category`.

### 4.6. PDF Features (`pdf_features` category)
* `trackPDFUpload(filename)`: File drop event.
* `trackPDFProcessingStarted(docId)`: Document parsing starts.
* `trackPDFProcessingCompleted(docId)`: Parser success.
* `trackPDFUploadFailed(filename)`: Upload errors.

### 4.7. Quiz Generation (`quiz_generation` category)
* `trackQuizGenerationStarted(filename)`: Triggered on user submission.
* `trackQuizGenerated(quizId)`: Successful quiz generation.
* `trackQuizGenerationFailed(error)`: Failed generation details.

### 4.8. Smart Topic Practice (`topic_practice` category)
* `trackTopicPracticeStarted(topic)`: Practicing a topic.
* `trackTopicScrapingStarted(topic)`: Web scraping starting.
* `trackTopicScrapingCompleted(topic)`: Web scraping completed.
* `trackTopicQuizGenerated(quizId)`: Quiz generated from scraped context.
* `trackTopicScrapingFailed(topic)`: Scrape failure details.

### 4.9. Quiz Attempt (`quiz_attempt` category)
* `trackQuizOpened(title)`: Quiz taking opens.
* `trackQuestionAnswered(questionId)`: Picking options.
* `trackCorrectAnswer(questionId)`: Question answered correctly.
* `trackWrongAnswer(questionId)`: Question answered incorrectly.
* `trackQuizSubmitted(quizId)`: Submitted answers.
* `trackQuizCompleted(quizId)`: Attempt finalized.
* `trackQuizScore(title, score, percentage, questionsCount)`: Score breakdown.

### 4.10. Timings & Errors
* `trackTiming(name, valueMs, category)`: Logs execution performance (e.g. generation, scraping, processing).
* `trackError(errorType, page, feature, error?)`: Log exceptions for backend/auth/LLM failures.

---

## 5. Verification & Testing

### 5.1 Local Verification
To test analytics locally:
1. Set `VITE_ENABLE_ANALYTICS=true` inside `.env`.
2. Open your Google Analytics Console dashboard.
3. Go to **Admin -> DebugView**.
4. All actions on localhost will stream immediately into the DebugView Timeline since `debug_mode` configuration is enabled automatically in dev mode.
