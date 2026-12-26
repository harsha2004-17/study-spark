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

export default function JeePracticeQuizzes() {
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
                title="JEE Quiz Generator | AI MCQ & Mock Tests for JEE Main & Advanced 2026"
                description="Generate unlimited JEE Main and Advanced level MCQs from syllabus PDFs or topics. Practice with detailed explanations, track progress, and simulate real exam conditions. Free to start."
                canonical="https://quizforge.in/jee-quizzes"
                ogImage="https://quizforge.in/assets/images/topics/jee-quiz.webp"
                schemas={[{
                    type: "Quiz",
                    data: buildQuiz(
                        "JEE Main & Advanced Practice Test",
                        "Generate unlimited JEE Main and Advanced level MCQs from syllabus PDFs or topics.",
                        "https://quizforge.in/jee-quizzes"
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
                                JEE practice quizzes from your PDFs and study notes
                            </h1>

                            <p
                                className="mt-6 text-base md:text-lg text-muted-foreground leading-relaxed max-w-2xl"
                                style={revealStyle(hero.visible, 100)}
                            >
                                JEE preparation requires strong conceptual understanding and consistent practice.
                                Most students study from PDFs, coaching notes, and textbooks. QuizForge helps
                                convert this material into structured practice quizzes to support active recall
                                and exam-oriented revision.
                            </p>

                            <div
                                className="mt-10 flex flex-wrap items-center gap-4"
                                style={revealStyle(hero.visible, 200)}
                            >
                                <Link to="/auth?mode=signup">
                                    <Button size="lg">Start JEE Practice</Button>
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

                {/* How QuizForge supports JEE preparation */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <div ref={section1.ref}>
                                <h2
                                    className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                    style={revealStyle(section1.visible, 0)}
                                >
                                    How QuizForge supports JEE preparation
                                </h2>
                            </div>

                            <ul
                                className="mt-8 space-y-4 text-muted-foreground max-w-2xl"
                                style={revealStyle(section1.visible, 100)}
                            >
                                <li className="flex gap-3">
                                    <span className="text-foreground">•</span>
                                    <span>Convert Physics, Chemistry, and Mathematics notes into practice quizzes</span>
                                </li>
                                <li className="flex gap-3">
                                    <span className="text-foreground">•</span>
                                    <span>Test conceptual understanding instead of passive reading</span>
                                </li>
                                <li className="flex gap-3">
                                    <span className="text-foreground">•</span>
                                    <span>Practice under timed and untimed conditions</span>
                                </li>
                                <li className="flex gap-3">
                                    <span className="text-foreground">•</span>
                                    <span>Identify weak concepts early in preparation</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* Who should use QuizForge for JEE */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <div ref={section2.ref}>
                                <h2
                                    className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                    style={revealStyle(section2.visible, 0)}
                                >
                                    Who should use QuizForge for JEE
                                </h2>
                            </div>

                            <div
                                className="mt-8 space-y-3 text-muted-foreground max-w-2xl"
                                style={revealStyle(section2.visible, 100)}
                            >
                                <p>JEE Main and JEE Advanced aspirants</p>
                                <p>Students revising from coaching PDFs and digital notes</p>
                                <p>Learners focusing on accuracy and concept clarity</p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* How to use QuizForge for JEE revision */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <div ref={section3.ref}>
                                <h2
                                    className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                    style={revealStyle(section3.visible, 0)}
                                >
                                    How to use QuizForge for JEE revision
                                </h2>
                            </div>

                            <div className="mt-10 space-y-10">
                                <div className="flex gap-6 items-start" ref={step1.ref} style={revealStyle(step1.visible, 0)}>
                                    <div className="text-sm font-medium text-muted-foreground w-8">01</div>
                                    <div className="max-w-2xl">
                                        <div className="font-semibold text-foreground">Upload JEE notes or chapter-wise PDFs</div>
                                        <div className="mt-1 text-muted-foreground">
                                            Add your study material for Physics, Chemistry, or Mathematics.
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-6 items-start" ref={step2.ref} style={revealStyle(step2.visible, 100)}>
                                    <div className="text-sm font-medium text-muted-foreground w-8">02</div>
                                    <div className="max-w-2xl">
                                        <div className="font-semibold text-foreground">Generate subject-wise practice quizzes</div>
                                        <div className="mt-1 text-muted-foreground">
                                            QuizForge creates concept-based questions from your content.
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-6 items-start" ref={step3.ref} style={revealStyle(step3.visible, 200)}>
                                    <div className="text-sm font-medium text-muted-foreground w-8">03</div>
                                    <div className="max-w-2xl">
                                        <div className="font-semibold text-foreground">Review answers and explanations</div>
                                        <div className="mt-1 text-muted-foreground">
                                            Understand mistakes and strengthen weak concepts.
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-6 items-start" ref={step4.ref} style={revealStyle(step4.visible, 300)}>
                                    <div className="text-sm font-medium text-muted-foreground w-8">04</div>
                                    <div className="max-w-2xl">
                                        <div className="font-semibold text-foreground">Repeat focused revision on weak areas</div>
                                        <div className="mt-1 text-muted-foreground">
                                            Practice consistently to improve accuracy and confidence.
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

                {/* JEE Exam Pattern */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl" ref={patternSection.ref}>
                            <h2
                                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                style={revealStyle(patternSection.visible, 0)}
                            >
                                JEE Exam Pattern & Structure
                            </h2>
                            <div
                                className="mt-6 space-y-4 text-muted-foreground leading-relaxed text-[15px]"
                                style={revealStyle(patternSection.visible, 100)}
                            >
                                <p>
                                    The Joint Entrance Examination (JEE) is the primary gateway for admissions into top engineering colleges in India, including the IITs, NITs, and IIITs. It is divided into JEE Main—a computer-based test comprising 90 questions worth 300 marks—and JEE Advanced for top scorers.
                                </p>
                                <p>
                                    The papers cover Physics, Chemistry, and Mathematics. The questions include Multiple Choice Questions (MCQ) with single correct options, Multiple Select Questions (MSQ) with multiple correct options, and Numerical Value Questions where candidates must solve and input a specific number.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* JEE Practice Strategy */}
                <section className="py-16 md:py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl" ref={strategySection.ref}>
                            <h2
                                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                style={revealStyle(strategySection.visible, 0)}
                            >
                                Practice Strategy for JEE Success
                            </h2>
                            <div
                                className="mt-6 space-y-4 text-muted-foreground leading-relaxed text-[15px]"
                                style={revealStyle(strategySection.visible, 100)}
                            >
                                <p>
                                    JEE demands not just speed but exceptional accuracy under time pressure. Candidates must transition from passive study to rigorous active testing:
                                </p>
                                <ul className="space-y-3 list-disc pl-5 mt-2">
                                    <li><strong>Chapter-Wise MCQ Practice:</strong> Prioritize master tests on specific sub-topics (e.g. Kinematics or Organic Chemistry mechanisms) before jumping into full syllabus exams.</li>
                                    <li><strong>Integrate NCERT Definitions:</strong> Upload NCERT textbooks or coaching booklets in PDF format to generate custom quizzes, verifying that you have absorbed key scientific definitions.</li>
                                    <li><strong>Analyze Explanations:</strong> Review mistakes by reading the step-by-step mathematical solutions to understand formula derivations and step logic.</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* JEE AI Features */}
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
                                    Our parser handles complex science textbooks and formula layouts. When you upload study materials, the AI extracts equations, constants, and logical problems to create custom JEE practice sets.
                                </p>
                                <p>
                                    Every generated question comes with detailed explanations, clarifying intermediate steps and calculation procedures to ensure you learn how to solve similar problems.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="border-t" />

                {/* FAQ Section */}
                <FAQSection variant="extended" examType="JEE" />

                <div className="border-t" />

                {/* CTA Section */}
                <section className="py-12 md:py-16" ref={cta.ref}>
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl">
                            <h2
                                className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                                style={revealStyle(cta.visible, 0)}
                            >
                                Start JEE practice using your PDFs
                            </h2>
                            <p
                                className="mt-3 text-muted-foreground max-w-2xl"
                                style={revealStyle(cta.visible, 80)}
                            >
                                Upload your study material and strengthen your concepts today.
                            </p>
                            <div className="mt-8" style={revealStyle(cta.visible, 160)}>
                                <Link to="/auth?mode=signup">
                                    <Button size="lg">Get Started</Button>
                                </Link>
                            </div>

                            <p className="mt-8 text-[13px] text-muted-foreground" style={revealStyle(cta.visible, 220)}>
                                Preparing for other entrance exams? Explore:{' '}
                                <Link to="/neet-quizzes" className="font-medium text-foreground hover:underline underline-offset-2">NEET Practice</Link>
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
