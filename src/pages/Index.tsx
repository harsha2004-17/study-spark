import { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';

export default function Index() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard');
    }
  }, [user, loading, navigate]);

  return (
    <Layout>
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            <div className="text-sm text-muted-foreground">
              Serious practice from your notes and PDFs
            </div>

            <h1 className="mt-4 text-4xl md:text-5xl font-semibold tracking-tight text-foreground leading-tight max-w-2xl">
              Turn your PDFs into exam-ready practice quizzes.
            </h1>

            <p className="mt-6 text-base md:text-lg text-muted-foreground leading-relaxed max-w-2xl">
              Upload a chapter or coaching handout. QuizForge turns it into structured quiz practice so you revise with intent.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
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

      <section className="py-12 md:py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            <div className="space-y-3 text-sm md:text-base text-muted-foreground leading-relaxed">
              <div>Designed for serious learners who revise from PDFs, notes, and coaching material.</div>
              <div>Distraction-free practice focused on recall, accuracy, and retention.</div>
              <div>Best used as part of disciplined preparation for high-stakes exams.</div>
            </div>
          </div>
        </div>
      </section>

      <div className="border-t" />

      <section className="py-16 md:py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground">
              How QuizForge works
            </h2>
            <p className="mt-3 text-muted-foreground max-w-2xl">
              A clear workflow from source material to structured practice.
            </p>

            <div className="mt-10 space-y-10">
              <div className="flex gap-6 items-start">
                <div className="text-sm font-medium text-muted-foreground w-8">01</div>
                <div className="max-w-2xl">
                  <div className="font-semibold text-foreground">Upload PDF</div>
                  <div className="mt-1 text-muted-foreground">Add a chapter, notes, or a coaching handout you want to revise.</div>
                </div>
              </div>

              <div className="flex gap-6 items-start">
                <div className="text-sm font-medium text-muted-foreground w-8">02</div>
                <div className="max-w-2xl">
                  <div className="font-semibold text-foreground">Knowledge extraction</div>
                  <div className="mt-1 text-muted-foreground">Key facts, definitions, and concepts are identified and organized.</div>
                </div>
              </div>

              <div className="flex gap-6 items-start">
                <div className="text-sm font-medium text-muted-foreground w-8">03</div>
                <div className="max-w-2xl">
                  <div className="font-semibold text-foreground">Quiz generation</div>
                  <div className="mt-1 text-muted-foreground">Questions are generated to test understanding—not just recognition.</div>
                </div>
              </div>

              <div className="flex gap-6 items-start">
                <div className="text-sm font-medium text-muted-foreground w-8">04</div>
                <div className="max-w-2xl">
                  <div className="font-semibold text-foreground">Feedback and improvement</div>
                  <div className="mt-1 text-muted-foreground">Review performance, revisit weak areas, and refine your next practice session.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="border-t" />

      <section className="py-16 md:py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground">
              Built for competitive exam preparation
            </h2>
            <p className="mt-3 text-muted-foreground max-w-2xl">
              QuizForge is meant to support serious revision: repeated practice, precise recall, and disciplined review.
            </p>
            <p className="mt-6 text-sm md:text-base text-muted-foreground">
              GATE · JEE · NEET · UPSC
            </p>
          </div>
        </div>
      </section>

      <div className="border-t" />

      <section className="py-16 md:py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground">
              Learning outcomes
            </h2>
            <p className="mt-3 text-muted-foreground max-w-2xl">
              Use quizzes as a feedback loop for your preparation.
            </p>

            <div className="mt-10 space-y-6 max-w-2xl">
              <div>
                <div className="font-semibold text-foreground">Identify weak areas</div>
                <div className="mt-1 text-muted-foreground">Spot what you don’t recall reliably and plan targeted revision.</div>
              </div>
              <div>
                <div className="font-semibold text-foreground">Practice under exam conditions</div>
                <div className="mt-1 text-muted-foreground">Build consistency with timed, structured practice sessions.</div>
              </div>
              <div>
                <div className="font-semibold text-foreground">Learn from mistakes</div>
                <div className="mt-1 text-muted-foreground">Review answers calmly and correct misconceptions early.</div>
              </div>
              <div>
                <div className="font-semibold text-foreground">Improve accuracy and confidence</div>
                <div className="mt-1 text-muted-foreground">Repeated recall strengthens retention and reduces avoidable errors.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="border-t" />

      <section className="py-12 md:py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground max-w-2xl">
              Start your next revision session with a quiz built from your material.
            </h2>
            <p className="mt-3 text-muted-foreground max-w-2xl">
              Upload a PDF and begin structured practice in minutes.
            </p>
            <div className="mt-8">
              <Link to="/auth?mode=signup">
                <Button size="lg">Get Started</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
