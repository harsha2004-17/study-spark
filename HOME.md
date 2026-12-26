# QuizForge — Homepage UI Architecture & Extraction

## 1. Document Purpose and Scope

This document provides a complete, codebase-verified technical and visual extraction of the existing **QuizForge** Homepage (`/`) and **Navbar**, including its parent layout, floating overlays rendered on the homepage, design system tokens, animations, responsive behaviour, accessibility posture, and functional dependencies.

**Scope:**
- **In Scope:** Entry point (`index.html`, `src/main.tsx`, `src/App.tsx`), Homepage (`src/pages/Index.tsx`), Layout wrapper (`src/components/layout/Layout.tsx`), Navbar (`src/components/layout/Navbar.tsx`), Logo (`src/components/layout/Logo.tsx`), ThemeToggle (`src/components/layout/ThemeToggle.tsx`), homepage animations (`src/lib/motion.ts`), design system (`src/index.css`, `tailwind.config.ts`), SEO/Analytics/Auth/Chatbot integrations active on `/`, and Footer rendered by `Layout`.
- **Out of Scope:** Authenticated workspace sidebar/bottom-tab layout (only active on `WORKSPACE_PREFIXES` routes when `user` is truthy), internal quiz/dashboard/blog/landing pages, and any redesign proposals or code modifications.

---

## 2. Project Frontend Overview

- **Framework:** React `^18.3.1` (`react`, `react-dom`) with TypeScript `^5.8.3`
- **Build Tool:** Vite `^5.4.19` (`@vitejs/plugin-react-swc`)
- **Routing:** `react-router-dom` `^6.30.1` (`BrowserRouter`, `Routes`, `Route`)
- **Styling:** Tailwind CSS `^3.4.17` with `tailwindcss-animate` `^1.0.7`, `class-variance-authority` `^0.7.1`, `clsx` `^2.1.1`, `tailwind-merge` `^2.6.0`
- **UI Primitives:** shadcn/ui (`components.json`: `"style": "default"`, `"baseColor": "slate"`, `"cssVariables": true`) built on Radix UI (`@radix-ui/react-dropdown-menu`, `@radix-ui/react-dialog`, `@radix-ui/react-slot`, `@radix-ui/react-tooltip`, etc.)
- **Icons:** `lucide-react` `^0.462.0`
- **Animations:** GSAP `^3.15.1` (`gsap` + `ScrollTrigger`) used on Homepage; `animejs` `^5.1.0` present in `src/lib/motion.ts` (for workspace KPIs/rows, not called on Homepage); `framer-motion` `^12.29.2` in `package.json` (not imported on Homepage or Navbar); CSS `@keyframes` in `src/index.css` and `src/chatbot/components/ChatWidget.tsx`.
- **State & Data Fetching:** `@tanstack/react-query` `^5.83.0`, React Context (`ThemeProvider`, `AuthProvider`, `ChatProvider`), Supabase JS `^2.93.2`
- **SEO & Head Management:** `react-helmet` `^6.1.0` via `src/components/SEO.tsx`

---

## 3. Homepage Entry Point and Routing

1. **HTML Shell (`index.html`):**
   - Loads `<div id="root"></div>` and `<script type="module" src="/src/main.tsx"></script>`.
   - Contains inline pre-paint theme initialization script (`localStorage.getItem('quizforge-theme')`, toggling `document.documentElement.classList` `.dark` before React hydrates; defaults to `dark` if no preference or `prefers-color-scheme: dark`).
   - Loads Google Tag Manager (`gtag.js`) with `%VITE_GA_ID%` (`send_page_view: false`).
   - Contains static JSON-LD schemas (`Organization`, `WebApplication`, `WebSite`, `FAQPage`, `BreadcrumbList`, `HowTo`) and preconnect hints (`fonts.googleapis.com`, `fonts.gstatic.com`, `www.google-analytics.com`, `www.googletagmanager.com`, `supabase.co`).
2. **Application Entry (`src/main.tsx`):**
   - Imports `./index.css` (which imports Google Fonts and Tailwind layers).
   - Calls `initAnalytics()` from `@/lib/analytics`.
   - Mounts `<App />` into `#root` via `createRoot`.
3. **Root Providers & Router (`src/App.tsx`):**
   - Wraps application in: `QueryClientProvider` → `ThemeProvider` → `AuthProvider` → `TooltipProvider`.
   - Renders global `<Toaster />`, `<Sonner />`, and `<BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>`.
   - Inside `BrowserRouter`, renders `<AnalyticsTracker />` (returns `null`, tracks route changes via `trackPage`) and `<FeedbackModal />` (inactive on `/` per `getRouteExperience('/')`).
   - Uses `React.lazy()` + `<Suspense fallback={<RouteFallback />}>` for route-level code splitting.
   - Route `<Route path="/" element={<Index />} />` maps `/` to `src/pages/Index.tsx`.
4. **Homepage Wrapper (`src/pages/Index.tsx` → `src/components/layout/Layout.tsx`):**
   - `Index` wraps its content in `<Layout>`.
   - In `Layout.tsx`, `isWorkspaceRoute` is `false` on `/` (since `/` is not in `WORKSPACE_PREFIXES`), so `Layout` always renders the public shell:
     - `ChatProvider`
     - `<div className="min-h-screen flex flex-col bg-background">`
       - `<Navbar />` (when `!hideNavbar`)
       - `<main className="flex-1">{children}</main>`
       - `<footer>...</footer>` (when `!hideFooter`)
       - `<ChatbotWelcome />` (renders `<ChatWidget />` + `<ChatbotWelcomeBubble />`)
       - `<ChatWindow />` (renders modal drawer when `isOpen === true`)

---

## 4. Homepage Component Hierarchy

