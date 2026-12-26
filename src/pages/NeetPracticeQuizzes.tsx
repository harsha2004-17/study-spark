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

export default function NeetPracticeQuizzes() {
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
                title="NEET AI Quiz & Mock Test Generator | Biology, Physics, Chemistry Practice"
                description="Create NEET-specific practice tests and MCQs instantly. Upload NCERT chapters or coaching material — get accurate questions aligned to latest NTA pattern with detailed solutions."
                canonical="https://quizforge.in/neet-quizzes"
                ogImage="https://quizforge.in/assets/images/topics/neet-quiz.webp"
                schemas={[{
                    type: "Quiz",
                    data: buildQuiz(
                        "NEET Biology & Physics Practice Test",
                        "Create NEET-specific practice tests and MCQs instantly from NCERT chapters or coaching materials.",
                        "https://quizforge.in/neet-quizzes"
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
                                NEET practice quizzes from your PDFs and notes
                            </h1>

                            <p
                                className="mt-6 text-base md:text-lg text-muted-foreground leading-relaxed max-w-2xl"
                                style={revealStyle(hero.visible, 100)}
                            >
                                NEET preparation involves extensive syllabus coverage and repeated revision,
                                especially from Biology notes and reference material. QuizForge helps transform
                                NEET study PDFs into practice quizzes to reinforce memory, understanding, and
                                accuracy.
                            </p>

                            <div
                                className="mt-10 flex flex-wrap items-center gap-4"
                                style={revealStyle(hero.visible, 200)}
                            >
                                <Link to="/auth?mode=signup">
                                    <Button size="lg">Start NEET Practice</Button>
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

                {/* How QuizForge helps in NEET preparation */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <div ref={section1.ref}>
                                <h2
                                    className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                    style={revealStyle(section1.visible, 0)}
                                >
                                    How QuizForge helps in NEET preparation
                                </h2>
                            </div>

                            <ul
                                className="mt-8 space-y-4 text-muted-foreground max-w-2xl"
                                style={revealStyle(section1.visible, 100)}
                            >
                                <li className="flex gap-3">
                                    <span className="text-foreground">•</span>
                                    <span>Generate practice quizzes from Biology, Physics, and Chemistry PDFs</span>
                                </li>
                                <li className="flex gap-3">
                                    <span className="text-foreground">•</span>
                                    <span>Reinforce factual recall and concept application</span>
                                </li>
                                <li className="flex gap-3">
                                    <span className="text-foreground">•</span>
                                    <span>Practice at your own pace or under time limits</span>
                                </li>
                                <li className="flex gap-3">
                                    <span className="text-foreground">•</span>
                                    <span>Analyze mistakes to avoid repetition</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* Who should use QuizForge for NEET */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <div ref={section2.ref}>
                                <h2
                                    className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                    style={revealStyle(section2.visible, 0)}
                                >
                                    Who should use QuizForge for NEET
                                </h2>
                            </div>

                            <div
                                className="mt-8 space-y-3 text-muted-foreground max-w-2xl"
                                style={revealStyle(section2.visible, 100)}
                            >
                                <p>NEET aspirants revising large volumes of notes</p>
                                <p>Students focusing on Biology-heavy preparation</p>
                                <p>Learners aiming to improve recall and consistency</p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* Using QuizForge for NEET revision */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <div ref={section3.ref}>
                                <h2
                                    className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                    style={revealStyle(section3.visible, 0)}
                                >
                                    Using QuizForge for NEET revision
                                </h2>
                            </div>

                            <div className="mt-10 space-y-10">
                                <div className="flex gap-6 items-start" ref={step1.ref} style={revealStyle(step1.visible, 0)}>
                                    <div className="text-sm font-medium text-muted-foreground w-8">01</div>
                                    <div className="max-w-2xl">
                                        <div className="font-semibold text-foreground">Upload NEET notes or coaching PDFs</div>
                                        <div className="mt-1 text-muted-foreground">
                                            Add your Biology, Physics, or Chemistry study material.
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-6 items-start" ref={step2.ref} style={revealStyle(step2.visible, 100)}>
                                    <div className="text-sm font-medium text-muted-foreground w-8">02</div>
                                    <div className="max-w-2xl">
                                        <div className="font-semibold text-foreground">Generate practice quizzes topic-wise</div>
                                        <div className="mt-1 text-muted-foreground">
                                            QuizForge creates questions to reinforce memory and understanding.
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-6 items-start" ref={step3.ref} style={revealStyle(step3.visible, 200)}>
                                    <div className="text-sm font-medium text-muted-foreground w-8">03</div>
                                    <div className="max-w-2xl">
                                        <div className="font-semibold text-foreground">Review performance and explanations</div>
                                        <div className="mt-1 text-muted-foreground">
                                            Understand your mistakes and improve accuracy.
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-6 items-start" ref={step4.ref} style={revealStyle(step4.visible, 300)}>
                                    <div className="text-sm font-medium text-muted-foreground w-8">04</div>
                                    <div className="max-w-2xl">
                                        <div className="font-semibold text-foreground">Strengthen weak areas through repetition</div>
                                        <div className="mt-1 text-muted-foreground">
                                            Consistent practice improves recall and exam readiness.
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <p className="text-[14px] text-muted-foreground pt-4">
                                Explore the full range of{' '}
                                <Link to="/#features" className="font-medium text-foreground hover:underline underline-offset-2">QuizForge platform features</Link>
                                {' '}including PDF parsing, performance analytics, and difficulty calibration.
                            </p>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* NEET Exam Pattern */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl" ref={patternSection.ref}>
                            <h2
                                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                style={revealStyle(patternSection.visible, 0)}
                            >
                                NEET Exam Pattern & Structure
                            </h2>
                            <div
                                className="mt-6 space-y-4 text-muted-foreground leading-relaxed text-[15px]"
                                style={revealStyle(patternSection.visible, 100)}
                            >
                                <p>
                                    The National Eligibility cum Entrance Test (NEET) is the single entrance exam for undergraduate medical courses (MBBS and BDS) in India. The exam consists of 200 multiple-choice questions (180 to be answered) worth a total of 720 marks, with a duration of 3 hours and 20 minutes.
                                </p>
                                <p>
                                    The syllabus covers Physics, Chemistry, and Biology (Botany & Zoology). Biology has the highest weightage, accounting for 50% of the total questions (360 marks), making memorization of NCERT facts essential.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* NEET Practice Strategy */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl" ref={strategySection.ref}>
                            <h2
                                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                style={revealStyle(strategySection.visible, 0)}
                            >
                                Practice Strategy for NEET Success
                            </h2>
                            <div
                                className="mt-6 space-y-4 text-muted-foreground leading-relaxed text-[15px]"
                                style={revealStyle(strategySection.visible, 100)}
                            >
                                <p>
                                    NEET requires rapid factual recall and accuracy. Your practice strategy should prioritize active testing:
                                </p>
                                <ul className="space-y-3 list-disc pl-5 mt-2">
                                    <li><strong>NCERT-Focused Testing:</strong> Upload biology NCERT chapters directly to QuizForge to test yourself on factual descriptions, scientific classifications, and structural definitions.</li>
                                    <li><strong>High-Frequency Mock Drills:</strong> Practice under timed conditions to simulate the real exam pressure and build calculation speeds for physical chemistry and physics.</li>
                                    <li><strong>Mistake Auditing:</strong> Review the solutions generated by the AI to clarify concepts and avoid repeating simple errors.</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* NEET AI Features */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl" ref={aiSection.ref}>
                            <h2
                                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                style={revealStyle(aiSection.visible, 0)}
                            >
                                AI-Powered NCERT Calibration
                            </h2>
                            <div
                                className="mt-6 space-y-4 text-muted-foreground leading-relaxed text-[15px]"
                                style={revealStyle(aiSection.visible, 100)}
                            >
                                <p>
                                    Our parser handles biology definitions, chemical equations, and physics formulas. When you upload notes or NCERT chapters, the AI extracts definitions, diagrams, and processes to create custom NEET practice sets.
                                </p>
                                <p>
                                    Each generated question is accompanied by detailed explanations, helping you clarify definitions and mathematical steps to build concept recall.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* FAQ Section */}
                <FAQSection variant="extended" examType="NEET" />

                <div className="border-t" />

                {/* CTA Section */}
                <section className="py-12 md:py-16" ref={cta.ref}>
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <h2
                                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                style={revealStyle(cta.visible, 0)}
                            >
                                Start NEET practice with your study material
                            </h2>
                            <p
                                className="mt-3 text-muted-foreground max-w-2xl"
                                style={revealStyle(cta.visible, 80)}
                            >
                                Upload your notes and begin focused revision for NEET today.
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
                                <Link to="/gate-quizzes" className="font-medium text-foreground hover:underline underline-offset-2">GATE Practice</Link>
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
