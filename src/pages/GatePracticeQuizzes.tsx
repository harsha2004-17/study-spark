import { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { FAQSection } from '@/components/FAQSection';
import { SEO } from '@/components/SEO';
import { buildQuiz } from '@/seo/schemaBuilder';

const baseTransition = 'opacity 500ms ease-out, transform 500ms ease-out';

function revealStyle(visible: boolean, delayMs = 0) {
    return {
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(12px)',
        transition: baseTransition,
        transitionDelay: visible ? `${delayMs}ms` : '0ms',
    };
}

export default function GatePracticeQuizzes() {
    const { user, loading } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (!loading && user) {
            navigate('/dashboard');
        }
    }, [user, loading, navigate]);

    const hero = useScrollReveal(0.2);
    const section1 = useScrollReveal(0.15);
    const section2 = useScrollReveal(0.15);
    const section3 = useScrollReveal(0.15);
    const step1 = useScrollReveal(0.2);
    const step2 = useScrollReveal(0.2);
    const step3 = useScrollReveal(0.2);
    const step4 = useScrollReveal(0.2);
    const cta = useScrollReveal(0.2);

    return (
        <>
            <SEO
                title="GATE AI Quiz & Mock Test Generator | CSE Practice Questions Online"
                description="Generate GATE Computer Science (CSE) practice quizzes and mock tests from syllabus PDFs and study notes. Strengthen engineering concept recall with detailed AI explanations."
                canonical="https://quizforge.in/gate-quizzes"
                ogImage="https://quizforge.in/assets/images/topics/gate-quiz.webp"
                schemas={[{
                    type: "Quiz",
                    data: buildQuiz(
                        "GATE Computer Science Practice Test",
                        "Generate GATE Computer Science (CSE) practice quizzes and mock tests from syllabus PDFs and study notes.",
                        "https://quizforge.in/gate-quizzes"
                    )
                }]}
            />

            <Layout>
                {/* Hero Section */}
                <section className="py-16 md:py-24" ref={hero.ref}>
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <h1
                                className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground leading-tight"
                                style={revealStyle(hero.visible, 0)}
                            >
                                GATE practice quizzes from your PDFs and notes
                            </h1>

                            <p
                                className="mt-6 text-base md:text-lg text-muted-foreground leading-relaxed max-w-2xl"
                                style={revealStyle(hero.visible, 100)}
                            >
                                GATE aspirants study from PDFs, notes, and coaching material. QuizForge converts
                                that material into structured practice quizzes for revision and concept clarity.
                            </p>

                            <div
                                className="mt-10 flex flex-wrap items-center gap-4"
                                style={revealStyle(hero.visible, 200)}
                            >
                                <Link to="/auth?mode=signup">
                                    <Button size="lg">Start GATE Practice</Button>
                                </Link>
                                <Link to="/auth">
                                    <Button variant="outline" size="lg">
                                        Sign In
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* How QuizForge helps in GATE preparation */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <div ref={section1.ref}>
                                <h2
                                    className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                    style={revealStyle(section1.visible, 0)}
                                >
                                    How QuizForge helps in GATE preparation
                                </h2>
                            </div>

                            <ul
                                className="mt-8 space-y-4 text-muted-foreground max-w-2xl"
                                style={revealStyle(section1.visible, 100)}
                            >
                                <li className="flex gap-3">
                                    <span className="text-foreground">•</span>
                                    <span>Convert GATE notes and textbooks into practice questions</span>
                                </li>
                                <li className="flex gap-3">
                                    <span className="text-foreground">•</span>
                                    <span>Identify weak topics early</span>
                                </li>
                                <li className="flex gap-3">
                                    <span className="text-foreground">•</span>
                                    <span>Practice under timed and untimed conditions</span>
                                </li>
                                <li className="flex gap-3">
                                    <span className="text-foreground">•</span>
                                    <span>Review mistakes with clear explanations</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* Who should use QuizForge for GATE */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <div ref={section2.ref}>
                                <h2
                                    className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                    style={revealStyle(section2.visible, 0)}
                                >
                                    Who should use QuizForge for GATE
                                </h2>
                            </div>

                            <div
                                className="mt-8 space-y-3 text-muted-foreground max-w-2xl"
                                style={revealStyle(section2.visible, 100)}
                            >
                                <p>Engineering students preparing for GATE</p>
                                <p>Aspirants revising from PDFs and coaching notes</p>
                                <p>Students focusing on concept-based preparation</p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* How to use QuizForge for GATE revision */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <div ref={section3.ref}>
                                <h2
                                    className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                    style={revealStyle(section3.visible, 0)}
                                >
                                    How to use QuizForge for GATE revision
                                </h2>
                            </div>

                            <div className="mt-10 space-y-10">
                                <div className="flex gap-6 items-start" ref={step1.ref} style={revealStyle(step1.visible, 0)}>
                                    <div className="text-sm font-medium text-muted-foreground w-8">01</div>
                                    <div className="max-w-2xl">
                                        <div className="font-semibold text-foreground">Upload GATE notes or chapter PDFs</div>
                                        <div className="mt-1 text-muted-foreground">
                                            Add your study material in PDF format.
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-6 items-start" ref={step2.ref} style={revealStyle(step2.visible, 100)}>
                                    <div className="text-sm font-medium text-muted-foreground w-8">02</div>
                                    <div className="max-w-2xl">
                                        <div className="font-semibold text-foreground">Generate practice quizzes</div>
                                        <div className="mt-1 text-muted-foreground">
                                            QuizForge creates structured questions from your content.
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-6 items-start" ref={step3.ref} style={revealStyle(step3.visible, 200)}>
                                    <div className="text-sm font-medium text-muted-foreground w-8">03</div>
                                    <div className="max-w-2xl">
                                        <div className="font-semibold text-foreground">Analyze performance and weak areas</div>
                                        <div className="mt-1 text-muted-foreground">
                                            Review your answers and identify topics that need more attention.
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-6 items-start" ref={step4.ref} style={revealStyle(step4.visible, 300)}>
                                    <div className="text-sm font-medium text-muted-foreground w-8">04</div>
                                    <div className="max-w-2xl">
                                        <div className="font-semibold text-foreground">Repeat focused revision</div>
                                        <div className="mt-1 text-muted-foreground">
                                            Build consistency and improve accuracy through repeated practice.
                                        </div>
                                    </div>
                                </div>

                                <p className="text-[14px] text-muted-foreground pt-2">
                                    Explore the full range of{' '}
                                    <Link to="/features" className="font-medium text-foreground hover:underline underline-offset-2">QuizForge platform features</Link>
                                    {' '}including PDF parsing, performance analytics, and difficulty calibration.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* FAQ Section */}
                <FAQSection variant="extended" examType="GATE" />

                <div className="border-t" />

                {/* CTA Section */}
                <section className="py-12 md:py-16" ref={cta.ref}>
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <h2
                                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                style={revealStyle(cta.visible, 0)}
                            >
                                Start GATE practice with your PDFs
                            </h2>
                            <p
                                className="mt-3 text-muted-foreground max-w-2xl"
                                style={revealStyle(cta.visible, 80)}
                            >
                                Upload your study material and begin structured revision today.
                            </p>
                            <div className="mt-8" style={revealStyle(cta.visible, 160)}>
                                <Link to="/auth?mode=signup">
                                    <Button size="lg">Get Started</Button>
                                </Link>
                            </div>

                            <p className="mt-8 text-[13px] text-muted-foreground" style={revealStyle(cta.visible, 220)}>
                                Preparing for other entrance exams? Explore:{' '}
                                <Link to="/jee-quizzes" className="font-medium text-foreground hover:underline underline-offset-2">JEE Practice</Link>
                                {' · '}
                                <Link to="/neet-quizzes" className="font-medium text-foreground hover:underline underline-offset-2">NEET Practice</Link>
                                {' · '}
                                <Link to="/upsc-quizzes" className="font-medium text-foreground hover:underline underline-offset-2">UPSC Practice</Link>
                            </p>
                        </div>
                    </div>
                </section>
            </Layout>
        </>
    );
}