```mermaid
flowchart TD
    Root["#root (index.html)"] --> Main["main.tsx"]
    Main --> App["App.tsx"]
    App --> QCP["QueryClientProvider"]
    QCP --> TP["ThemeProvider (src/context/ThemeProvider.tsx)"]
    TP --> AP["AuthProvider (src/hooks/useAuth.tsx)"]
    AP --> TTP["TooltipProvider"]
    TTP --> BR["BrowserRouter"]
    BR --> AT["AnalyticsTracker (src/components/AnalyticsTracker.tsx)"]
    BR --> FM["FeedbackModal (inactive on /)"]
    BR --> Index["Index (src/pages/Index.tsx)"]

    Index --> Layout["Layout (src/components/layout/Layout.tsx)"]
    Layout --> CP["ChatProvider (src/chatbot/context/ChatProvider.tsx)"]
    CP --> Navbar["Navbar (src/components/layout/Navbar.tsx)"]
    CP --> MainEl["&lt;main&gt; Homepage Content"]
    CP --> Footer["&lt;footer&gt; (inside Layout.tsx)"]
    CP --> CW["ChatbotWelcome (src/features/chatbot/components/ChatbotWelcome.tsx)"]
    CP --> CWin["ChatWindow (src/chatbot/components/ChatWindow.tsx)"]

    Navbar --> Logo["Logo (src/components/layout/Logo.tsx)"]
    Navbar --> ThemeToggle["ThemeToggle (src/components/layout/ThemeToggle.tsx)"]
    Navbar --> NavBtn["Button (src/components/ui/button.tsx)"]
    ThemeToggle --> DDM["DropdownMenu (src/components/ui/dropdown-menu.tsx)"]

    CW --> CWidget["ChatWidget (src/chatbot/components/ChatWidget.tsx)"]
    CW --> CWBubble["ChatbotWelcomeBubble (src/features/chatbot/components/ChatbotWelcomeBubble.tsx)"]

    MainEl --> SEO["SEO (src/components/SEO.tsx)"]
    MainEl --> S1["Section 1: Architectural Split Hero"]
    MainEl --> S2["Section 2: System Architecture Manifesto"]
    MainEl --> S3["Section 3: Ruled Exam Tracks Ledger"]
    MainEl --> S4["Section 4: Editorial Journal (conditional)"]
    MainEl --> S5["Section 5: Ruled FAQ"]

    S1 --> HeroBtn["Button (src/components/ui/button.tsx)"]
```

**Shared vs. Homepage-Specific Relationship:**
- `Layout`, `Navbar`, `Logo`, `ThemeToggle`, `Button`, `DropdownMenu`, `SEO`, `ChatProvider`, `ChatbotWelcome`, and `ChatWindow` are **shared** across public and/or app routes.
- `Index.tsx` sections 1–5 (Hero + Specimen Card, System Architecture Manifesto, Exam Tracks Ledger, Editorial Journal, Ruled FAQ) are **homepage-specific** inline JSX blocks inside `src/pages/Index.tsx` (none extracted into separate section component files).

---

## 5. Navbar — Complete UI Extraction

### 5.1 Component Structure
- **Source File:** `src/components/layout/Navbar.tsx` (184 lines)
- **Parent:** `Layout` (`src/components/layout/Layout.tsx`)
- **Outer Container:** `<header className="sticky top-0 z-50 w-full border-b bg-background">`
- **Inner Nav Container:** `<nav className="container mx-auto flex h-16 md:h-24 items-center justify-between">`
- **Child Slots (Left to Right on Desktop):**
  1. `<Logo />` (`src/components/layout/Logo.tsx`)
  2. Primary Navigation Links container (`<div className="hidden md:flex items-center gap-8">`)
  3. Right Actions container (`<div className="hidden md:flex items-center gap-6">`) containing `<ThemeToggle />` + auth-conditional controls
  4. Mobile Controls container (`<div className="flex items-center gap-2 md:hidden">`) containing `<ThemeToggle />` + menu toggle `<Button>`
- **Mobile Drawer (Conditional):** Rendered immediately below `<nav>` inside `<header>` when `mobileMenuOpen === true`.

### 5.2 Branding and Logo
- **Source File:** `src/components/layout/Logo.tsx` (21 lines)
- **Implementation:** Pure typographic wordmark (zero image or SVG assets).
- **Markup:**
  ```tsx
  <Link to="/" className="inline-flex items-baseline gap-1.5 group focus:outline-none" aria-label="QuizForge Home">
    <span className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
      Quiz<span className="italic text-primary">Forge</span>
    </span>
    <span className="hidden sm:inline-block font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-muted-foreground border-l border-border pl-2">
      Atelier
    </span>
  </Link>
  ```
- **Typography & Sizing:**
  - `QuizForge`: `font-display` (`Fraunces`), `text-xl` (20px) on `<640px`, `sm:text-2xl` (24px) on `>=640px`, `font-semibold` (600), `tracking-tight`. `Forge` is `italic text-primary`.
  - `Atelier` tag: Hidden on `<640px` (`hidden sm:inline-block`), `font-mono-tabular` (`JetBrains Mono`), `text-[10px]`, `uppercase`, `tracking-[0.18em]`, `text-muted-foreground`, `border-l border-border pl-2`.
- **Behaviour:** Navigates to `/` via React Router `<Link>`.

### 5.3 Navigation Elements

**Public Links (Always rendered):**
1. `Quizzes` → `/quizzes`
2. `Categories` → `/topic-practice`
3. `Blog` → `/blog`

**Authenticated-Only Links (Rendered when `user` is truthy from `useAuth()`):**
4. `Dashboard` → `/dashboard`
5. `Import` → `/upload`
6. `Review` → `/review`
7. `Analytics` → `/analytics`
8. `Settings` → `/settings`

*Note:* On desktop, all links use `text-base font-bold text-muted-foreground hover:text-foreground transition-colors`. In the mobile drawer, all links use `block text-sm py-2 text-muted-foreground hover:text-foreground`.

### 5.4 Dropdowns and Menus
- **Navbar Dropdowns:** None on navigation links.
- **ThemeToggle Dropdown:** `ThemeToggle` (`src/components/layout/ThemeToggle.tsx`) uses shadcn/ui `DropdownMenu` (`@radix-ui/react-dropdown-menu`) with `align="end"`:
  - Trigger: `<Button variant="ghost" size="icon" aria-label="Toggle theme">` (`h-10 w-10 rounded-full border border-border bg-background hover:bg-accent hover:text-accent-foreground`).
  - Content: `w-36 min-w-[8rem] bg-popover text-popover-foreground border border-border rounded-md shadow-md p-1`, `z-50`.
  - Items: `Light` (`Sun` icon), `Dark` (`Moon` icon), `System` (`Laptop` icon). Active item receives `bg-accent font-semibold text-accent-foreground`; inactive receives `text-muted-foreground`.
