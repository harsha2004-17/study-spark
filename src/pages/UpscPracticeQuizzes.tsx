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

export default function UpscPracticeQuizzes() {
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
                title="UPSC AI Quiz & Prelims Mock Test Generator | IAS Practice Questions"
                description="Generate UPSC Prelims mock tests and GS practice questions from notes and current affairs PDFs. Revise polity, history, and geography with detailed AI answers."
                canonical="https://quizforge.in/upsc-quizzes"
                ogImage="https://quizforge.in/assets/images/topics/upsc-quiz.webp"
                schemas={[{
                    type: "Quiz",
                    data: buildQuiz(
                        "UPSC Prelims General Studies Practice Test",
                        "Generate UPSC Prelims mock tests and GS practice questions from notes and current affairs PDFs.",
                        "https://quizforge.in/upsc-quizzes"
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
                                UPSC practice quizzes from your PDFs and notes
                            </h1>

                            <p
                                className="mt-6 text-base md:text-lg text-muted-foreground leading-relaxed max-w-2xl"
                                style={revealStyle(hero.visible, 100)}
                            >
                                UPSC preparation requires conceptual clarity, factual recall, and repeated
                                revision across multiple subjects. Most aspirants rely on PDFs, handwritten notes,
                                and coaching material. QuizForge converts these into structured practice quizzes
                                to support disciplined and focused preparation.
                            </p>

                            <div
                                className="mt-10 flex flex-wrap items-center gap-4"
                                style={revealStyle(hero.visible, 200)}
                            >
                                <Link to="/auth?mode=signup">
                                    <Button size="lg">Start UPSC Practice</Button>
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

                {/* How QuizForge supports UPSC preparation */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <div ref={section1.ref}>
                                <h2
                                    className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                    style={revealStyle(section1.visible, 0)}
                                >
                                    How QuizForge supports UPSC preparation
                                </h2>
                            </div>

                            <ul
                                className="mt-8 space-y-4 text-muted-foreground max-w-2xl"
                                style={revealStyle(section1.visible, 100)}
                            >
                                <li className="flex gap-3">
                                    <span className="text-foreground">•</span>
                                    <span>Generate quizzes from GS, optional, and current affairs PDFs</span>
                                </li>
                                <li className="flex gap-3">
                                    <span className="text-foreground">•</span>
                                    <span>Support factual recall and conceptual understanding</span>
                                </li>
                                <li className="flex gap-3">
                                    <span className="text-foreground">•</span>
                                    <span>Practice without distraction</span>
                                </li>
                                <li className="flex gap-3">
                                    <span className="text-foreground">•</span>
                                    <span>Review mistakes to improve retention</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* Who should use QuizForge for UPSC */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <div ref={section2.ref}>
                                <h2
                                    className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                    style={revealStyle(section2.visible, 0)}
                                >
                                    Who should use QuizForge for UPSC
                                </h2>
                            </div>

                            <div
                                className="mt-8 space-y-3 text-muted-foreground max-w-2xl"
                                style={revealStyle(section2.visible, 100)}
                            >
                                <p>UPSC aspirants preparing for Prelims and Mains</p>
                                <p>Students revising from digital notes and PDFs</p>
                                <p>Learners focusing on consistency and revision discipline</p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* How to use QuizForge for UPSC revision */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <div ref={section3.ref}>
                                <h2
                                    className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                    style={revealStyle(section3.visible, 0)}
                                >
                                    How to use QuizForge for UPSC revision
                                </h2>
                            </div>

                            <div className="mt-10 space-y-10">
                                <div className="flex gap-6 items-start" ref={step1.ref} style={revealStyle(step1.visible, 0)}>
                                    <div className="text-sm font-medium text-muted-foreground w-8">01</div>
                                    <div className="max-w-2xl">
                                        <div className="font-semibold text-foreground">Upload UPSC notes or study PDFs</div>
                                        <div className="mt-1 text-muted-foreground">
                                            Add your GS, optional subject, or current affairs material.
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-6 items-start" ref={step2.ref} style={revealStyle(step2.visible, 100)}>
                                    <div className="text-sm font-medium text-muted-foreground w-8">02</div>
                                    <div className="max-w-2xl">
                                        <div className="font-semibold text-foreground">Generate topic-wise practice quizzes</div>
                                        <div className="mt-1 text-muted-foreground">
                                            QuizForge creates focused questions to test recall and understanding.
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-6 items-start" ref={step3.ref} style={revealStyle(step3.visible, 200)}>
                                    <div className="text-sm font-medium text-muted-foreground w-8">03</div>
                                    <div className="max-w-2xl">
                                        <div className="font-semibold text-foreground">Analyze incorrect answers</div>
                                        <div className="mt-1 text-muted-foreground">
                                            Identify gaps in knowledge and strengthen weak areas.
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-6 items-start" ref={step4.ref} style={revealStyle(step4.visible, 300)}>
                                    <div className="text-sm font-medium text-muted-foreground w-8">04</div>
                                    <div className="max-w-2xl">
                                        <div className="font-semibold text-foreground">Refine revision strategy over time</div>
                                        <div className="mt-1 text-muted-foreground">
                                            Build discipline through consistent, focused practice.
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

                {/* UPSC Exam Pattern */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl" ref={patternSection.ref}>
                            <h2
                                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                style={revealStyle(patternSection.visible, 0)}
                            >
                                UPSC Exam Pattern & Structure
                            </h2>
                            <div
                                className="mt-6 space-y-4 text-muted-foreground leading-relaxed text-[15px]"
                                style={revealStyle(patternSection.visible, 100)}
                            >
                                <p>
                                    The UPSC Civil Services Examination (CSE) is a highly competitive test conducted in three stages: Preliminary, Mains, and the Personality Test. The Preliminary stage comprises two objective papers: General Studies (GS) Paper 1 and Civil Services Aptitude Test (CSAT) Paper 2.
                                </p>
                                <p>
                                    GS Paper 1 consists of 100 multiple-choice questions worth 200 marks, covering History, Geography, Polity, Economics, Environment, and Current Affairs. Negative marking is applied at 1/3rd of the marks assigned to each question, making guess-work risky.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* UPSC Practice Strategy */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl" ref={strategySection.ref}>
                            <h2
                                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                style={revealStyle(strategySection.visible, 0)}
                            >
                                Practice Strategy for UPSC Success
                            </h2>
                            <div
                                className="mt-6 space-y-4 text-muted-foreground leading-relaxed text-[15px]"
                                style={revealStyle(strategySection.visible, 100)}
                            >
                                <p>
                                    UPSC Prelims tests analytical comprehension and elimination skills. A successful practice strategy should focus on:
                                </p>
                                <ul className="space-y-3 list-disc pl-5 mt-2">
                                    <li><strong>Active Syllabus Coverage:</strong> Upload specific subject summaries or daily current affairs updates to QuizForge to generate target quizzes.</li>
                                    <li><strong>Option Elimination Practice:</strong> Practice identifying extreme words (e.g. 'all', 'only') and statement relationships to master elimination techniques.</li>
                                    <li><strong>Review Explanations:</strong> Read the step-by-step solutions to clarify factual and logical context behind historical, economic, or scientific concepts.</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* UPSC AI Features */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl" ref={aiSection.ref}>
                            <h2
                                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                style={revealStyle(aiSection.visible, 0)}
                            >
                                AI-Powered UPSC Calibration
                            </h2>
                            <div
                                className="mt-6 space-y-4 text-muted-foreground leading-relaxed text-[15px]"
                                style={revealStyle(aiSection.visible, 100)}
                            >
                                <p>
                                    Our parser handles historical timelines, political charts, economic data, and current affairs reports. When you upload study materials, the AI extracts definitions and arguments to create custom UPSC practice sets.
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
                <FAQSection variant="extended" examType="UPSC" />

                <div className="border-t" />

                {/* CTA Section */}
                <section className="py-12 md:py-16" ref={cta.ref}>
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <h2
                                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                style={revealStyle(cta.visible, 0)}
                            >
                                Begin UPSC-focused practice with your PDFs
                            </h2>
                            <p
                                className="mt-3 text-muted-foreground max-w-2xl"
                                style={revealStyle(cta.visible, 80)}
                            >
                                Upload your study material and start disciplined revision today.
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
                                <Link to="/gate-quizzes" className="font-medium text-foreground hover:underline underline-offset-2">GATE Practice</Link>
                            </p>
                        </div>
                    </div>
                </section>
            </Layout>
        </>
    );
}
