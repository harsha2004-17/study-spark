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
    const patternSection = useScrollReveal(0.15);
    const strategySection = useScrollReveal(0.15);
    const aiSection = useScrollReveal(0.15);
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
                                    <Link to="/#features" className="font-medium text-foreground hover:underline underline-offset-2">QuizForge platform features</Link>
                                    {' '}including PDF parsing, performance analytics, and difficulty calibration.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* GATE Exam Pattern */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl" ref={patternSection.ref}>
                            <h2
                                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                style={revealStyle(patternSection.visible, 0)}
                            >
                                GATE Exam Pattern & Structure
                            </h2>
                            <div
                                className="mt-6 space-y-4 text-muted-foreground leading-relaxed text-[15px]"
                                style={revealStyle(patternSection.visible, 100)}
                            >
                                <p>
                                    The Graduate Aptitude Test in Engineering (GATE) is a national-level exam testing comprehensive understanding of various engineering and science subjects. The test is a 3-hour computer-based exam consisting of 65 questions worth a total of 100 marks.
                                </p>
                                <p>
                                    Questions include Multiple Choice Questions (MCQ), Multiple Select Questions (MSQ) where one or more options can be correct, and Numerical Answer Type (NAT) questions where students enter a precise real value. Subject weightage typically allocates 15% to General Aptitude, 15% to Engineering Mathematics, and 70% to Core Technical Subjects.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* GATE Practice Strategy */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl" ref={strategySection.ref}>
                            <h2
                                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                style={revealStyle(strategySection.visible, 0)}
                            >
                                Practice Strategy for GATE Success
                            </h2>
                            <div
                                className="mt-6 space-y-4 text-muted-foreground leading-relaxed text-[15px]"
                                style={revealStyle(strategySection.visible, 100)}
                            >
                                <p>
                                    GATE tests deep conceptual application rather than simple memory recall. A successful practice strategy must emphasize active testing:
                                </p>
                                <ul className="space-y-3 list-disc pl-5 mt-2">
                                    <li><strong>Solve Topic-Wise Sets:</strong> Break down your revision by chapters—such as DBMS normalization or OS scheduling algorithms—before jumping into full-length papers.</li>
                                    <li><strong>Integrate Solved PYQs:</strong> Upload past year solved papers in PDF format to QuizForge to create dynamic variations of questions, testing if you understand the underlying concepts.</li>
                                    <li><strong>Re-test Weak Concepts:</strong> Identify questions you answered incorrectly, review the step-by-step solutions, and re-test those specific topics to solidify your logic.</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* GATE AI Features */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl" ref={aiSection.ref}>
                            <h2
                                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                style={revealStyle(aiSection.visible, 0)}
                            >
                                AI-Powered Technical Calibration
                            </h2>
                            <div
                                className="mt-6 space-y-4 text-muted-foreground leading-relaxed text-[15px]"
                                style={revealStyle(aiSection.visible, 100)}
                            >
                                <p>
                                    Our parser is designed to handle dense technical documents. When you upload engineering textbooks or lecture notes, the AI reads equations, data structure definitions, network layer diagrams, and algorithm pseudocode.
                                </p>
                                <p>
                                    It generates structured multiple-choice questions with detailed rationales, explaining the step-by-step calculation logic for numerical problems and parsing complex CS theories with standard clarity.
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