- **Mobile Menu Drawer:** Controlled by `const [mobileMenuOpen, setMobileMenuOpen] = useState(false)`. Opens below `<nav>` inside `<header>` (`md:hidden border-t bg-background animate-fade-in`).

### 5.5 User Controls and Authentication
- **Unauthenticated (`!user`):**
  - Desktop:
    - `<ThemeToggle />`
    - `<Link to="/auth" className="text-base font-bold text-muted-foreground hover:text-foreground transition-colors">Sign In</Link>`
    - `<Link to="/auth?mode=signup"><Button>Get Started</Button></Link>` (default `Button`: `h-10 px-4 py-2 rounded-lg bg-primary text-primary-foreground`)
  - Mobile Drawer (below `border-t border-border pt-3`):
    - `Sign In` link (`/auth`)
    - `<Button size="sm" className="w-full">Get Started</Button>` (`/auth?mode=signup`)
- **Authenticated (`user` truthy):**
  - Desktop:
    - `<ThemeToggle />`
    - `<span className="text-base text-muted-foreground">{user.email}</span>` (no avatar image)
    - `<Button variant="ghost" onClick={handleSignOut}>Sign Out</Button>`
  - Mobile Drawer (below `pt-3 border-t`):
    - `<Button variant="ghost" size="sm" onClick={handleSignOut} className="w-full justify-start">Sign Out</Button>` (note: `user.email` is not displayed in mobile drawer).

### 5.6 Visual Styling
- **Positioning & Z-index:** `sticky top-0 z-50 w-full`
- **Height:** `h-16` (64px) on `<768px`, `md:h-24` (96px) on `>=768px`. (Browser-measured `<header>` height including `1px` bottom border: `64.8px` mobile, `96.8px` desktop).
- **Container Width & Padding:** `.container` (`max-w-[1200px]` at `2xl`, centered via `mx-auto`, horizontal padding `1rem` default, `1.5rem` `sm`, `2rem` `lg`).
- **Background & Border:** `bg-background border-b` (`1px solid hsl(var(--border))`). No backdrop blur or shadow on `<header>`.
- **Gaps:** `gap-8` (32px) between desktop nav links; `gap-6` (24px) between right-side actions; `gap-2` (8px) between mobile `ThemeToggle` and `Menu` button.
- **Icons:** `ThemeToggle` uses `Sun`, `Moon`, `Laptop` from `lucide-react`. Mobile toggle button uses plain text `'Menu'` / `'Close'` (no hamburger SVG icon).

### 5.7 Responsive Behaviour
- **Breakpoint:** `md` (`768px`) is the single collapse threshold for the Navbar; `sm` (`640px`) controls the `Atelier` subtitle visibility in `<Logo />`.
- **Desktop / Tablet (`>=768px`):** Full horizontal bar (`h-24`), Logo + `Atelier`, center links (`gap-8`), right `ThemeToggle` + auth controls (`gap-6`). Mobile controls hidden (`md:hidden`).
- **Mobile (`<768px`):** Compact bar (`h-16`), Logo (`Atelier` hidden below `640px`), right-side `ThemeToggle` + `Menu`/`Close` text button (`gap-2`). Center links and desktop auth controls hidden (`hidden md:flex`).
- **Mobile Menu Toggle:** Clicking `Menu` sets `mobileMenuOpen = true`, revealing the stacked drawer with `animate-fade-in` (`400ms ease-out`). Clicking any link or `Close` sets `mobileMenuOpen = false`.

### 5.8 Interactions and Dependencies
- `useAuth()` (`src/hooks/useAuth.tsx`): Supplies `user` and `signOut()`. `handleSignOut` awaits `signOut()` (which calls `trackLogout()` and `supabase.auth.signOut()`) then calls `navigate('/')`.
- `useTheme()` (`src/context/ThemeProvider.tsx`): Supplies `currentTheme` and `setTheme(theme)` inside `ThemeToggle`, persisting `"quizforge-theme"` in `localStorage` and toggling `.dark` on `<html>`.
- `useNavigate()` (`react-router-dom`): Used for post-sign-out redirect to `/`.

---

## 6. Homepage — Complete Section Inventory

