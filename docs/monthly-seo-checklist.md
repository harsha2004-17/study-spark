# Monthly SEO & AI Search Maintenance Checklist

This checklist serves as the operational guide for the QuizForge team to sustain and grow search visibility, crawler health, and Conversational Search engine rankings.

---

## 1. Google Search Console & Bing Webmaster Tools (First Week)
* **[ ] Review Indexation Status**: Check the "Indexing" report for any unexpected coverage drops or indexing exclusions.
* **[ ] Audit Manual Actions & Security**: Ensure zero alerts under the "Security & Manual Actions" tab.
* **[ ] Monitor Crawl Stats**: Look for server errors (5xx) or crawl rate changes under Settings -> Crawl stats.
* **[ ] Analyze Impressions & CTR**: Review query performance to find keywords with high impressions but low click-through rates. Optimize titles/descriptions for those terms.

---

## 2. Technical Health & Crawlability (Second Week)
* **[ ] Validate Robots.txt**: Access `https://quizforge.in/robots.txt` and ensure no new public marketing paths are accidentally disallowed.
* **[ ] Test XML Sitemaps**: Confirm the root index sitemap (`sitemap.xml`) loads successfully and that sub-sitemaps (exams, blog, static, etc.) contain correct canonical URLs.
* **[ ] Check Broken Links & 404s**: Run a monthly link crawl using Google Search Console or a tool like Screaming Frog. Fix any broken internal links and configure redirects for deleted paths.
* **[ ] Review Google Analytics 4**: Check that event counts for `quiz_generated`, `sign_up`, `contact_form_submitted`, and `feedback_submitted` are reporting correctly.

---

## 3. On-Page & Content Clusters (Third Week)
* **[ ] Review Metadata & Canonicals**: Check that all new blog posts or landing pages have unique `<title>` and `<meta name="description">` tags and a self-referencing canonical tag.
* **[ ] Content Freshness Refresh**: Audit old blogs or competitive exam notification guides mentioning previous dates (e.g., updating 2025/2026 dates to upcoming schedules where applicable).
* **[ ] Internal Link Audit**: Verify that all new blog posts link back contextually to their pillar landing page (e.g., JEE physics posts linking to `/jee-quizzes`).
* **[ ] Verify Structured Data**: Test 3–4 random pages on the Google Rich Results Test tool. Check that `BlogPosting`, `FAQPage`, and `BreadcrumbList` schemas parse without errors.

---

## 4. User Experience & AI Search Readiness (Fourth Week)
* **[ ] Core Web Vitals Audit**: Check PageSpeed Insights for Largest Contentful Paint (LCP), Cumulative Layout Shift (CLS), and Interaction to Next Paint (INP). Ensure the site passes the mobile and desktop thresholds.
* **[ ] Conversational AI Optimization**: Review how top pages render in AI summaries (e.g., Perplexity, Gemini, ChatGPT). Verify that the Quick Summary block and Definition boxes remain clear and easy to extract.
* **[ ] Accessibility Check**: Ensure all new images have descriptive `alt` tags and interactive buttons have ARIA labels.
