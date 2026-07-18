# QuizForge Production SEO & AI Search Guide

This document describes the technical architecture, dynamic generators, metadata systems, and publishing pipelines that support search engine visibility and conversational AI search optimization on QuizForge.

---

## 1. Directory Structure & Key Files

* **`index.html`**: Defines global meta configurations, PWA manifest attachments, preconnect pipelines, and loads Google Analytics gtag script natively.
* **`public/robots.txt`**: Governs search crawl instructions, blocking auth and dashboard areas, and pointing to the sitemap index.
* **`scripts/generate-sitemaps.js`**: Recompiles sitemaps (`sitemap-static.xml`, `sitemap-exams.xml`, `sitemap-blog.xml`, etc.) and the primary RSS feed (`feed.xml`) on production builds.
* **`src/seo/schemaBuilder.ts`**: Direct JSON-LD compiler mapping key entities to `BlogPosting`, `FAQPage`, `BreadcrumbList`, `Quiz`, and `Course` structures.
* **`src/components/SEO.tsx`**: React wrapper around `react-helmet` to handle page-specific titles, descriptions, open graphs, twitter cards, and schema injections.

---

## 2. Dynamic Landing Page & Blog Database Engines

To maintain 100% UI stability, all new landing pages and blog articles are served dynamically without code redesign:
* **Landing Page Registry** (`src/data/landingPages.json`): Registers manual routes (like `/pdf-to-quiz`) containing unique metadata, tabular outlines, specific FAQs, internal links, and raw HTML bodies.
* **Blog Registry** (`src/data/blogPosts.json`): Governs manual articles (like `/blog/ai-quiz-generator-guide`) and programmatic notifications, generating dynamic sitemaps and schemas automatically.

---

## 3. Conversational AI Optimization

To maximize visibility inside AI Search platforms (like Perplexity, ChatGPT, and Google AI Overviews):
* **Summary Blocks**: Every major page has a clean text block summarizing "covers, who it is for, and key takeaway" under 100 words.
* **Definition Cards**: Core concept entities (Active Recall, MCQ Generator) feature conversational 50-80 word definitions right at the beginning of the text body.
* **PAA Focus**: FAQs target real-world conversational user queries using natural language styles.

---

## 4. Content Update & Release Workflow

When publishing new articles or updating syllabus guidelines:
1. Register the new post inside `src/data/blogPosts.json` under `manualPosts` or landing pages inside `src/data/landingPages.json` under `manualPages`.
2. Run `npm run build` locally or on Netlify to build the code.
3. The build script automatically compiles fresh sitemaps and updates the RSS feed.
4. Verify changes in Google Search Console by requesting indexation for the new paths.