### 6.1 Section Order
Rendered inside `<main className="flex-1">` from `src/pages/Index.tsx` (plus `<footer>` from `Layout.tsx`):
1. **Architectural Split Hero** (`section` #1, lines 95–222)
2. **System Architecture Manifesto** (`section` #2, lines 225–260)
3. **Ruled Exam Tracks Ledger** (`section` #3, lines 263–300)
4. **Editorial Journal** (`section` #4, lines 303–346 — conditional on `recentPosts.length > 0`)
5. **Ruled FAQ** (`section` #5, lines 349–384)
6. **Site Footer** (`footer` in `src/components/layout/Layout.tsx`, lines 217–240)
7. **Floating AI Chatbot Launcher, Welcome Bubble & Chat Window** (`Layout.tsx` lines 241–242)

### 6.2 Individual Section Analysis

#### Section 1: Architectural Split Hero (`src/pages/Index.tsx#L95-L222`)
- **Structure:** 12-column responsive grid (`grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start`) over a subtle `.editorial-grid-bg` overlay (`opacity-50 [mask-image:radial-gradient(ellipse_at_top,black_40%,transparent_80%)] pointer-events-none`).
- **Left Column (`lg:col-span-7 space-y-7 pt-2`):**
  - Eyebrow (`data-hero-eyebrow`): Horizontal `h-px w-6 bg-primary` rule + `"TEXT-FIRST STUDY ATELIER · GATE · JEE · NEET · UPSC"`.
  - `<h1>` (`data-hero-title`): `"Dense syllabi, distilled into exam-ready mastery."` (`exam-ready` in `italic font-normal text-primary`).
  - Lead Copy (`data-hero-copy`): `"Parse PDFs directly in your browser with zero bucket bloat. Run server-graded timed exams without answer leakage, and lock in weak concepts via SM-2 spaced repetition."`
  - CTA Row (`flex flex-col sm:flex-row gap-3 pt-1`):
    - Primary CTA (`data-hero-cta`): `<Button size="lg" className="w-full sm:w-auto gap-2 px-7 h-12 rounded-none font-medium">` → `"Open Workspace"` (`/dashboard` if `user`) or `"Begin Free Session"` (`/auth?mode=signup` if `!user`) + `ArrowRight` icon.
    - Secondary CTA (`data-hero-cta`): `<Button size="lg" variant="outline" className="w-full sm:w-auto gap-2 h-12 rounded-none bg-background/80">` → `Sparkles` icon + `"Topic Practice"` (`/topic-practice` if `user`) or `"Browse Exam Tracks"` (`/gate-quizzes` if `!user`).
  - Metrics Strip (`grid grid-cols-3 gap-4 pt-6 border-t max-w-lg text-xs`):
    - `0 Bytes` / `S3 PDF storage`
    - `Server-Timed` / `Authoritative grading`
    - `SM-2` / `Spaced retention`
- **Right Column (`lg:col-span-5`, `data-hero-specimen`):**
  - Interactive Ruled Exam Specimen Sheet (`border-t-2 border-t-primary border-x border-b bg-card shadow-lg`).
  - Header bar (`px-5 py-3 border-b bg-muted/30`): `"SPECIMEN 01 · GATE CSE"` + `Clock` icon + `"14:28"` (static display).
  - Body (`p-5 sm:p-6 space-y-5`):
    - Source metadata: `"SOURCE: Operating_Systems.pdf · CHUNK #04 · P.12"`.
    - Question: `"Which statement accurately describes Belady’s anomaly in virtual memory page replacement?"`
    - 4 interactive option `<button>` rows (`A.`–`D.`) separated by `divide-y border-y`. Clicking sets `selectedOpt` state; highlights correct answer (`idx === 1`) in `bg-success/10` with `CheckCircle2` icon, and wrong chosen answer in `bg-destructive/10` with `XCircle` icon.
    - Footer hint/rationale: Prompt text before selection; `"Verified Rationale: ..."` callout (`bg-muted/50 p-3.5 border-l-2 border-primary`) after any option is clicked.

#### Section 2: System Architecture Manifesto (`src/pages/Index.tsx#L225-L260`)
- **Structure:** Full-bleed inverted band (`data-scroll-band className="bg-foreground text-background py-16 sm:py-24"`).
- **Header (`max-w-2xl mb-12`):** Eyebrow `"SYSTEM ARCHITECTURE"` + `<h2>` `"Engineered for serious retention, not surface-level quizzes."`
- **3-Column Grid (`grid-cols-1 md:grid-cols-3 gap-10 md:gap-8 border-t border-background/15 pt-10`):**
  - `01` — `Text-First Ingestion`
  - `02` — `Authoritative Exam Engine`
  - `03` — `SM-2 Review Loop`

#### Section 3: Ruled Exam Tracks Ledger (`src/pages/Index.tsx#L263-L300`)
- **Structure:** Container band (`data-scroll-band className="container mx-auto px-4 py-16 sm:py-24"`).
- **Header (`flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10`):**
  - Eyebrow `"CALIBRATED TRACKS"` + `<h2>` `"Built for national entrance exams"`
  - Action link: `"Launch Topic Practice"` → `/topic-practice` (`ArrowRight` icon).
- **Ledger List (`divide-y border-y`):** 4 full-width clickable `<Link>` rows (`EXAM_TRACKS`):
  - `01 / GATE` — `GATE CSE & Engineering` → `/gate-quizzes`
  - `02 / JEE` — `JEE Main & Advanced` → `/jee-quizzes`
  - `03 / NEET` — `NEET UG Medical` → `/neet-quizzes`
  - `04 / UPSC` — `UPSC CSE Prelims` → `/upsc-quizzes`
  - Each row has hover background `hover:bg-muted/30`, title color shift `group-hover:text-primary`, and arrow translation `group-hover:translate-x-1`.

#### Section 4: Editorial Journal (`src/pages/Index.tsx#L303-L346`)
- **Conditional Rendering:** `recentPosts.length > 0`, where `recentPosts = Object.values(blogPostsRegistry).slice(0, 3)`.
- **Structure:** `data-scroll-band className="border-t bg-card/40 py-16"`.
- **Header:** Eyebrow `"JOURNAL"` + `<h2>` `"Preparation Guides"` + `"All articles"` link → `/blog`.
- **3-Column Divided Grid (`grid-cols-1 md:grid-cols-3 gap-8 divide-y md:divide-y-0 md:divide-x`):**
  - Renders 3 `<Link to={/blog/${post.slug}}>` cards showing `post.category`, `post.title` (`line-clamp-2`), `post.metaDescription` (`line-clamp-2`), and `"Read essay →"`.

#### Section 5: Ruled FAQ (`src/pages/Index.tsx#L349-L384`)
- **Structure:** `data-scroll-band className="border-t py-16"` with `container mx-auto px-4 max-w-3xl`.
- **Header (`text-center mb-10`):** Eyebrow `"CLARIFICATIONS"` + `<h2>` `"Frequently Asked Questions"`.
- **Accordion (`divide-y border-y`):** 4 items (`FAQS` array). Single-open state (`openFaq`, initialized to `0` so the first FAQ is open by default). Toggle button displays `−` when open, `+` when closed.

#### Section 6: Site Footer (`src/components/layout/Layout.tsx#L217-L240`)
- **Structure:** `<footer className="border-t py-10 mt-12 bg-card/40">`.
- **Top Row:** Brand name `"QuizForge"` + tagline + 7 `<Link>` items (`GATE` `/gate-quizzes`, `JEE` `/jee-quizzes`, `NEET` `/neet-quizzes`, `UPSC` `/upsc-quizzes`, `Blog` `/blog`, `Support` `/support`, `Feedback` `/feedback`).
- **Bottom Row (`mt-6 pt-6 border-t text-xs text-muted-foreground`):** `© {new Date().getFullYear()} QuizForge. All rights reserved.`

### 6.3 Layout and Dimensions
- **Container:** `.container` (`max-w: 1200px` at `2xl`, `mx-auto`, `px-4` in sections).
- **Section Vertical Padding:**
  - Hero: `py-14 sm:py-20 lg:py-28`
  - Architecture Manifesto: `py-16 sm:py-24`
  - Exam Tracks: `py-16 sm:py-24`
  - Journal: `py-16`
  - FAQ: `py-16` (`max-w-3xl`)
  - Footer: `py-10 mt-12`

### 6.4 Typography
- **Display Font (`Fraunces`):** Used on `h1` (`text-4xl sm:text-6xl lg:text-[4.25rem] font-semibold leading-[1.04]`), `h2` (`text-3xl sm:text-4xl font-semibold` or `text-3xl`), `h3` track/journal titles, specimen question (`text-lg sm:text-xl`), manifesto numerals (`italic text-4xl`), and `Logo`.
- **Sans Font (`Plus Jakarta Sans`):** Body copy (`text-base sm:text-lg`), card descriptions (`text-xs sm:text-sm`), buttons, FAQ questions (`text-sm sm:text-base`), and footer.
- **Mono Font (`JetBrains Mono`, `.font-mono-tabular`):** Section eyebrows (`text-[11px] uppercase tracking-[0.2em] font-semibold`), metric labels, specimen header/source/option letters, track codes (`01 / GATE`), FAQ `+/−` indicators, and `Atelier` badge.

### 6.5 Colours and Backgrounds
- **Page Base:** `bg-background` (`40 25% 98%` light / `222 24% 8%` dark)
- **Hero Grid Overlay:** `.editorial-grid-bg` (`48px × 48px` grid lines in `hsl(var(--border) / 0.45)`)
- **Specimen Card:** `bg-card`, top accent `border-t-2 border-t-primary`, header `bg-muted/30`
- **Manifesto Band:** Inverted `bg-foreground text-background` (dark slate in light mode; warm ivory in dark mode) with `text-primary` accents
- **Journal & Footer:** `bg-card/40`

### 6.6 Images and Assets
- **Homepage Sections 1–5 & Navbar:** **Zero raster images, zero `<img>` tags, and zero custom inline SVGs.** All visual accents are CSS borders, `.editorial-grid-bg`, typography, and `lucide-react` icons.
- **Document Head / PWA Assets (`index.html` & `public/`):** `/quizforge-logo.svg`, `/quizforge-og.svg`, `/manifest.json`, `/browserconfig.xml`.

### 6.7 Buttons and Interactive Elements

| Element | Location | Trigger / Action | Destination / State |
| :--- | :--- | :--- | :--- |
| Primary Hero CTA | `Index.tsx#L127-L132` | Click `<Link>` | `/dashboard` (auth) or `/auth?mode=signup` (anon) |
| Secondary Hero CTA | `Index.tsx#L133-L138` | Click `<Link>` | `/topic-practice` (auth) or `/gate-quizzes` (anon) |
| Specimen Options (A–D) | `Index.tsx#L189-L204` | `onClick` | Sets `selectedOpt` (`0–3`), shows feedback & rationale |
| Topic Practice Link | `Index.tsx#L273-L275` | Click `<Link>` | `/topic-practice` |
| 4 Exam Track Rows | `Index.tsx#L280-L297` | Click `<Link>` | `/gate-quizzes`, `/jee-quizzes`, `/neet-quizzes`, `/upsc-quizzes` |
| All Articles Link | `Index.tsx#L315-L317` | Click `<Link>` | `/blog` |
| 3 Journal Cards | `Index.tsx#L322-L341` | Click `<Link>` | `/blog/${post.slug}` |
| 4 FAQ Buttons | `Index.tsx#L364-L373` | `onClick` | Toggles `openFaq` (`0–3` or `null`) |
| Footer Links (7) | `Layout.tsx#L226-L232` | Click `<Link>` | Exam tracks, `/blog`, `/support`, `/feedback` |
| Chatbot Launcher | `ChatWidget.tsx#L57-L75` | `onClick` | Opens/closes `ChatWindow` (`openChat`/`closeChat`) |
| Welcome Bubble CTAs | `ChatbotWelcomeBubble.tsx#L90-L106` | `onClick` | `"Start Chat"` opens chat; `"Maybe Later"` dismisses bubble |

### 6.8 Animations and Transitions
- **GSAP Timeline (`runHeroChoreography` in `src/lib/motion.ts#L15-L42`):**
  - Runs on mount inside `useEffect` on `rootRef.current`; skipped if `prefers-reduced-motion: reduce`.
  - Hero sequence (`ease: 'power3.out'`): `[data-hero-eyebrow]` (`y: 14, opacity: 0, 0.5s`) → `[data-hero-title]` (`y: 28, opacity: 0, 0.75s, '-=0.3'`) → `[data-hero-copy]` (`y: 18, opacity: 0, 0.55s, '-=0.45'`) → `[data-hero-cta]` (`y: 14, opacity: 0, 0.45s, stagger: 0.08, '-=0.35'`) → `[data-hero-specimen]` (`y: 24, opacity: 0, scale: 0.98, 0.7s, '-=0.55'`).
  - ScrollTrigger bands (`[data-scroll-band]` on Sections 2–5): `y: 26, opacity: 0, duration: 0.7, ease: 'power2.out'`, `start: 'top 86%'`, `once: true`.
  - Cleanup: `ctx.revert()` on unmount.
- **CSS Transitions & Keyframes:**
  - Navbar mobile drawer: `animate-fade-in` (`fadeIn 400ms ease-out` in `src/index.css`).
  - `Button`: `transition-all duration-200 ease-out active:scale-[0.98]`.
  - Exam Track arrows: `group-hover:translate-x-1 transition-all`.
  - Chatbot Launcher: `chatbot-float` (`3s ease-in-out infinite`, pauses on hover) + `duration-500 ease-out` entrance after `2000ms` delay (`useChatbotWelcome.ts`).
  - Chatbot Welcome Bubble: Appears at `2500ms`, auto-hides after `5000ms` of inactivity via `fading` (300ms) → `shrinking` (200ms) → `hidden`.

---

## 7. Existing Design System

### 7.1 Colour Palette (`src/index.css#L9-L101`)
All colours are defined as HSL CSS variables and mapped in `tailwind.config.ts`:

| Token | Light Mode (`:root`) | Dark Mode (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `40 25% 98%` | `222 24% 8%` |
| `--foreground` | `224 28% 12%` | `40 20% 94%` |
| `--card` / `--popover` | `0 0% 100%` | `222 22% 11%` |
| `--primary` | `221 83% 48%` | `217 91% 62%` |
| `--primary-foreground` | `0 0% 100%` | `222 24% 8%` |
| `--secondary` | `38 22% 94%` | `222 18% 15%` |
| `--muted` | `38 18% 93%` | `222 18% 15%` |
| `--muted-foreground` | `220 12% 44%` | `220 12% 62%` |
| `--accent` | `221 70% 95%` | `217 45% 18%` |
| `--accent-foreground` | `221 83% 38%` | `217 91% 72%` |
| `--success` | `158 72% 36%` | `158 58% 54%` |
| `--warning` | `36 92% 48%` | `43 96% 56%` |
| `--destructive` | `0 76% 52%` | `0 82% 65%` |
| `--border` | `36 16% 88%` | `222 16% 19%` |
| `--input` | `36 16% 86%` | `222 16% 20%` |
| `--ring` | `221 83% 48%` | `217 91% 62%` |

### 7.2 Typography System
- **Source:** Google Fonts `@import` in `src/index.css#L1`:
  - `Fraunces` (opsz `9..144`, weights `500, 600, 700`) → `font-display` (`letter-spacing: -0.02em` on `h1` & `.font-display`)
  - `Plus Jakarta Sans` (weights `400, 500, 600, 700`) → `font-sans` (default `body`)
  - `JetBrains Mono` (weights `400, 500, 600`) → `font-mono` / `.font-mono-tabular` (`font-variant-numeric: tabular-nums`)

### 7.3 Spacing System
- **Border Radius:** `--radius: 0.625rem` (`10px`), `lg: var(--radius)`, `md: calc(var(--radius) - 2px)`, `sm: calc(var(--radius) - 4px)`. Note: Hero CTA buttons explicitly override with `rounded-none`.
- **Container:** Centered `mx-auto`, max-width `1200px` at `2xl`, padding `1rem` (`DEFAULT`), `1.5rem` (`sm`), `2rem` (`lg`).

### 7.4 Component Styling
- `Button` (`src/components/ui/button.tsx`): `cva` variants (`default`, `destructive`, `outline`, `secondary`, `ghost`, `link`, `accent`, `hero`, `success`) and sizes (`default`, `sm`, `lg`, `xl`, `icon`).
- `DropdownMenu` (`src/components/ui/dropdown-menu.tsx`): Radix-based popover menu used by `ThemeToggle`.

### 7.5 Responsive Breakpoints
Standard Tailwind breakpoints (`sm`: `640px`, `md`: `768px`, `lg`: `1024px`, `xl`: `1280px`, `2xl`: `1536px`, with container capped at `1200px` for `2xl`).

### 7.6 Icon System
- **Library:** `lucide-react` `^0.462.0`.
- **Navbar:** `Sun`, `Moon`, `Laptop` (in `ThemeToggle.tsx`).
- **Homepage:** `ArrowRight`, `CheckCircle2`, `XCircle`, `Clock`, `Sparkles` (in `Index.tsx`).
- **Chatbot Widget:** `MessageCircle` (in `ChatWidget.tsx`).

---

## 8. Functional Dependency Map

### 8.1 State Management
- **Local Component State:**
  - `Navbar.tsx`: `mobileMenuOpen` (`boolean`)
  - `Index.tsx`: `selectedOpt` (`number | null`), `openFaq` (`number | null`, default `0`)
- **Context Providers:**
  - `ThemeProvider`: `currentTheme` (`'light' | 'dark' | 'system'`), `resolvedTheme`, `setTheme`, `toggleTheme` — persisted to `localStorage` key `quizforge-theme`.
  - `AuthProvider`: `user`, `session`, `loading`, `signUp`, `signIn`, `signOut`.
  - `ChatProvider`: `isOpen`, `messages`, `sessionId`, `isLoading`, `isTyping`, `error`, `openChat`, `closeChat`, `sendMessage` — persisted in `localStorage`/`sessionStorage` via `history.ts`, `session.ts`, `chatbotStorage.ts`.

### 8.2 Authentication
- **Supabase Auth (`src/hooks/useAuth.tsx` & `src/integrations/supabase/client.ts`):**
  - `supabase.auth.onAuthStateChange` + `supabase.auth.getSession()` hydrate `user` on initial load.
  - **Must remain unchanged:**
    - `Navbar`: Conditional rendering of `Dashboard`, `Import`, `Review`, `Analytics`, `Settings`, `user.email`, `Sign Out` vs `Sign In`, `Get Started`.
    - `Index.tsx`: Hero primary CTA (`Open Workspace` → `/dashboard` vs `Begin Free Session` → `/auth?mode=signup`) and secondary CTA (`Topic Practice` → `/topic-practice` vs `Browse Exam Tracks` → `/gate-quizzes`).

### 8.3 Database Dependencies
- **Direct DB queries on `/`:** None. `Index.tsx` does not query Supabase tables directly.
- **Static Data:** `blogPostsRegistry` (`src/data/blogPostsData.ts`) is bundled synchronously from `src/data/blogPosts.json`.

### 8.4 API and Edge Functions
- **RAG Chatbot (`ChatProvider` → `RAGService.sendMessage`):** Only triggered if the user opens the floating chatbot and sends a message.
- **Feedback Modal (`FeedbackModal`):** Rendered at `App.tsx` root, but disabled on `/` via `getRouteExperience('/')` (`feedback: false`).

### 8.5 External Integrations
- **Google Analytics 4 (`index.html` + `src/lib/analytics.ts` + `AnalyticsTracker.tsx`):** Tracks page views on route change (`trackPage`), logout (`trackLogout`), user properties (`setUserProperties`), and chat events.
- **Google Fonts:** Loaded via CSS `@import` in `src/index.css`.

### 8.6 Navigation and Routing
- All internal navigation uses React Router `<Link to="...">` and `useNavigate()`.
- Preserving exact route paths (`/`, `/auth`, `/auth?mode=signup`, `/dashboard`, `/upload`, `/quizzes`, `/topic-practice`, `/review`, `/analytics`, `/settings`, `/gate-quizzes`, `/jee-quizzes`, `/neet-quizzes`, `/upsc-quizzes`, `/blog`, `/blog/:postSlug`, `/support`, `/feedback`) is mandatory.

---

## 9. Component Reusability Analysis

- **Shared across almost all pages:** `Layout.tsx` (used by 17+ pages including `Index`, `Dashboard`, `Upload`, `QuizList`, `TopicPractice`, `Review`, `Analytics`, `Settings`, `Support`, `Feedback`, `BlogIndex`, `BlogCategory`, `BlogPostDetail`, `GatePracticeQuizzes`, `JeePracticeQuizzes`, `NeetPracticeQuizzes`, `UpscPracticeQuizzes`, `QuizLandingPage`, `DocumentDetail`, `QuizTaking`), `Navbar.tsx` (rendered by `Layout` on all non-workspace routes), `Logo.tsx` (also imported directly in `Auth.tsx`), `ThemeToggle.tsx`, `Button`, `DropdownMenu`, `SEO.tsx`, `ChatProvider`, `ChatbotWelcome`, `ChatWindow`.
- **Homepage-specific:** All 5 sections in `src/pages/Index.tsx` (`SPECIMEN_OPTIONS`, `EXAM_TRACKS`, `FAQS`, `runHeroChoreography` usage).
- **Caution during redesign:** Modifying `Layout.tsx`, `Navbar.tsx`, `Logo.tsx`, `ThemeToggle.tsx`, `Button`, or CSS variables in `src/index.css` affects all other pages immediately.

---

## 10. Responsive Design Audit

- **Desktop (`1280px`):**
  - Navbar is `96px` (`md:h-24`), horizontal layout with all links, `ThemeToggle`, and auth controls.
  - Hero splits `7:5` (`lg:col-span-7` / `lg:col-span-5`).
  - Manifesto & Journal use 3-column grids (`md:grid-cols-3`).
- **Tablet (`768px`, verified in browser):**
  - Navbar stays in expanded desktop layout (`96.8px` total height).
  - Hero stacks (`grid-cols-1` below `1024px`) so Specimen card sits below Hero text.
  - Manifesto & Journal remain 3 columns (`md:grid-cols-3`).
  - Zero horizontal overflow (`body` `752.8px <= 768px`).
- **Mobile (`375px`, verified in browser):**
  - Navbar collapses to `64.8px` (`h-16`), hides `Atelier` wordmark tag (`<640px`), shows `ThemeToggle` + `"Menu"` button.
  - Mobile drawer opens vertically below header with `"Close"` toggle.
  - Hero CTAs stack full-width (`flex-col`).
  - Zero horizontal overflow (`body` `360px <= 375px`).
- **Known Layout Limitations:**
  - In `Navbar.tsx`, when authenticated on desktop (`md`–`lg`), 8 links + email + `Sign Out` + `ThemeToggle` may crowd `768px–1024px` viewports.
  - On desktop (`1280x800`), the floating `ChatbotWelcomeBubble` (`fixed bottom-24 right-6 z-50`) overlaps the bottom-right area of the Hero Specimen card (`options B–D`) until dismissed.

---

## 11. Accessibility Audit

- **Semantic HTML:** Uses `<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`, `<h1>`–`<h3>`, `<button type="button">`, `<Link>`.
- **Keyboard & Focus:**
  - `Button` includes `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`.
  - `Logo` uses `focus:outline-none` (no visible focus ring).
  - `Navbar` links and FAQ buttons lack explicit `focus-visible:ring` classes (rely on browser default).
- **ARIA Attributes:**
  - `Logo`: `aria-label="QuizForge Home"`.
  - `ThemeToggle`: `aria-label="Toggle theme"`.
  - Mobile menu toggle: `aria-expanded={mobileMenuOpen}`, `aria-label="Toggle navigation menu"`.
  - `ChatWidget` & `ChatWindow`: `aria-label`, `aria-expanded`, `aria-describedby`, `role="dialog"`, `aria-modal="true"`, Escape-key handling, and Tab focus trap.
  - FAQ accordion buttons lack `aria-expanded` and `aria-controls`.
- **Reduced Motion:** Both `src/index.css` (`@media (prefers-reduced-motion: reduce)`) and `src/lib/motion.ts` (`prefersReducedMotion()`) disable GSAP/CSS animations when requested.

---

## 12. Performance Observations

- **Code Splitting:** `Index.tsx` is lazy-loaded via `React.lazy()` in `src/App.tsx`.
- **Zero Image Payloads:** Homepage renders no raster images, keeping LCP purely text/font-bound.
- **Font Loading:** Google Fonts loaded via CSS `@import` in `src/index.css` (render-blocking relative to CSS parsing, though `preconnect` tags exist in `index.html`).
- **Scroll Animations:** `gsap` + `ScrollTrigger` hides Sections 2–5 at `opacity: 0` until `top 86%` enters the viewport (`once: true`).
- **Unused Dependencies in `package.json` (relative to `/`):** `framer-motion` is installed but not used on `/` or `Navbar`.

---

## 13. Homepage Functional Preservation Checklist

- [ ] `ThemeToggle` switches between `light`, `dark`, and `system`, updates `.dark` on `<html>`, and persists `quizforge-theme` in `localStorage`.
- [ ] `Navbar` displays public links (`Quizzes`, `Categories`, `Blog`) and conditionally renders authenticated links (`Dashboard`, `Import`, `Review`, `Analytics`, `Settings`, `user.email`, `Sign Out`) vs (`Sign In`, `Get Started`).
- [ ] `Navbar` mobile drawer opens/closes on mobile (`<768px`) and closes when any link is clicked.
- [ ] `Sign Out` calls `useAuth().signOut()` and navigates to `/`.
- [ ] Hero CTAs route conditionally based on `user` (`/dashboard` & `/topic-practice` when signed in; `/auth?mode=signup` & `/gate-quizzes` when signed out).
- [ ] Hero Specimen Card allows selecting options A–D and reveals `Verified Rationale` + `CheckCircle2`/`XCircle` feedback.
- [ ] Exam Tracks (`GATE`, `JEE`, `NEET`, `UPSC`) and `Launch Topic Practice` link to their respective routes.
- [ ] Editorial Journal renders up to 3 posts from `blogPostsRegistry` linking to `/blog/:slug`, and `"All articles"` links to `/blog`.
- [ ] FAQ accordion toggles open/closed state with first item open by default.
- [ ] Footer links (`GATE`, `JEE`, `NEET`, `UPSC`, `Blog`, `Support`, `Feedback`) route correctly.
- [ ] Floating `ChatWidget`, `ChatbotWelcomeBubble` (2s/2.5s entrance, 5s auto-hide), and `ChatWindow` remain functional on `/`.
- [ ] `AnalyticsTracker` tracks page views on `/`.

---

## 14. Homepage Redesign Preparation

- **Safe to Redesign Independently:** All 5 sections in `src/pages/Index.tsx` (JSX layout, typography, spacing, specimen card styling, manifesto, ledger, journal cards, FAQ).
- **Shared Components Requiring Caution:** `Navbar.tsx`, `Layout.tsx`, `Logo.tsx`, `ThemeToggle.tsx`, `Button`, and `:root`/`.dark` CSS tokens in `src/index.css` (shared across 17+ routes).
- **Functional Code Not to Rewrite:** `useAuth.tsx`, `ThemeProvider.tsx`, `ChatProvider.tsx`, `useChatbotWelcome.ts`, `AnalyticsTracker.tsx`, `blogPostsData.ts`, and `App.tsx` routing.
- **Observed Gaps/Inconsistencies:**
  - `Index.tsx` passes `jsonLd={jsonLd}` to `<SEO />`, whereas `src/components/SEO.tsx` expects `schemas?: SchemaData[]` (so `Index.tsx`'s dynamic `jsonLd` prop is currently ignored by `SEO.tsx`, though `index.html` has static JSON-LD).
  - `src/App.css` still contains default Vite boilerplate (`#root { max-width: 1280px; padding: 2rem; text-align: center; }`), though it is not imported in `main.tsx` or `App.tsx`.
  - Authenticated desktop `Navbar` has 8 links + email + `Sign Out` + `ThemeToggle`, which can be tight at `md` (`768px`).
  - `ChatbotWelcomeBubble` overlaps the Hero Specimen Card on `1280x800` desktop until dismissed.

---

## 15. Source File Reference

| Component / Module | File Path | Responsibility | Shared / Homepage-specific |
| :--- | :--- | :--- | :--- |
| HTML Shell | `index.html` | Root mount, meta tags, static JSON-LD, pre-paint theme script | Shared |
| Entry Script | `src/main.tsx` | CSS import, `initAnalytics()`, React root mount | Shared |
| App Router | `src/App.tsx` | Providers, lazy routes, `/` → `Index` | Shared |
| Homepage | `src/pages/Index.tsx` | 5 homepage sections, Specimen & FAQ state, GSAP trigger | Homepage-specific |
| Layout Shell | `src/components/layout/Layout.tsx` | Renders `Navbar`, `<main>`, `<footer>`, `ChatbotWelcome`, `ChatWindow` | Shared |
| Navbar | `src/components/layout/Navbar.tsx` | Sticky top nav, auth-conditional links, mobile drawer | Shared |
| Logo | `src/components/layout/Logo.tsx` | Typographic `QuizForge Atelier` wordmark | Shared |
| ThemeToggle | `src/components/layout/ThemeToggle.tsx` | Light / Dark / System dropdown switcher | Shared |
| Button | `src/components/ui/button.tsx` | `cva`-based button variants | Shared |
| DropdownMenu | `src/components/ui/dropdown-menu.tsx` | Radix dropdown primitive | Shared |
| Motion Utils | `src/lib/motion.ts` | `runHeroChoreography` GSAP timeline & ScrollTrigger | Shared (GSAP hero is homepage-specific) |
| Global Styles | `src/index.css` | Fonts, HSL theme tokens, `.editorial-grid-bg`, keyframes | Shared |
| Tailwind Config | `tailwind.config.ts` | Font families, color mappings, container `1200px` | Shared |
| Auth Hook | `src/hooks/useAuth.tsx` | Supabase auth state & `signOut` | Shared |
| Theme Context | `src/context/ThemeProvider.tsx` | Theme persistence & `.dark` class sync | Shared |
| SEO Component | `src/components/SEO.tsx` | `react-helmet` meta, canonical, OpenGraph, JSON-LD | Shared |
| Blog Registry | `src/data/blogPostsData.ts` | Supplies `recentPosts` for Journal section | Shared |
| Chatbot UI | `src/features/chatbot/components/ChatbotWelcome.tsx` | Coordinates `ChatWidget` + `ChatbotWelcomeBubble` | Shared |

---

## 16. Inspection Findings and Verification Status

- **Verified (Source Code + Live Browser at `http://localhost:5173`):**
  - Unauthenticated Homepage & Navbar rendering across Desktop (`1280x800`), Tablet (`768x900`), and Mobile (`375x812`).
  - `ThemeToggle` dropdown open/close and Light/Dark/System switching.
  - Hero Specimen Card click interaction (`CheckCircle2` + `Verified Rationale` reveal).
  - Scroll reveal of Sections 2–5, FAQ single-open accordion toggle, Footer links, and zero horizontal overflow / zero console errors.
  - Mobile `"Menu"` / `"Close"` drawer toggle.
  - Floating AI Chatbot launcher (`~2.6s` appearance) and Welcome Bubble overlap with Hero Specimen Card on `1280x800`.
- **Verified (Source Code Only — Not Executed in Browser):**
  - Authenticated Navbar state (`Dashboard`, `Import`, `Review`, `Analytics`, `Settings`, `user.email`, `Sign Out` button) and authenticated Hero CTA labels/routes (`Open Workspace` → `/dashboard`, `Topic Practice` → `/topic-practice`), as no user session was signed in during browser verification.
  - `SEO.tsx` prop mismatch (`Index.tsx` passes `jsonLd`, `SEO.tsx` reads `schemas`).

---

## 17. Final Homepage Inventory

- **Header:** `Navbar` (`Logo` + 3 public links + 5 auth-only links + `ThemeToggle` + `Sign In` / `Get Started` or `user.email` / `Sign Out` + Mobile `Menu`/`Close` drawer).
- **Sections (5 main + Footer):**
  1. **Architectural Split Hero:** Eyebrow, `h1`, description, 2 CTAs, 3 metric callouts, interactive `SPECIMEN 01 · GATE CSE` MCQ card.
  2. **System Architecture Manifesto:** Full-bleed inverted band with 3 numbered pillars (`01`–`03`).
  3. **Ruled Exam Tracks Ledger:** Header + `Launch Topic Practice` link + 4 track rows (`GATE`, `JEE`, `NEET`, `UPSC`).
  4. **Editorial Journal:** Header + `All articles` link + 3 blog post cards.
  5. **Ruled FAQ:** Header + 4 single-open accordion items.
  6. **Footer:** Brand summary + 7 navigation links + copyright.
- **Overlays:** `ChatWidget` launcher, `ChatbotWelcomeBubble` (homepage-eligible), `ChatWindow` modal drawer.
