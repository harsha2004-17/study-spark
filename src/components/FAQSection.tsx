import { useState } from 'react';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { ChevronDown } from 'lucide-react';

interface FAQItem {
    question: string;
    answer: string;
}

interface FAQSectionProps {
    variant?: 'short' | 'extended';
    examType?: 'GATE' | 'JEE' | 'NEET' | 'UPSC';
}

const baseFAQs: FAQItem[] = [
    {
        question: 'Can I generate quizzes from my PDF notes?',
        answer: 'Yes. QuizForge allows you to upload PDF notes and converts them into structured practice quizzes for revision.',
    },
    {
        question: 'Is QuizForge a mock test platform?',
        answer: 'QuizForge is designed for practice and revision. It helps you convert your study material into quizzes to strengthen recall and accuracy.',
    },
    {
        question: 'Is QuizForge useful for other exams?',
        answer: 'Yes. QuizForge supports exam-focused practice for GATE, JEE, NEET, and UPSC.',
    },
];

const extendedFAQs: FAQItem[] = [
    ...baseFAQs,
    {
        question: 'Are the quizzes timed?',
        answer: 'You can practice in both timed and untimed modes depending on your revision strategy.',
    },
    {
        question: 'How is QuizForge different from reading PDFs?',
        answer: 'Quizzes promote active recall, helping you identify weak areas and improve retention compared to passive reading.',
    },
];

const examSpecificFAQs = {
    GATE: [
        {
            question: 'Can I generate quizzes from my GATE notes PDF?',
            answer: 'Yes. QuizForge allows you to upload GATE notes and PDFs and converts them into structured practice quizzes for revision.',
        },
        {
            question: 'Is QuizForge a GATE mock test platform?',
            answer: 'QuizForge is designed for practice and revision. It helps you convert your study material into quizzes to strengthen recall and accuracy.',
        },
        ...extendedFAQs.slice(2),
    ],
    JEE: [
        {
            question: 'Can I generate quizzes from JEE Physics, Chemistry, and Maths PDFs?',
            answer: 'Yes. QuizForge converts your JEE subject notes and PDFs into structured practice quizzes for concept-based revision.',
        },
        {
            question: 'Is QuizForge useful for both JEE Main and JEE Advanced?',
            answer: 'Yes. QuizForge supports practice and revision for both JEE Main and JEE Advanced preparation.',
        },
        ...extendedFAQs.slice(2),
    ],
    NEET: [
        {
            question: 'Can I generate quizzes from NEET Biology, Physics, and Chemistry PDFs?',
            answer: 'Yes. QuizForge creates practice quizzes from your NEET study material to reinforce factual recall and concept application.',
        },
        {
            question: 'Is QuizForge helpful for Biology-heavy NEET preparation?',
            answer: 'Yes. QuizForge is especially useful for Biology revision, helping you memorize facts and test understanding efficiently.',
        },
        ...extendedFAQs.slice(2),
    ],
    UPSC: [
        {
            question: 'Can I generate quizzes from UPSC GS and optional subject PDFs?',
            answer: 'Yes. QuizForge converts your UPSC notes, current affairs, and optional subject PDFs into practice quizzes for disciplined revision.',
        },
        {
            question: 'Is QuizForge useful for both UPSC Prelims and Mains?',
            answer: 'QuizForge is primarily designed for Prelims preparation and factual recall, supporting structured revision across subjects.',
        },
        ...extendedFAQs.slice(2),
    ],
};

function FAQAccordionItem({ item, index }: { item: FAQItem; index: number }) {
    const [isOpen, setIsOpen] = useState(false);
    const itemRef = useScrollReveal(0.15);

    return (
        <div
            ref={itemRef.ref}
            style={{
                opacity: itemRef.visible ? 1 : 0,
                transform: itemRef.visible ? 'translateY(0)' : 'translateY(12px)',
                transition: 'opacity 500ms ease-out, transform 500ms ease-out',
                transitionDelay: itemRef.visible ? `${index * 60}ms` : '0ms',
            }}
            className="border-b last:border-0"
        >
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full py-5 flex items-start justify-between text-left gap-4 hover:opacity-80 transition-opacity"
                aria-expanded={isOpen}
            >
                <span className="font-medium text-foreground pr-4">{item.question}</span>
                <ChevronDown
                    className={`w-5 h-5 text-muted-foreground flex-shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''
                        }`}
                />
            </button>
            <div
                className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-96 pb-5' : 'max-h-0'
                    }`}
            >
                <p className="text-muted-foreground leading-relaxed pr-8">{item.answer}</p>
            </div>
        </div>
    );
}

export function FAQSection({ variant = 'short', examType }: FAQSectionProps) {
    const titleRef = useScrollReveal(0.15);

    const faqItems = examType
        ? examSpecificFAQs[examType]
        : variant === 'extended'
            ? extendedFAQs
            : baseFAQs;

    return (
        <section className="py-16 md:py-20">
            <div className="container mx-auto px-4">
                <div className="max-w-3xl">
                    <div ref={titleRef.ref}>
                        <h2
                            className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground"
                            style={{
                                opacity: titleRef.visible ? 1 : 0,
                                transform: titleRef.visible ? 'translateY(0)' : 'translateY(12px)',
                                transition: 'opacity 500ms ease-out, transform 500ms ease-out',
                            }}
                        >
                            Frequently asked questions
                        </h2>
                        <p
                            className="mt-3 text-muted-foreground max-w-2xl"
                            style={{
                                opacity: titleRef.visible ? 1 : 0,
                                transform: titleRef.visible ? 'translateY(0)' : 'translateY(12px)',
                                transition: 'opacity 500ms ease-out, transform 500ms ease-out',
                                transitionDelay: titleRef.visible ? '80ms' : '0ms',
                            }}
                        >
                            Common questions about using QuizForge for exam preparation.
                        </p>
                    </div>

                    <div className="mt-10 border-t">
                        {faqItems.map((item, index) => (
                            <FAQAccordionItem key={index} item={item} index={index} />
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
