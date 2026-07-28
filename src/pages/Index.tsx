import { useEffect, CSSProperties, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { 
  BookOpen, 
  Calendar, 
  User, 
  ArrowRight, 
  BookMarked,
  Brain,
  FileText,
  Target,
  HelpCircle,
  TrendingUp,
  ShieldCheck,
  GraduationCap,
  Briefcase,
  Coins,
  Train,
  Map,
  FileSpreadsheet,
  Check,
  X
} from 'lucide-react';
import { blogPostsRegistry } from '@/data/blogPostsData';
import { SEO } from '@/components/SEO';
import { buildWebSite, buildSoftwareApplication, buildOrganization, buildFAQ } from '@/seo/schemaBuilder';

/* ─────────────────────────────────────────────
   Animation helpers
   ───────────────────────────────────────────── */
const baseTransition = 'opacity 500ms ease-out, transform 500ms ease-out';

function revealStyle(visible: boolean, delayMs = 0): CSSProperties {
  return {
    opacity: visible ? 1 : 0,
    transform: visible ? 'translateY(0)' : 'translateY(12px)',
    transition: baseTransition,
    transitionDelay: visible ? `${delayMs}ms` : '0ms',
  };
}

/* ─────────────────────────────────────────────
   Data Models
   ───────────────────────────────────────────── */
const chooseReasons = [
  {
    title: 'AI-Powered MCQ Generator',
    desc: 'Convert syllabus topics or custom text into conceptual, high-fidelity MCQs instantly. Designed to test understanding, not just recall.',
    icon: Brain,
  },
  {
    title: 'Intelligent PDF Parser',
    desc: 'Upload complex PDFs, lecture handouts, or notes. Our document processing engine extracts core concepts and creates targeted test sets.',
    icon: FileText,
  },
  {
    title: 'Exam-Calibrated Difficulty',
    desc: 'Practice questions specifically aligned with the style, structure, and depth of JEE, NEET, UPSC, and GATE exams.',
    icon: Target,
  },
  {
    title: 'Detailed AI Explanations',
    desc: 'Learn why answers are correct or incorrect with comprehensive, step-by-step rationales that clarify fundamental concepts.',
    icon: HelpCircle,
  },
  {
    title: 'Performance Analytics',
    desc: 'Track your test history, analyze accuracy trends, and identify knowledge gaps methodically to boost your scores.',
    icon: TrendingUp,
  },
  {
    title: 'Zero Friction Access',
    desc: 'Start practicing for free. No credit card, no subscription, and no upfront cost—designed purely for student success.',
    icon: ShieldCheck,
  },
];

const howItWorksSteps = [
  {
    step: '01',
    title: 'Select Source',
    desc: 'Input a specific syllabus topic or upload a study material PDF.',
    icon: FileText,
  },
  {
    step: '02',
    title: 'AI Analysis',
    desc: 'Our model scans the content to identify key terms, concepts, and formulas.',
    icon: Brain,
  },
  {
    step: '03',
    title: 'Calibrate Difficulty',
    desc: 'The engine structures MCQs matching competitive exam patterns.',
    icon: Target,
  },
  {
    step: '04',
    title: 'Take the Quiz',
    desc: 'Practice inside a focused, interactive, and timed testing environment.',
    icon: BookOpen,
  },
  {
    step: '05',
    title: 'Analyze Explanations',
    desc: 'Get instant, comprehensive explanations for every response.',
    icon: HelpCircle,
  },
  {
    step: '06',
    title: 'Track & Optimize',
    desc: 'Review your performance metrics over time to guide your revision.',
    icon: TrendingUp,
  },
];

const supportedExams = [
  {
    name: 'JEE Mock Tests',
    desc: 'Physics, Chemistry, and Math practice calibrated for JEE Main & Advanced.',
    href: '/jee-quizzes',
    icon: BookOpen,
  },
  {
    name: 'NEET Prep',
    desc: 'Biology, Chemistry, and Physics questions aligned with the latest NEET patterns.',
    href: '/neet-quizzes',
    icon: Brain,
  },
  {
    name: 'UPSC General Studies',
    desc: 'Civil Services GS Paper 1 and CSAT practice covering syllabus topics.',
    href: '/upsc-quizzes',
    icon: Target,
  },
  {
    name: 'GATE Engineering',
    desc: 'Technical subject tests designed for GATE Computer Science, Mech, and more.',
    href: '/gate-quizzes',
    icon: ShieldCheck,
  },
  {
    name: 'CUET Prep',
    desc: 'Domain-specific, language, and general test practice for university entrance.',
    href: '/topic-practice',
    icon: GraduationCap,
  },
  {
    name: 'CAT Aptitude',
    desc: 'Quantitative, logical, and verbal preparation for MBA admissions.',
    href: '/topic-practice',
    icon: Briefcase,
  },
  {
    name: 'SSC & Banking',
    desc: 'Quantitative aptitude, English, and reasoning assessments for government exams.',
    href: '/topic-practice',
    icon: Coins,
  },
  {
    name: 'Railway Exams',
    desc: 'General studies and technical assessments for RRB recruitment.',
    href: '/topic-practice',
    icon: Train,
  },
  {
    name: 'State PSC',
    desc: 'State-specific administrative and civil services practice questions.',
    href: '/topic-practice',
    icon: Map,
  },
  {
    name: 'College Semesters',
    desc: 'Generate custom revision sets directly from your college lecture notes.',
    href: '/topic-practice',
    icon: FileSpreadsheet,
  },
];

const comparisons = [
  {
    metric: 'Question Preparation',
    traditional: 'Spend hours scanning textbooks or searching online for relevant questions.',
    quizforge: 'Instantly turn any topic, page, or document into high-fidelity MCQs.',
  },
  {
    metric: 'Relevance & Calibration',
    traditional: "Practice generic, outdated questions that don't match latest patterns.",
    quizforge: 'Practice calibrated tests modeled on current exam syllabus and trends.',
  },
  {
    metric: 'Learning Explanations',
    traditional: 'Vague answer keys with no explanation or hard-to-find references.',
    quizforge: 'Comprehensive, step-by-step explanations generated for every option.',
  },
  {
    metric: 'Performance Tracking',
    traditional: 'No easy way to pinpoint conceptual mistakes or track baseline growth.',
    quizforge: 'Real-time analytics highlighting accuracy trends and key subject weaknesses.',
  },
  {
    metric: 'Accessibility & Cost',
    traditional: 'High cost of subscription bundles and printed test series.',
    quizforge: 'Completely free to start, allowing unlimited practice at zero initial cost.',
  },
];

const faqs = [
  {
    q: 'How does the AI quiz generator ensure quality?',
    a: 'We utilize advanced AI models to programmatically generate highly accurate practice questions and mock tests. Our system is calibrated against official JEE, NEET, and UPSC syllabus guidelines, ensuring all generated questions meet competitive standards with detailed step-by-step explanations, rather than simple generic trivia.',
  },
  {
    q: 'What document formats are supported by the PDF quiz generator?',
    a: 'Currently, you can upload standard PDF documents containing textbooks, coaching institute notes, or structured syllabus handouts. Our PDF to quiz converter parses the text to instantly construct high-quality multiple-choice questions (MCQs) and mock tests based exclusively on your uploaded material, helping you revise target chapters effectively.',
  },
  {
    q: 'Is the platform free?',
    a: 'Yes, basic usage of our AI quiz maker is completely free for all students. You can generate chapter-wise practice tests and convert PDFs into MCQs at zero cost. We offer a free forever plan with no credit card required, allowing every competitive exam aspirant to access high-quality study resources.',
  },
  {
    q: 'How do the AI quizzes align with the latest UPSC and GATE patterns?',
    a: 'Our AI quiz generator is specifically calibrated against official UPSC General Studies (GS) Paper 1, CSAT, and GATE syllabus frameworks. The platform references actual exam trends to generate questions that match the real exam complexity, conceptual depth, and analytical rigor required to clear these top national-level competitive tests.',
  },
  {
    q: 'Can I practice specific chapters for JEE and NEET?',
    a: 'Yes, absolutely! You can generate highly specific topic-wise or chapter-wise practice tests. Simply enter any syllabus topic (e.g., Deadlock in OS or Kinematics) or upload your NCERT chapters and coaching notes in PDF format. QuizForge will instantly generate custom JEE or NEET level MCQs with answers for focused revision.',
  },
  {
    q: 'Does QuizForge provide explanations for incorrect answers?',
    a: 'Yes. Every practice quiz and mock test generated on our platform includes validated correct answers alongside in-depth, step-by-step AI explanations. This ensures you understand the underlying concepts, clarify doubts, and learn why specific options are correct or incorrect, which is critical for clearing competitive exams.',
  },
  {
    q: 'Are previous year questions (PYQs) included in mock tests?',
    a: 'Yes, our mock test maker references historical competitive exam question styles and NTA trends. For even better results, you can upload PDF files of previous year questions (PYQs) or solved question papers. The AI will parse them to generate highly similar mock variations for targeted practice and revision.',
  },
];

/* ─────────────────────────────────────────────
   FAQ Accordion item
   ───────────────────────────────────────────── */
function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-border last:border-0">
      <button
        id={`faq-${q.slice(0, 20).replace(/\s+/g, '-').toLowerCase()}`}
        className="w-full flex justify-between items-center py-5 text-left font-medium text-foreground hover:text-muted-foreground transition-colors"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="text-[15px]">{q}</span>
        <span className="text-muted-foreground font-mono text-xl leading-none">
          {open ? '−' : '+'}
        </span>
      </button>
      <div
        style={{
          maxHeight: open ? '300px' : '0px',
          overflow: 'hidden',
          transition: 'max-height 300ms ease-out',
        }}
      >
        <p className="pb-5 text-muted-foreground text-[15px] leading-relaxed pr-8">{a}</p>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   Page Component
   ═══════════════════════════════════════════ */
export default function Index() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard');
    }
  }, [user, loading, navigate]);

  /* ── Scroll reveal refs ── */
  const hero = useScrollReveal(0.05);
  const valueSection = useScrollReveal(0.05);
  const featuresSection = useScrollReveal(0.05);
  const howSection = useScrollReveal(0.05);
  const examSection = useScrollReveal(0.05);
  const seoSection = useScrollReveal(0.05);
  const faqSection = useScrollReveal(0.05);
  const ctaSection = useScrollReveal(0.05);

  const homeSchemas = [
    {
      type: "WebSite",
      data: buildWebSite()
    },
    {
      type: "WebApplication",
      data: buildSoftwareApplication()
    },
    {
      type: "Organization",
      data: buildOrganization()
    },
    {
      type: "FAQPage",
      data: buildFAQ(faqs.map(faq => ({ question: faq.q, answer: faq.a })))
    }
  ];

  return (
    <Layout>
      <SEO
        title="QuizForge - AI MCQ & Mock Test Generator for JEE, NEET, UPSC | Practice Tests from PDF"
        description="Upload your syllabus, notes or PDF and instantly generate high-quality AI MCQs, mock tests and practice quizzes for JEE, NEET, UPSC, GATE with detailed explanations. Free plan available. Built for serious aspirants and coaching institutes in India."
        canonical="https://quizforge.in/"
        ogImage="https://quizforge.in/quizforge-og.svg"
        schemas={homeSchemas}
      />
      {/* ━━━ SECTION 1 — HERO ━━━ */}
      <section
        className="py-10 md:py-16"
        ref={hero.ref}
        aria-label="Hero section"
      >
        <div className="container mx-auto px-4 max-w-5xl text-center">
            {/* Badge */}
            <div style={revealStyle(hero.visible, 0)} className="mb-4 flex justify-center">
              <span className="inline-flex items-center gap-2 px-3 py-1 text-[11px] font-mono tracking-wide uppercase bg-muted text-foreground">
                AI-Powered Exam Preparation
              </span>
            </div>

            {/* H1 */}
            <h1
              className="text-4xl md:text-6xl lg:text-7xl font-semibold tracking-tight text-foreground leading-[1.05]"
              style={revealStyle(hero.visible, 50)}
            >
              AI-Powered MCQ & Mock Test Generator for JEE, NEET, UPSC & Competitive Exams
            </h1>

            {/* Subtext */}
            <p
              className="mt-4 md:mt-6 text-base md:text-lg text-muted-foreground leading-relaxed max-w-3xl mx-auto"
              style={revealStyle(hero.visible, 100)}
            >
              QuizForge is a free AI MCQ generator and practice test platform built for serious JEE, NEET, UPSC, and GATE aspirants. Upload your syllabus, notes, or study PDFs to instantly generate high-quality mock tests and custom quizzes with detailed step-by-step explanations.
            </p>

            {/* CTA Buttons */}
            <div
              className="mt-8 md:mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
              style={revealStyle(hero.visible, 150)}
            >
              <Link to="/topic-practice" id="hero-generate-quiz-btn" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="w-full sm:w-auto font-semibold px-8 hover:-translate-y-0.5 transition-all duration-200"
                >
                  Generate Your First AI Quiz Free
                </Button>
              </Link>
              <Link to="/upload" id="hero-upload-pdf-btn" className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto font-semibold px-8 hover:-translate-y-0.5 transition-all duration-200"
                >
                  Upload PDF
                </Button>
              </Link>
            </div>
            
            <p 
              className="mt-3 text-xs text-muted-foreground font-mono"
              style={revealStyle(hero.visible, 180)}
            >
              Free to start. No credit card required.
            </p>

            {/* Trust Badges */}
            <div 
              className="mt-6 md:mt-8 flex flex-wrap justify-center items-center gap-x-6 gap-y-2 text-xs font-mono tracking-wider text-muted-foreground uppercase"
              style={revealStyle(hero.visible, 210)}
            >
              <span>Free to Start</span>
              <span className="hidden sm:inline text-muted-foreground/30">•</span>
              <span>AI-Powered</span>
              <span className="hidden sm:inline text-muted-foreground/30">•</span>
              <span>Exam Calibrated</span>
              <span className="hidden sm:inline text-muted-foreground/30">•</span>
              <span>Trusted by Aspirants</span>
            </div>
        </div>
      </section>

      {/* ━━━ AI SEARCH COMPATIBILITY SUMMARY BLOCK ━━━ */}
      <section className="pb-10 md:pb-12" ref={seoSection.ref}>
        <div 
          className="container mx-auto px-4 max-w-4xl border border-border bg-card p-6 md:p-8 rounded-xl grid grid-cols-1 md:grid-cols-2 gap-8 text-left"
          style={revealStyle(seoSection.visible, 0)}
        >
          <div>
            <h2 className="text-[13px] font-mono tracking-wider uppercase text-muted-foreground mb-2">Quick Summary</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              QuizForge is a free AI-powered quiz generator that transforms textbooks, notes, and study PDFs into interactive practice tests. Calibrated for JEE, NEET, UPSC, and GATE, it uses active recall and timed mocks to enhance retention and identify topic weaknesses.
            </p>
          </div>
          <div className="border-t md:border-t-0 md:border-l border-border pt-6 md:pt-0 md:pl-8">
            <h2 className="text-[13px] font-mono tracking-wider uppercase text-muted-foreground mb-2">What is an AI Quiz Generator?</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              An AI quiz generator is an educational application utilizing Large Language Models (LLMs) to parse text inputs, extract core formulas and definitions, and construct structured multiple-choice questions (MCQs) alongside step-by-step explanations.
            </p>
          </div>
        </div>
      </section>

      {/* ━━━ SECTION 2 — WHY STUDENTS CHOOSE QUIZFORGE ━━━ */}
      <section
        id="why-choose-us"
        className="py-10 md:py-16 border-t border-border"
        ref={valueSection.ref}
        aria-label="Core benefits"
      >
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center mb-8 md:mb-10" style={revealStyle(valueSection.visible, 0)}>
            <h2 className="text-xs font-mono tracking-widest text-muted-foreground uppercase mb-2">
              Core Benefits
            </h2>
            <h3 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
              Why Students Choose QuizForge
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {chooseReasons.map((item, i) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-6 border border-border bg-card text-card-foreground hover:border-foreground/30 transition-all duration-300"
                  style={revealStyle(valueSection.visible, 50 + i * 50)}
                >
                  <div className="w-10 h-10 flex items-center justify-center bg-muted text-foreground mb-6">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h4 className="text-lg font-medium text-foreground mb-3">{item.title}</h4>
                  <p className="text-[15px] text-muted-foreground leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ━━━ SECTION 3 — HOW IT WORKS ━━━ */}
      <section
        id="how-it-works"
        className="py-10 md:py-16 border-t border-border"
        ref={howSection.ref}
        aria-label="Process timeline"
      >
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center mb-8 md:mb-10" style={revealStyle(howSection.visible, 0)}>
            <h2 className="text-xs font-mono tracking-widest text-muted-foreground uppercase mb-2">
              Operational Workflow
            </h2>
            <h3 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
              From Materials to Mastery in Seconds
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {howItWorksSteps.map((item, i) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="border-t border-border pt-6 flex flex-col justify-between"
                  style={revealStyle(howSection.visible, 50 + i * 50)}
                >
                  <div>
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-xs font-mono text-muted-foreground">{item.step}</span>
                      <Icon className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <h3 className="text-base font-medium text-foreground mb-2">{item.title}</h3>
                    <p className="text-[14px] text-muted-foreground leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ━━━ SECTION 4 — SUPPORTED COMPETITIVE EXAMS ━━━ */}
      <section
        className="py-10 md:py-16 border-t border-border bg-muted/30"
        ref={examSection.ref}
        aria-label="Exam categories"
      >
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="mb-8 md:mb-10" style={revealStyle(examSection.visible, 0)}>
            <h2 className="text-xs font-mono tracking-widest text-muted-foreground uppercase mb-2">
              Supported Test Frameworks
            </h2>
            <p className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground max-w-2xl">
              Calibrated Mocks for National Entrance Exams
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {supportedExams.map((card, i) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.name}
                  to={card.href}
                  className="p-5 border border-border bg-card text-card-foreground hover:bg-muted hover:border-foreground/30 transition-all duration-200 flex flex-col justify-between"
                  style={revealStyle(examSection.visible, 50 + i * 30)}
                >
                  <div>
                    <div className="w-8 h-8 flex items-center justify-center bg-muted text-foreground mb-4">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-medium text-foreground mb-1">{card.name}</h3>
                    <p className="text-[12px] text-muted-foreground leading-relaxed mb-4">{card.desc}</p>
                  </div>
                  <div className="text-[12px] font-medium text-foreground flex items-center gap-1">
                    Practice Now <ArrowRight className="w-3 h-3" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ━━━ SECTION 5 — COMPARISON TABLE ━━━ */}
      <section
        className="py-10 md:py-16 border-t border-border"
        ref={featuresSection.ref}
        aria-label="Platform comparison"
      >
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="text-center mb-8 md:mb-10" style={revealStyle(featuresSection.visible, 0)}>
            <h2 className="text-xs font-mono tracking-widest text-muted-foreground uppercase mb-2">
              Platform Comparison
            </h2>
            <h3 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
              Traditional Study Methods vs. QuizForge AI
            </h3>
          </div>

          <div className="overflow-x-auto border border-border" style={revealStyle(featuresSection.visible, 50)}>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-muted border-b border-border">
                  <th className="p-4 md:p-6 text-sm font-semibold text-foreground uppercase tracking-wider">Features</th>
                  <th className="p-4 md:p-6 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Traditional Methods</th>
                  <th className="p-4 md:p-6 text-sm font-semibold text-foreground uppercase tracking-wider bg-muted/50">QuizForge AI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {comparisons.map((item, idx) => (
                  <tr key={idx} className="hover:bg-muted/30">
                    <td className="p-4 md:p-6 font-medium text-foreground text-[14px] md:text-[15px]">{item.metric}</td>
                    <td className="p-4 md:p-6 text-muted-foreground text-[14px] leading-relaxed">
                      <span className="flex items-start gap-2">
                        <X className="w-4 h-4 text-muted-foreground/50 mt-0.5 flex-shrink-0" />
                        <span>{item.traditional}</span>
                      </span>
                    </td>
                    <td className="p-4 md:p-6 text-foreground text-[14px] leading-relaxed bg-muted/30">
                      <span className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-foreground mt-0.5 flex-shrink-0" />
                        <span className="font-medium">{item.quizforge}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ━━━ SECTION 6 — ABOUT & SEO CONTENT BLOCK ━━━ */}
      <section
        className="py-10 md:py-16 border-t border-border bg-muted/30"
        ref={seoSection.ref}
        aria-label="Platform details"
      >
        <div className="container mx-auto px-4 max-w-4xl">
          <div style={revealStyle(seoSection.visible, 0)}>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground mb-6 md:mb-8 text-center">
              About QuizForge: AI-Powered Exam Preparation
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 text-[15px] text-muted-foreground leading-relaxed">
              <div>
                <p className="mb-4">
                  QuizForge is a state-of-the-art{' '}
                  <Link to="/features" className="font-medium text-foreground underline-offset-2 hover:underline">AI-powered quiz generator</Link>{' '}
                  built specifically for competitive exam aspirants.
                  By leveraging advanced language modeling, our platform helps serious students preparing for exams like JEE, NEET, UPSC, and GATE convert any syllabus topic,
                  coaching notes, or textbooks into structured practice MCQs with immediate, detailed explanations.
                </p>
                <p>
                  Traditional learning often involves hours of passive reading. QuizForge shifts your preparation into active recall and spaced repetition.
                  Simply input a concept or upload a PDF to generate a customized mock exam that targets specific chapters, equations, or case studies.
                </p>
              </div>
              <div>
                <p className="mb-4">
                  Our <Link to="/features" className="font-medium text-foreground underline-offset-2 hover:underline">PDF to MCQ parsing engine</Link> is designed to handle complex formatting, scientific concepts,
                  and historical data. It acts as your personalized AI tutor, grading your responses in real-time and providing step-by-step rationales
                  to explain why options are correct or incorrect.
                </p>
                <p>
                  Whether you need a{' '}
                  <Link to="/jee-quizzes" className="font-medium text-foreground underline-offset-2 hover:underline">JEE mock test generator</Link>,
                  a <Link to="/neet-quizzes" className="font-medium text-foreground underline-offset-2 hover:underline">NEET practice test creator</Link>,
                  or a tool to master{' '}
                  <Link to="/upsc-quizzes" className="font-medium text-foreground underline-offset-2 hover:underline">UPSC GS Paper MCQs</Link>,
                  QuizForge delivers high-fidelity questions built to match standardised testing parameters.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ━━━ SECTION 7 — FAQ ━━━ */}
      <section
        className="py-10 md:py-16 border-t border-border"
        ref={faqSection.ref}
        aria-label="Frequently asked questions"
      >
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="mb-8 md:mb-10" style={revealStyle(faqSection.visible, 0)}>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Technical & Preparation FAQs
            </h2>
          </div>

          <div className="border-t border-border" style={revealStyle(faqSection.visible, 50)}>
            {faqs.map((faq) => (
              <FAQItem key={faq.q} q={faq.q} a={faq.a} />
            ))}
          </div>
          <div className="mt-8 pt-6 border-t border-border" style={revealStyle(faqSection.visible, 100)}>
            <p className="text-[13px] text-muted-foreground">
              Dive deeper:{' '}
              <Link to="/features" className="font-medium text-foreground hover:underline underline-offset-2">Explore Platform Features</Link>
              {' · '}
              <Link to="/jee-quizzes" className="font-medium text-foreground hover:underline underline-offset-2">Practice JEE Questions</Link>
              {' · '}
              <Link to="/blog" className="font-medium text-foreground hover:underline underline-offset-2">Read Study Guides</Link>
              {' · '}
              <a href="/about" className="font-medium text-foreground hover:underline underline-offset-2">About QuizForge</a>
            </p>
          </div>
        </div>
      </section>

      {/* ━━━ SECTION 8 — FINAL CTA ━━━ */}
      <section
        className="py-12 md:py-20 border-t border-border text-center"
        ref={ctaSection.ref}
        aria-label="Call to action"
      >
        <div className="container mx-auto px-4 max-w-3xl">
          <h2
            className="text-3xl md:text-5xl font-semibold tracking-tight text-foreground leading-tight mb-4 md:mb-6"
            style={revealStyle(ctaSection.visible, 0)}
          >
            Ready to Practice Smarter?
          </h2>

          <p
            className="text-[17px] text-muted-foreground mb-8 md:mb-10 max-w-2xl mx-auto"
            style={revealStyle(ctaSection.visible, 50)}
          >
            Join thousands of aspirants who are mastering their syllabus, analyzing conceptual weaknesses, and scoring higher with QuizForge. Generate your first custom practice test today.
          </p>

          <div
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
            style={revealStyle(ctaSection.visible, 100)}
          >
            <Link to="/topic-practice" className="w-full sm:w-auto">
              <Button
                size="lg"
                className="w-full sm:w-auto font-medium px-8 transition-colors"
              >
                Start Generating Free
              </Button>
            </Link>
            <Link to="/upload" className="w-full sm:w-auto">
              <Button
                variant="outline"
                size="lg"
                className="w-full sm:w-auto font-medium px-8 transition-colors"
                style={{ backgroundColor: 'transparent' }}
              >
                Upload PDF and Notes
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </Layout>
  );
}
