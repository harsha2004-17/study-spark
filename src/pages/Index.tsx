import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  FileText,
  ShieldCheck,
  Brain,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { blogPostsRegistry } from '@/data/blogPostsData';
import { SEO } from '@/components/SEO';
import { buildWebSite, buildSoftwareApplication, buildOrganization, buildFAQ } from '@/seo/schemaBuilder';
import { runHeroChoreography } from '@/lib/motion';
import {
  TextIngestionIllustration,
  ExamEngineIllustration,
  SpacedRepetitionIllustration,
  BotanicalSprig,
} from '@/assets/illustrations/AtelierIllustrations';

const SPECIMEN_OPTIONS = [
  "Belady's anomaly occurs in LRU page replacement.",
  "Belady's anomaly can occur in FIFO page replacement.",
  "Optimal page replacement suffers from Belady's anomaly.",
  'Increasing frames always reduces page faults in FIFO.',
];

const HERO_HIGHLIGHTS = [
  {
    index: '01',
    title: 'Text-First Study',
    subtitle: 'No storage. Just knowledge.',
    icon: FileText,
  },
  {
    index: '02',
    title: 'Exam-Ready Content',
    subtitle: 'Curated for real exams.',
    icon: ShieldCheck,
  },
  {
    index: '03',
    title: 'SM-2 Learning',
    subtitle: 'Smarter revision. Better results.',
    icon: Brain,
  },
];

const ARCHITECTURE_PILLARS = [
  {
    num: '01',
    tag: 'BROWSER INGESTION',
    title: 'Text-First Ingestion',
    description:
      'Client-side PDF extraction and clean text chunking keep your study notes fast and lightweight—without storage lockouts.',
    Illustration: TextIngestionIllustration,
  },
  {
    num: '02',
    tag: 'AUTHORITATIVE ENGINE',
    title: 'Authoritative Exam Engine',
    description:
      'Timed exams run on server-enforced deadlines with autosaved answer revisions, zero answer-key leakage, and seamless mid-test resume.',
    Illustration: ExamEngineIllustration,
  },
  {
    num: '03',
    tag: 'RETENTION LOOP',
    title: 'SM-2 Review Loop',
    description:
      'Missed questions flow straight into your spaced repetition deck, scheduling recall sessions right before memory decay sets in.',
    Illustration: SpacedRepetitionIllustration,
  },
];

const EXAM_TRACKS = [
  {
    code: '01 / GATE',
    title: 'GATE CSE & Engineering',
    focus: 'Numerical reasoning, OS/DBMS/Algorithms depth, and conceptual traps.',
    to: '/gate-quizzes',
  },
  {
    code: '02 / JEE',
    title: 'JEE Main & Advanced',
    focus: 'Formula-driven speed drills with close distractor calibration.',
    to: '/jee-quizzes',
  },
  {
    code: '03 / NEET',
    title: 'NEET UG Medical',
    focus: 'High-density NCERT terminology and assertion-reason recall.',
    to: '/neet-quizzes',
  },
  {
    code: '04 / UPSC',
    title: 'UPSC CSE Prelims',
    focus: 'Statement-based GS questions grounded in policy and current affairs.',
    to: '/upsc-quizzes',
  },
];

const FAQS = [
  {
    q: 'Does QuizForge store my raw PDF files?',
    a: 'No. PDFs, Markdown, and text notes are parsed directly in your browser. Only cleaned, structured text chunks are saved securely—so you never hit bulky file storage limits.',
  },
  {
    q: 'How is Timed Exam Mode secured?',
    a: 'Exam attempts are created with an authoritative server deadline. Answer keys and explanations are never sent to the browser until you submit and the server grades your attempt.',
  },
  {
    q: 'What happens when I get a question wrong?',
    a: 'You can add missed questions to your Review Centre with one click, where our SM-2 spaced repetition scheduler brings them back right before you forget them.',
  },
  {
    q: 'Can I generate quizzes without uploading a PDF?',
    a: 'Yes. Use Topic Practice to enter any syllabus topic—QuizForge retrieves grounded web sources, chunks the evidence, and builds a calibrated quiz with citations.',
  },
];

