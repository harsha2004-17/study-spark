import { useEffect, CSSProperties } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { FAQSection } from '@/components/FAQSection';

/* ─────────────────────────────────────────────
   Animation helpers
   ───────────────────────────────────────────── */

/** Base transition style for every animated element */
const baseTransition = 'opacity 500ms ease-out, transform 500ms ease-out';

/** Returns inline styles for a reveal element with optional stagger delay */
function revealStyle(visible: boolean, delayMs = 0): CSSProperties {
  return {
    opacity: visible ? 1 : 0,
    transform: visible ? 'translateY(0)' : 'translateY(12px)',
    transition: baseTransition,
    transitionDelay: visible ? `${delayMs}ms` : '0ms',
  };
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
  const hero = useScrollReveal(0.1);
  const supporting = useScrollReveal(0.3);
  const howTitle = useScrollReveal(0.15);
  const step1 = useScrollReveal(0.2);
  const step2 = useScrollReveal(0.2);
  const step3 = useScrollReveal(0.2);
  const step4 = useScrollReveal(0.2);
  const examTitle = useScrollReveal(0.15);
  const examBody = useScrollReveal(0.2);
  const outcomesTitle = useScrollReveal(0.15);
  const outcome1 = useScrollReveal(0.15);
  const outcome2 = useScrollReveal(0.15);
  const outcome3 = useScrollReveal(0.15);
  const outcome4 = useScrollReveal(0.15);
  const ctaSection = useScrollReveal(0.2);
  const footerReveal = useScrollReveal(0.1);

  return (
    <Layout>
      {/* ━━━ HERO ━━━ */}
      <section className="py-16 md:py-24" ref={hero.ref}>
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            {/* Eyebrow */}
            <div
              className="text-sm text-muted-foreground"
              style={revealStyle(hero.visible, 0)}
            >
              AI-powered quiz generator for serious exam preparation
            </div>

            {/* Headline */}
            <h1
              className="mt-4 text-4xl md:text-5xl font-semibold tracking-tight text-foreground leading-tight max-w-2xl"
              style={revealStyle(hero.visible, 100)}
            >
              Turn your PDFs into exam-ready practice quizzes for competitive exams
            </h1>

            {/* Supporting text */}
            <p
              className="mt-6 text-base md:text-lg text-muted-foreground leading-relaxed max-w-2xl"
              style={revealStyle(hero.visible, 200)}
            >
              Upload your notes, textbooks, or coaching material. QuizForge generates structured quizzes to help you revise, identify weak areas, and prepare with intent.
            </p>

            {/* CTA Buttons */}
            <div
              className="mt-10 flex flex-wrap items-center gap-4"
              style={revealStyle(hero.visible, 320)}
            >
              <Link to="/auth?mode=signup">
                <Button size="lg">Get Started</Button>
              </Link>
              <Link to="/auth">
                <Button variant="outline" size="lg">Sign In</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="border-t" />

      {/* ━━━ SUPPORTING TEXT (SERIOUS LEARNERS) ━━━ */}
      <section className="py-12 md:py-16" ref={supporting.ref}>
        <div className="container mx-auto px-4">
          <div className="max-w-3xl" style={revealStyle(supporting.visible)}>
            <div className="space-y-3 text-sm md:text-base text-muted-foreground leading-relaxed">
              <div>QuizForge is designed for students who prepare from PDFs and written notes. Instead of passive reading, it helps you practice recall, test understanding, and improve accuracy through structured quizzes.</div>
              <div>This approach is best suited for disciplined preparation for high-stakes competitive exams.</div>
            </div>
          </div>
        </div>
      </section>

      <div className="border-t" />

      {/* ━━━ HOW QUIZFORGE WORKS ━━━ */}
      <section className="py-16 md:py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            {/* Title */}
            <div ref={howTitle.ref}>
              <h2
                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                style={revealStyle(howTitle.visible)}
              >
                How QuizForge works
              </h2>
              <p
                className="mt-3 text-muted-foreground max-w-2xl"
                style={revealStyle(howTitle.visible, 80)}
              >
                A simple workflow from study material to focused exam practice.
              </p>
            </div>

            <div className="mt-10 space-y-10">
              {/* Step 01 */}
              <div className="flex gap-6 items-start" ref={step1.ref} style={revealStyle(step1.visible, 0)}>
                <div className="text-sm font-medium text-muted-foreground w-8">01</div>
                <div className="max-w-2xl">
                  <div className="font-semibold text-foreground">Upload PDF</div>
                  <div className="mt-1 text-muted-foreground">Add a chapter, lecture notes, or coaching handout you want to revise.</div>
                </div>
              </div>

              {/* Step 02 */}
              <div className="flex gap-6 items-start" ref={step2.ref} style={revealStyle(step2.visible, 100)}>
                <div className="text-sm font-medium text-muted-foreground w-8">02</div>
                <div className="max-w-2xl">
                  <div className="font-semibold text-foreground">Knowledge extraction</div>
                  <div className="mt-1 text-muted-foreground">Important concepts, definitions, and facts are identified and organized.</div>
                </div>
              </div>

              {/* Step 03 */}
              <div className="flex gap-6 items-start" ref={step3.ref} style={revealStyle(step3.visible, 200)}>
                <div className="text-sm font-medium text-muted-foreground w-8">03</div>
                <div className="max-w-2xl">
                  <div className="font-semibold text-foreground">Quiz generation</div>
                  <div className="mt-1 text-muted-foreground">Practice questions are generated to test understanding, not just surface-level recognition.</div>
                </div>
              </div>

              {/* Step 04 */}
              <div className="flex gap-6 items-start" ref={step4.ref} style={revealStyle(step4.visible, 300)}>
                <div className="text-sm font-medium text-muted-foreground w-8">04</div>
                <div className="max-w-2xl">
                  <div className="font-semibold text-foreground">Feedback and improvement</div>
                  <div className="mt-1 text-muted-foreground">Review answers, analyze mistakes, and plan your next revision session.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="border-t" />

      {/* ━━━ COMPETITIVE EXAM SECTION ━━━ */}
      <section className="py-16 md:py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            <div ref={examTitle.ref}>
              <h2
                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                style={revealStyle(examTitle.visible)}
              >
                Built for competitive exam preparation
              </h2>
              <p
                className="mt-3 text-muted-foreground max-w-2xl"
                style={revealStyle(examTitle.visible, 80)}
              >
                QuizForge supports structured revision for competitive exams where accuracy, recall, and time management matter.
              </p>
            </div>
            <div
              className="mt-6 text-sm md:text-base text-muted-foreground space-y-3"
              ref={examBody.ref}
              style={revealStyle(examBody.visible, 100)}
            >
              <p>It is especially useful for preparation for:</p>
              <p className="font-medium">GATE · JEE · NEET · UPSC</p>
              <p>The platform is designed to support repeated practice, concept clarity, and exam-oriented learning.</p>
            </div>
          </div>
        </div>
      </section>

      <div className="border-t" />

      {/* ━━━ LEARNING OUTCOMES ━━━ */}
      <section className="py-16 md:py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            <div ref={outcomesTitle.ref}>
              <h2
                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                style={revealStyle(outcomesTitle.visible)}
              >
                Learning outcomes
              </h2>
              <p
                className="mt-3 text-muted-foreground max-w-2xl"
                style={revealStyle(outcomesTitle.visible, 80)}
              >
                Use quizzes as a feedback loop for your preparation.
              </p>
            </div>

            <div className="mt-10 space-y-6 max-w-2xl">
              <div ref={outcome1.ref} style={revealStyle(outcome1.visible, 0)}>
                <div className="font-semibold text-foreground">Identify weak areas</div>
                <div className="mt-1 text-muted-foreground">Quickly spot topics you struggle to recall and focus your revision.</div>
              </div>
              <div ref={outcome2.ref} style={revealStyle(outcome2.visible, 80)}>
                <div className="font-semibold text-foreground">Practice under exam conditions</div>
                <div className="mt-1 text-muted-foreground">Use timed or untimed quizzes to build consistency and confidence.</div>
              </div>
              <div ref={outcome3.ref} style={revealStyle(outcome3.visible, 160)}>
                <div className="font-semibold text-foreground">Learn from mistakes</div>
                <div className="mt-1 text-muted-foreground">Review detailed explanations and correct misconceptions early.</div>
              </div>
              <div ref={outcome4.ref} style={revealStyle(outcome4.visible, 240)}>
                <div className="font-semibold text-foreground">Improve accuracy and confidence</div>
                <div className="mt-1 text-muted-foreground">Repeated recall strengthens retention and reduces avoidable errors.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="border-t" />

      {/* ━━━ FAQ SECTION ━━━ */}
      <FAQSection variant="short" />

      <div className="border-t" />

      {/* ━━━ FINAL CTA ━━━ */}
      <section className="py-12 md:py-16" ref={ctaSection.ref}>
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            <h2
              className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground max-w-2xl"
              style={revealStyle(ctaSection.visible, 0)}
            >
              Start your next revision session with a quiz built from your material.
            </h2>
            <p
              className="mt-3 text-muted-foreground max-w-2xl"
              style={revealStyle(ctaSection.visible, 80)}
            >
              Upload a PDF and begin structured practice in minutes.
            </p>
            <div
              className="mt-8"
              style={revealStyle(ctaSection.visible, 160)}
            >
              <Link to="/auth?mode=signup">
                <Button size="lg">Get Started</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ━━━ FOOTER (animated via Layout — apply to wrapper) ━━━ */}
      <div
        ref={footerReveal.ref}
        style={{
          opacity: footerReveal.visible ? 1 : 0,
          transition: 'opacity 500ms ease-out',
        }}
      />
    </Layout>
  );
}
