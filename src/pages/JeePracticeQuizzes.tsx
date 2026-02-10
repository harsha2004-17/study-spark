import { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { FAQSection } from '@/components/FAQSection';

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

    const hero = useScrollReveal(0.1);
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
            <Helmet>
                <title>JEE Practice Quizzes from PDFs | QuizForge</title>
                <meta
                    name="description"
                    content="Generate JEE-focused practice quizzes from your notes and PDFs. Improve concept clarity, accuracy, and revision with QuizForge."
                />
                <link rel="canonical" href="https://quizforge.in/jee-practice-quizzes" />
                <meta property="og:title" content="JEE Practice Quizzes from PDFs | QuizForge" />
                <meta
                    property="og:description"
                    content="Generate JEE-focused practice quizzes from your notes and PDFs. Improve concept clarity, accuracy, and revision with QuizForge."
                />
                <meta property="og:url" content="https://quizforge.in/jee-practice-quizzes" />
            </Helmet>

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
                        </div>
                    </div>
                </section>
            </Layout>
        </>
    );
}
