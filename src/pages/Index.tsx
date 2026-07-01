import { useEffect, CSSProperties, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { BookOpen, Calendar, User, ArrowRight, BookMarked } from 'lucide-react';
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
   Data
   ───────────────────────────────────────────── */
const valueProps = [
  { title: 'Instant Generation', desc: 'Create quizzes from any topic in seconds using our advanced models.' },
  { title: 'PDF Extraction', desc: 'Upload materials and convert them into structured MCQs automatically.' },
  { title: 'Exam-Focused', desc: 'Questions calibrated strictly for competitive exams like JEE, NEET, UPSC.' },
  { title: 'Detailed Explanations', desc: 'Get in-depth rationale for every answer to deepen your understanding.' },
  { title: 'Performance Metrics', desc: 'Track accuracy over time to methodically improve your baseline score.' },
];

const features = [
  {
    title: 'AI Generation Engine',
    desc: 'Input any syllabus topic to instantly generate exam-level MCQs. Our engine ensures high accuracy, providing correct answers and comprehensive explanations to eliminate rote memorization.',
  },
  {
    title: 'Document Processing',
    desc: 'Securely upload your study materials, coaching handouts, or compiled notes. The platform parses the document and constructs a focused, highly relevant practice set aligned with the text.',
  },
  {
    title: 'Instant Analysis',
    desc: 'Receive immediate, actionable feedback after submission. Review detailed explanations for incorrect answers and access historical performance data to identify structural weak points.',
  },
  {
    title: 'Framework Alignment',
    desc: 'Practice targeted questions optimized for UPSC, NEET, JEE, and GATE. The system dynamically adjusts the difficulty curve to accurately mimic the pressure and parameters of real examinations.',
  },
];

const howItWorks = [
  { step: '01', title: 'Upload Material', desc: 'Provide a topic constraint or upload a PDF document for analysis.' },
  { step: '02', title: 'Knowledge Extraction', desc: 'The system maps core concepts, definitions, and key variables.' },
  { step: '03', title: 'Quiz Assembly', desc: 'Exam-level MCQs are programmatically generated and structured.' },
  { step: '04', title: 'Practice & Review', desc: 'Test your baseline and review the resulting detailed explanations.' },
];

const examCards = [
  { label: 'UPSC Practice', href: '/upsc-quizzes' },
  { label: 'JEE Mock Tests', href: '/jee-quizzes' },
  { label: 'NEET Questions', href: '/neet-quizzes' },
  { label: 'GATE Quiz', href: '/gate-quizzes' },
  { label: 'General Knowledge', href: '/topic-practice' },
];

const faqs = [
  {
    q: 'How does the generation engine ensure quality?',
    a: 'We utilize advanced models to programmatically generate practice questions. Parameters are strict, ensuring questions meet exam-level standards with accurate answers and detailed explanations, rather than generic trivia.',
  },
  {
    q: 'What document formats are supported?',
    a: 'Currently, you can upload standard PDF files containing textbooks, notes, or structured handouts. The system parses the raw text to construct MCQs based exclusively on the provided context.',
  },
  {
    q: 'Is the platform free?',
    a: 'Yes, basic utilization for topic and document processing is currently free. You can generate professional mock tests at no initial cost.',
  },
  {
    q: 'Which standardized tests are supported?',
    a: 'The framework is optimized for UPSC, NEET, JEE, GATE, and general knowledge assessments. We continuously integrate updated parameters for additional standardized examinations.',
  },
  {
    q: 'Are answers and explanations provided?',
    a: 'Yes. Every generated item includes the validated correct answer alongside an in-depth explanation, allowing you to understand the underlying rationale and foundational concepts.',
  },
  {
    q: 'How do the AI quizzes align with the latest UPSC and GATE patterns?',
    a: 'Our AI models are calibrated against official UPSC GS Paper 1 and GATE CSE syllabus frameworks. It generates questions that match real exam complexity, focusing on core chapters and conceptual patterns.',
  },
  {
    q: 'Can I practice specific chapters for JEE and NEET?',
    a: 'Yes! You can choose topic-wise or chapter-wise quiz generation. Simply upload target chapter notes (like Organic Chemistry or Kinematics PDFs) or select pre-configured syllabus categories to start a custom practice test.',
  },
  {
    q: 'Are previous year questions (PYQs) included in mock tests?',
    a: 'Yes, the AI generator references historical question formats and cut-off trends. You can also upload PDF copies of solved past papers, and the platform will parse them to generate similar mock questions for practice.',
  },
];

/* ─────────────────────────────────────────────
   FAQ Accordion item
   ───────────────────────────────────────────── */
function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-zinc-200 dark:border-zinc-800 last:border-0">
      <button
        id={`faq-${q.slice(0, 20).replace(/\s+/g, '-').toLowerCase()}`}
        className="w-full flex justify-between items-center py-5 text-left font-medium text-zinc-900 dark:text-zinc-100 hover:text-zinc-500 dark:hover:text-zinc-400 transition-colors"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="text-[15px]">{q}</span>
        <span className="text-zinc-400 dark:text-zinc-500 font-mono text-xl leading-none">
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
        <p className="pb-5 text-zinc-600 dark:text-zinc-400 text-[15px] leading-relaxed pr-8">{a}</p>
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
  const blogSection = useScrollReveal(0.05);
  const ctaSection = useScrollReveal(0.05);

  const homeSchemas = [
    {
      type: "WebSite",
      data: buildWebSite()
    },
    {
      type: "SoftwareApplication",
      data: buildSoftwareApplication()
    },
    {
      type: "Organization",
      data: buildOrganization()
    },
    {
      type: "FAQPage",
      data: buildFAQ([
        {
          "question": "What is an AI quiz generator?",
          "answer": "An AI quiz generator automatically creates practice questions from text, PDFs, or topics using artificial intelligence. QuizForge uses AI to produce exam-level MCQs with answers and detailed explanations."
        },
        {
          "question": "Can I create a quiz from PDF?",
          "answer": "Yes! Simply upload your PDF — study notes, textbook chapters, or coaching material — and QuizForge will instantly convert it into a structured set of MCQs for practice."
        },
        {
          "question": "Is QuizForge free?",
          "answer": "Yes, basic usage of QuizForge is completely free. You can generate quizzes from topics and PDFs without any cost."
        },
        {
          "question": "Which competitive exams are supported?",
          "answer": "QuizForge supports preparation for UPSC, NEET, JEE, GATE, and general knowledge quizzes."
        },
        {
          "question": "Does it include answers and explanations?",
          "answer": "Yes. Every quiz generated by QuizForge includes the correct answer and a detailed explanation to help you understand the concept."
        }
      ])
    }
  ];

  return (
    <Layout>
      <SEO
        title="QuizForge – Free AI Quiz Generator | Create Practice Tests & MCQs"
        description="Generate quizzes instantly with AI. Upload PDFs, notes, or input topics to create custom multiple-choice questions (MCQs) for UPSC, GATE, JEE, NEET, SSC, and programming exams."
        canonical="https://quizforge.in"
        ogImage="https://quizforge.in/quizforge-og.svg"
        schemas={homeSchemas}
      />
      {/* ━━━ SECTION 1 — HERO ━━━ */}
      <section
        className="py-16 md:py-24"
        ref={hero.ref}
        aria-label="Hero section"
      >
        <div className="container mx-auto px-4 max-w-5xl text-center">
            {/* Badge */}
            <div style={revealStyle(hero.visible, 0)} className="mb-6 flex justify-center">
              <span className="inline-flex items-center gap-2 px-3 py-1 text-[11px] font-mono tracking-wide uppercase bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                AI Generation Engine · V1.0
              </span>
            </div>

            {/* H1 */}
            <h1
              className="text-4xl md:text-6xl lg:text-7xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 leading-[1.05]"
              style={revealStyle(hero.visible, 50)}
            >
              Generate Quizzes Instantly.
              <br />
              <span className="text-zinc-400 dark:text-zinc-500">Master Any Subject.</span>
            </h1>

            {/* Subtext */}
            <p
              className="mt-6 text-base md:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl mx-auto"
              style={revealStyle(hero.visible, 100)}
            >
              Transform your PDFs and study materials into proper, exam-grade MCQs. Engineered specifically for rigorous preparation in JEE, NEET, UPSC, and GATE.
            </p>

            {/* CTA Buttons */}
            <div
              className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
              style={revealStyle(hero.visible, 150)}
            >
              <Link to="/topic-practice" id="hero-generate-quiz-btn" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="w-full sm:w-auto font-semibold px-8 hover:-translate-y-0.5 transition-all duration-200"
                >
                  Generate Quiz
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
        </div>
      </section>

      {/* ━━━ SECTION 2 — VALUE PROPOSITION ━━━ */}
      <section
        className="py-16 md:py-24 border-t border-zinc-200 dark:border-zinc-800"
        ref={valueSection.ref}
        aria-label="Core advantages"
      >
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="mb-12" style={revealStyle(valueSection.visible, 0)}>
            <h2 className="text-xs font-mono tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
              Core Framework
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-12">
            {valueProps.slice(0, 3).map((item, i) => (
              <div
                key={item.title}
                style={revealStyle(valueSection.visible, 50 + i * 50)}
              >
                <h3 className="text-lg font-medium text-zinc-900 dark:text-zinc-100 mb-2">{item.title}</h3>
                <p className="text-[15px] text-zinc-600 dark:text-zinc-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-12 mt-12 pt-12 border-t border-zinc-100 dark:border-zinc-800/50">
             {valueProps.slice(3).map((item, i) => (
              <div
                key={item.title}
                style={revealStyle(valueSection.visible, 150 + i * 50)}
              >
                <h3 className="text-lg font-medium text-zinc-900 dark:text-zinc-100 mb-2">{item.title}</h3>
                <p className="text-[15px] text-zinc-600 dark:text-zinc-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ━━━ SECTION 3 — FEATURES ━━━ */}
      <section
        className="py-16 md:py-24 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/20"
        ref={featuresSection.ref}
        aria-label="Platform capabilities"
      >
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-4" style={revealStyle(featuresSection.visible, 0)}>
              <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 max-w-xs">
                A comprehensive toolset for structural preparation.
              </h2>
            </div>
            
            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-12">
              {features.map((f, i) => (
                <div
                  key={f.title}
                  style={revealStyle(featuresSection.visible, 50 + i * 50)}
                >
                  <h3 className="text-[17px] font-medium text-zinc-900 dark:text-zinc-100 mb-3">{f.title}</h3>
                  <p className="text-[15px] text-zinc-600 dark:text-zinc-400 leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ━━━ SECTION 4 — HOW IT WORKS ━━━ */}
      <section
        className="py-16 md:py-24 border-t border-zinc-200 dark:border-zinc-800"
        ref={howSection.ref}
        aria-label="Process timeline"
      >
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="mb-16" style={revealStyle(howSection.visible, 0)}>
            <h2 className="text-xs font-mono tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
              Operational Workflow
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {howItWorks.map((item, i) => (
              <div
                key={item.step}
                className="border-t border-zinc-200 dark:border-zinc-800 pt-6"
                style={revealStyle(howSection.visible, 50 + i * 50)}
              >
                <div className="text-xs font-mono text-zinc-400 dark:text-zinc-500 mb-4">{item.step}</div>
                <h3 className="text-base font-medium text-zinc-900 dark:text-zinc-100 mb-2">{item.title}</h3>
                <p className="text-[14px] text-zinc-600 dark:text-zinc-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ━━━ SECTION 5 — EXAM PREPARATION ━━━ */}
      <section
        className="py-16 md:py-24 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/20"
        ref={examSection.ref}
        aria-label="Exam categories"
      >
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="mb-12" style={revealStyle(examSection.visible, 0)}>
            <h2 className="text-xs font-mono tracking-widest text-zinc-500 dark:text-zinc-400 uppercase mb-4">
              Supported Parameters
            </h2>
            <p className="text-xl md:text-2xl font-medium text-zinc-900 dark:text-zinc-100 max-w-2xl">
              Practice sets modeled against official examination frameworks for high-fidelity preparation.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {examCards.map((card, i) => (
              <Link
                key={card.label}
                to={card.href}
                className="inline-block px-5 py-3 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[14px] font-medium text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                style={revealStyle(examSection.visible, 50 + i * 30)}
              >
                {card.label} 
                <span className="ml-2 text-zinc-400 dark:text-zinc-500 font-serif">→</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ━━━ SECTION 6 — SEO CONTENT BLOCK ━━━ */}
      <section
        className="py-16 md:py-24 border-t border-zinc-200 dark:border-zinc-800"
        ref={seoSection.ref}
        aria-label="Platform details"
      >
        <div className="container mx-auto px-4 max-w-4xl">
          <div style={revealStyle(seoSection.visible, 0)}>
            <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mb-8">
              The Standard for Online Testing
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-[15px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
              <p>
                QuizForge functions as an advanced <strong className="font-medium text-zinc-900 dark:text-zinc-100">AI quiz generator</strong> engineered for modern educational requirements. 
                Whether you demand rigorous preparation for competitive exams or targeted <strong className="font-medium text-zinc-900 dark:text-zinc-100">MCQ practice</strong> for general knowledge, 
                our <strong className="font-medium text-zinc-900 dark:text-zinc-100">online quiz platform</strong> ensures structural integrity and precision in every set.
              </p>
              <p>
                Our core processing engine enables students to <strong className="font-medium text-zinc-900 dark:text-zinc-100">create quizzes from a PDF</strong> dynamically. 
                By algorithmically analyzing syllabus outlines, textbook chapters, and class notes, the system automatically calibrates difficulty to accurately reflect standardized testing methodologies.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ━━━ SECTION 7 — FAQ ━━━ */}
      <section
        className="py-16 md:py-24 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/20"
        ref={faqSection.ref}
        aria-label="Frequently asked questions"
      >
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="mb-12" style={revealStyle(faqSection.visible, 0)}>
            <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              Technical Inquiries
            </h2>
          </div>

          <div className="border-t border-zinc-200 dark:border-zinc-800" style={revealStyle(faqSection.visible, 50)}>
            {faqs.map((faq) => (
              <FAQItem key={faq.q} q={faq.q} a={faq.a} />
            ))}
          </div>
        </div>
      </section>


      {/* ━━━ SECTION 8 — FINAL CTA ━━━ */}
      <section
        className="py-24 md:py-32 border-t border-zinc-200 dark:border-zinc-800 text-center"
        ref={ctaSection.ref}
        aria-label="Call to action"
      >
        <div className="container mx-auto px-4 max-w-3xl">
          <h2
            className="text-3xl md:text-5xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 leading-tight mb-6"
            style={revealStyle(ctaSection.visible, 0)}
          >
            Deploy your first mock test.
          </h2>

          <p
            className="text-[17px] text-zinc-600 dark:text-zinc-400 mb-10"
            style={revealStyle(ctaSection.visible, 50)}
          >
            Process your documents securely and immediately.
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
                Initialize Generator
              </Button>
            </Link>
            <Link to="/upload" className="w-full sm:w-auto">
              <Button
                variant="outline"
                size="lg"
                className="w-full sm:w-auto font-medium px-8 transition-colors"
                style={{ backgroundColor: 'transparent' }}
              >
                Upload Document
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </Layout>
  );
}