export default function Index() {
  const { user } = useAuth();
  const rootRef = useRef<HTMLDivElement>(null);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    return runHeroChoreography(rootRef.current);
  }, []);

  const recentPosts = Object.values(blogPostsRegistry).slice(0, 3);
  const leadPost = recentPosts[0];
  const secondaryPosts = recentPosts.slice(1, 3);
  const correctIdx = 1;

  const faqSchema = buildFAQ(FAQS.map((f) => ({ question: f.q, answer: f.a })));
  const schemas = [
    { type: 'WebSite', data: buildWebSite() },
    { type: 'WebApplication', data: buildSoftwareApplication() },
    { type: 'Organization', data: buildOrganization() },
    ...(faqSchema ? [{ type: 'FAQPage', data: faqSchema }] : []),
  ];

  return (
    <Layout>
      <SEO
        title="QuizForge — Text-First AI Study & Exam Preparation Studio"
        description="Turn PDFs, lecture notes, and syllabus topics into grounded quizzes, timed exams, and spaced-repetition flashcards for GATE, JEE, NEET, and UPSC."
        canonical="https://quizforge.in/"
        schemas={schemas}
      />

      <div ref={rootRef}>
        {/* 1. Botanical Editorial Hero — Warm Ivory Left + Deep Forest Study Environment Right */}
        <section className="relative -mt-[60px] sm:-mt-[72px] pt-[76px] sm:pt-[96px] overflow-hidden bg-background">
          {/* Desktop Right-Half Study Desk Environment + Organic S-Curve Sweep */}
          <div
            data-hero-env
            className="hidden lg:block absolute inset-y-0 right-0 w-[56%] overflow-hidden pointer-events-none"
          >
            <img
              src="/images/hero-study-desk.jpg"
              alt="Warm-lit wooden study desk with hardcover books and botanical greenery against a deep forest-green wall"
              className="h-full w-full object-cover object-center"
            />
            {/* Deep forest-green atmospheric tint for crisp text legibility */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#12271D]/85 via-[#12271D]/45 to-[#0D1E16]/65" />
            {/* Organic S-curve transition from Warm Ivory / Dark Background into the study scene */}
            <svg
              viewBox="0 0 220 900"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute inset-y-0 -left-1 h-full w-44 xl:w-56 text-background fill-current"
            >
              <path d="M0 0H170C85 240 210 520 55 900H0V0Z" />
            </svg>
          </div>

          <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16 lg:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left Column: Editorial Headline, Description, CTAs & Vertical Feature Timeline */}
              <div className="lg:col-span-5 space-y-6 pt-4 sm:pt-6">
                <div
                  data-hero-eyebrow
                  className="inline-flex items-center gap-2 font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-primary font-semibold"
                >
                  <BotanicalSprig className="h-3.5 w-3.5" />
                  <span>Text-First Study Atelier</span>
                </div>

                <h1 className="font-display text-[2.25rem] sm:text-5xl lg:text-[3.35rem] xl:text-[3.85rem] font-semibold leading-[1.06] tracking-[-0.02em] text-foreground">
                  <span data-hero-line className="block">
                    Learn today,
                  </span>
                  <span data-hero-line className="block">
                    lead{' '}
                    <span className="italic font-normal text-[#2D6A4F] dark:text-[#7CC49A]">
                      tomorrow.
                    </span>
                  </span>
                </h1>

                <p
                  data-hero-copy
                  className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-md"
                >
                  Your personalised exam prep journey, powered by AI.
                </p>

                {/* Conditional Primary & Secondary Actions */}
                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <Link
                    to={user ? '/dashboard' : '/auth?mode=signup'}
                    data-hero-cta
                    className="w-full sm:w-auto"
                  >
                    <Button
                      size="lg"
                      className="w-full sm:w-auto h-11 px-6 rounded-full text-sm font-medium gap-2 shadow-sm"
                    >
                      {user ? 'Open Workspace' : 'Begin Free Session'}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link
                    to={user ? '/topic-practice' : '/gate-quizzes'}
                    data-hero-cta
                    className="w-full sm:w-auto"
                  >
                    <Button
                      size="lg"
                      variant="outline"
                      className="w-full sm:w-auto h-11 px-5 rounded-full text-sm font-medium gap-2 border-border bg-background/80"
                    >
                      <Sparkles className="h-4 w-4 text-primary" />
                      {user ? 'Topic Practice' : 'Browse Exam Tracks'}
                    </Button>
                  </Link>
                </div>

                {/* Three Feature Highlights with Vertical Connectors (No Cards/Boxes) */}
                <div className="pt-4 space-y-0">
                  {HERO_HIGHLIGHTS.map((item, idx) => {
                    const Icon = item.icon;
                    const isLast = idx === HERO_HIGHLIGHTS.length - 1;
                    return (
                      <div key={item.index} data-hero-feature className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-primary/10 text-primary">
                            <Icon className="h-3.5 w-3.5" />
                          </div>
                          {!isLast && (
                            <div className="w-px flex-1 bg-border my-1.5 min-h-[18px]" />
                          )}
                        </div>
                        <div className={!isLast ? 'pb-4' : ''}>
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono-tabular text-[11px] font-semibold text-primary">
                              {item.index}
                            </span>
                            <h2 className="text-sm font-semibold text-foreground">
                              {item.title}
                            </h2>
                          </div>
                          <p className="text-xs sm:text-[13px] text-muted-foreground mt-0.5">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Academic Study Environment + Translucent Dark-Green Question Interface */}
              <div className="lg:col-span-7 relative">
                {/* Mobile / Tablet Study Environment Framing */}
                <div className="relative rounded-2xl overflow-hidden lg:overflow-visible lg:rounded-none">
                  <div className="lg:hidden relative h-48 sm:h-60 w-full overflow-hidden">
                    <img
                      src="/images/hero-study-desk.jpg"
                      alt="Warm-lit wooden study desk with hardcover books and botanical greenery"
                      className="h-full w-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#102319] via-[#102319]/40 to-transparent" />
                  </div>

                  {/* Translucent Dark-Green Interactive Exam Interface */}
                  <div
                    data-hero-specimen
                    className="relative -mt-12 mx-3 mb-3 sm:mx-5 sm:mb-5 lg:m-0 lg:ml-8 xl:ml-14 rounded-2xl border border-[#FAF7F2]/20 bg-[#0F241A]/90 backdrop-blur-md text-[#FAF7F2] shadow-[0_24px_60px_-15px_rgba(8,20,14,0.65)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3.5 border-b border-[#FAF7F2]/15">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-6 px-2 items-center justify-center rounded-full bg-[#84C7A0]/20 font-mono-tabular text-[11px] font-semibold text-[#84C7A0]">
                          Q1
                        </span>
                        <span className="font-mono-tabular text-[11px] uppercase tracking-[0.15em] text-[#FAF7F2]/80">
                          SPECIMEN · GATE CSE
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 font-mono-tabular text-xs text-[#FAF7F2]/75">
                        <Clock className="h-3.5 w-3.5 text-[#84C7A0]" />
                        14:28
                      </span>
                    </div>

                    <div className="p-4 sm:p-6 space-y-4">
                      <div className="font-mono-tabular text-[11px] text-[#FAF7F2]/60">
                        SOURCE: Operating_Systems.pdf · CHUNK #04 · P.12
                      </div>

                      <p className="font-display text-base sm:text-xl leading-snug text-[#FAF7F2]">
                        Which statement accurately describes Belady&apos;s anomaly in virtual memory page replacement?
                      </p>

                      <div className="divide-y divide-[#FAF7F2]/15 border-y border-[#FAF7F2]/15">
                        {SPECIMEN_OPTIONS.map((opt, idx) => {
                          const isChosen = selectedOpt === idx;
                          const isRight = idx === correctIdx;
                          let rowCls = 'hover:bg-[#FAF7F2]/10 text-[#FAF7F2]/90';
                          if (selectedOpt !== null) {
                            if (isRight) {
                              rowCls = 'bg-[#2D6A4F]/55 text-[#FAF7F2]';
                            } else if (isChosen) {
                              rowCls = 'bg-[#9E2A2B]/45 text-[#FAF7F2]';
                            }
                          }
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setSelectedOpt(idx)}
                              className={`w-full text-left min-h-[46px] py-3 px-2.5 text-xs sm:text-sm transition-colors flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84C7A0] ${rowCls}`}
                            >
                              <span className="flex items-baseline gap-3">
                                <span className="font-mono-tabular text-xs font-semibold text-[#84C7A0] shrink-0">
                                  {String.fromCharCode(65 + idx)}.
                                </span>
                                <span>{opt}</span>
                              </span>
                              {selectedOpt !== null && isRight && (
                                <CheckCircle2 className="h-4 w-4 text-[#84C7A0] shrink-0" />
                              )}
                              {selectedOpt !== null && isChosen && !isRight && (
                                <XCircle className="h-4 w-4 text-[#F28482] shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {selectedOpt !== null ? (
                        <div className="text-xs sm:text-[13px] text-[#FAF7F2]/90 leading-relaxed bg-[#FAF7F2]/10 px-3.5 py-3 border-l-2 border-[#84C7A0] rounded-r-md">
                          <span className="font-semibold text-[#FAF7F2]">Verified Rationale:</span> FIFO is not a stack algorithm, so allocating more physical frames can increase page faults. LRU and Optimal satisfy the stack property.
                        </div>
                      ) : (
                        <div className="font-mono-tabular text-[11px] text-[#FAF7F2]/60">
                          Select an option (A–D) to test live Practice Mode feedback
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Flowing Organic Transition Curve into Architecture Section */}
          <div className="relative h-8 sm:h-12 w-full overflow-hidden">
            <svg
              viewBox="0 0 1440 60"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full fill-[#102319]"
            >
              <path d="M0 32C320 64 720 0 1440 38V60H0V32Z" />
            </svg>
          </div>
        </section>

        {/* 2. System Architecture Manifesto — Editorial Storytelling & Custom Illustrations */}
        <section className="bg-[#102319] text-[#FAF7F2] py-12 sm:py-18 lg:py-22">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-8 sm:pb-10">
              <div className="lg:col-span-4 space-y-2">
                <div className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#84C7A0] font-semibold">
                  01 / SYSTEM ARCHITECTURE
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold leading-tight text-[#FAF7F2]">
                  Built for deep retention.
                </h2>
              </div>
              <div className="lg:col-span-8">
                <p className="font-display text-lg sm:text-2xl font-normal leading-snug text-[#FAF7F2]/90 max-w-2xl">
                  Engineered for serious exam preparation, not surface-level quizzes—from in-browser parsing to server-enforced timing and SM-2 recall.
                </p>
              </div>
            </div>

            <div data-arch-rule className="h-px w-full bg-[#FAF7F2]/15" />

            <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#FAF7F2]/15">
              {ARCHITECTURE_PILLARS.map((pillar) => {
                const Illustration = pillar.Illustration;
                return (
                  <div
                    key={pillar.num}
                    data-arch-item
                    className="py-7 lg:py-9 lg:px-8 first:lg:pl-0 last:lg:pr-0 space-y-4"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-display italic text-3xl text-[#84C7A0] leading-none">
                        {pillar.num}
                      </span>
                      <span className="font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#FAF7F2]/60">
                        {pillar.tag}
                      </span>
                    </div>

                    <div className="py-1 text-[#FAF7F2]">
                      <Illustration className="w-full h-28 sm:h-32 text-[#FAF7F2]" />
                    </div>

                    <h3 className="text-lg font-semibold text-[#FAF7F2]">{pillar.title}</h3>
                    <p className="text-sm text-[#FAF7F2]/75 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Calibrated Exam Tracks — Editorial Directory with Academic Still-Life */}
        <section className="py-14 sm:py-20 lg:py-24 border-b border-border bg-background">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Left Editorial Column + Still-Life Image */}
              <div className="lg:col-span-4 space-y-5">
                <div className="space-y-2">
                  <div className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-primary font-semibold">
                    02 / CALIBRATED TRACKS
                  </div>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold text-foreground leading-tight">
                    Built for national entrance exams
                  </h2>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Dedicated tracks calibrated for competitive Indian entrance syllabi—or launch Topic Practice on any subject.
                </p>
                <div className="overflow-hidden rounded-xl border border-border/70">
                  <img
                    data-parallax-img
                    src="/images/exam-tracks-atelier.jpg"
                    alt="Four clothbound exam preparation volumes with a brass pen and botanical leaf on an oak desk"
                    className="w-full h-48 sm:h-56 object-cover"
                    loading="lazy"
                  />
                </div>
                <div>
                  <Link
                    to="/topic-practice"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                  >
                    Launch Topic Practice
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {/* Right Ruled Interactive Track Directory */}
              <div className="lg:col-span-8 divide-y divide-border border-y border-border">
                {EXAM_TRACKS.map((track) => (
                  <Link
                    key={track.code}
                    to={track.to}
                    data-track-row
                    className="group py-5 sm:py-6 px-2 sm:px-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-5 items-start sm:items-center hover:bg-muted/45 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="sm:col-span-3 font-mono-tabular text-xs font-semibold text-primary">
                      {track.code}
                    </span>
                    <div className="sm:col-span-8 space-y-1">
                      <h3 className="font-display text-xl sm:text-2xl font-medium text-foreground group-hover:text-primary transition-colors">
                        {track.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        {track.focus}
                      </p>
                    </div>
                    <div className="hidden sm:flex sm:col-span-1 justify-end">
                      <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4. Editorial Journal — Magazine Publication Layout */}
        {recentPosts.length > 0 && (
          <section className="py-14 sm:py-20 border-b border-border bg-card/40">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-end justify-between gap-4 pb-6 border-b border-border mb-8">
                <div className="space-y-2">
                  <div className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-primary font-semibold">
                    03 / JOURNAL
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-foreground">
                    Preparation Guides
                  </h2>
                </div>
                <Link
                  to="/blog"
                  className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  All articles
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Featured Lead Article with Editorial Masthead Visual */}
                {leadPost && (
                  <Link
                    to={`/blog/${leadPost.slug}`}
                    data-journal-item
                    className="group lg:col-span-6 lg:border-r lg:border-border lg:pr-8 flex flex-col gap-5 pb-6 lg:pb-0 border-b lg:border-b-0 border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="overflow-hidden rounded-xl border border-border/60">
                      <img
                        data-parallax-img
                        src="/images/journal-editorial.jpg"
                        alt="Open archival notebooks, fountain pen, and morning light filtering through leaves"
                        className="w-full h-48 sm:h-56 object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                        loading="lazy"
                      />
                    </div>
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-3 font-mono-tabular text-[11px] uppercase tracking-wider">
                        <span className="text-primary font-semibold">{leadPost.category}</span>
                        {leadPost.readingTime && (
                          <span className="text-muted-foreground">· {leadPost.readingTime}</span>
                        )}
                      </div>
                      <h3 className="font-display text-2xl sm:text-3xl font-medium text-foreground group-hover:text-primary transition-colors leading-snug">
                        {leadPost.title}
                      </h3>
                      <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                        {leadPost.metaDescription}
                      </p>
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-wider font-mono-tabular text-foreground group-hover:text-primary transition-colors inline-flex items-center gap-1.5">
                      Read essay
                      <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </Link>
                )}

                {/* Secondary Stacked Articles */}
                <div className="lg:col-span-6 divide-y divide-border">
                  {secondaryPosts.map((post, idx) => (
                    <Link
                      key={post.slug}
                      to={`/blog/${post.slug}`}
                      data-journal-item
                      className={`group flex flex-col justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        idx === 0 ? 'pb-6' : 'pt-6'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center gap-3 font-mono-tabular text-[11px] uppercase tracking-wider">
                          <span className="text-primary font-semibold">{post.category}</span>
                          {post.readingTime && (
                            <span className="text-muted-foreground">· {post.readingTime}</span>
                          )}
                        </div>
                        <h3 className="font-display text-lg sm:text-xl font-medium text-foreground group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                          {post.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                          {post.metaDescription}
                        </p>
                      </div>
                      <span className="text-xs font-semibold uppercase tracking-wider font-mono-tabular text-foreground group-hover:text-primary transition-colors inline-flex items-center gap-1.5">
                        Read essay
                        <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 5. Clarifications / FAQ */}
        <section data-faq-band className="py-14 sm:py-20 bg-background">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              <div className="lg:col-span-4 space-y-3">
                <div className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-primary font-semibold">
                  04 / CLARIFICATIONS
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-foreground leading-tight">
                  Frequently Asked Questions
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  How QuizForge handles PDFs, server-timed exams, and spaced repetition.
                </p>
                <div className="pt-1">
                  <Link
                    to="/support"
                    className="text-xs font-mono-tabular uppercase tracking-wider text-primary hover:underline inline-flex items-center gap-1.5"
                  >
                    Contact Support
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-8 divide-y divide-border border-y border-border">
                {FAQS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  const panelId = `faq-panel-${idx}`;
                  return (
                    <div key={idx} className="py-4 sm:py-5">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full min-h-[44px] flex items-center justify-between text-left font-medium text-sm sm:text-base text-foreground gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                      >
                        <span>{item.q}</span>
                        <span className="font-mono-tabular text-primary text-lg leading-none shrink-0">
                          {isOpen ? '−' : '+'}
                        </span>
                      </button>
                      {isOpen && (
                        <p
                          id={panelId}
                          className="mt-2.5 text-sm text-muted-foreground leading-relaxed pr-6 max-w-2xl"
                        >
                          {item.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
