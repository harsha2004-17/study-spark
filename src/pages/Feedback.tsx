import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { SEO } from "@/components/SEO";
import { FeedbackForm } from "@/features/feedback";

export default function Feedback() {
  return (
    <Layout>
      <SEO
        title="QuizForge Feedback | Help Us Improve Our AI MCQ Maker & Practice Tests"
        description="Share your thoughts on QuizForge. Tell us how we can improve our AI quiz maker, mock test generator, and overall preparation platform for competitive exams."
        canonical="https://quizforge.in/feedback"
        robots="index, follow"
      />
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="space-y-10">
          {/* SEO Header Section */}
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              Help Improve QuizForge
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              We value every suggestion. Your feedback directly impacts how we build and refine our educational tools.
            </p>

            {/* Quick Summary Box */}
            <div className="border border-border bg-card p-6 rounded-xl max-w-2xl mx-auto mt-6 text-left">
              <p className="text-sm text-muted-foreground leading-relaxed">
                <strong>Quick Summary:</strong> Student feedback and feature request panel. Use this form to submit suggestions, report formatting errors, or request additions to our exam calibration engine. We review submissions weekly to improve platform quality.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-5 gap-8 items-start pt-4">
            {/* Informational Column */}
            <div className="md:col-span-2 space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-foreground mb-2">Our Key Areas</h2>
                <p className="text-sm text-muted-foreground">
                  Every submission is thoroughly reviewed by our engineering and product teams to enhance:
                </p>
              </div>
              <ul className="space-y-4 text-sm text-muted-foreground">
                <li className="flex items-start gap-2.5">
                  <span className="text-primary font-bold mt-0.5">✓</span>
                  <span><strong>AI Quiz Generation</strong>: Help us refine generator accuracy, formatting, and formatting styles.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-primary font-bold mt-0.5">✓</span>
                  <span><strong>Practice Mode</strong>: Support mock exam timers, tracking statistics, and topic answer explanations.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-primary font-bold mt-0.5">✓</span>
                  <span><strong>User Experience</strong>: Share ideas to improve our overall user flow, visual design, and tool navigation.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-primary font-bold mt-0.5">✓</span>
                  <span><strong>Performance</strong>: Let us know about load speeds, file uploads, and processing stability.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-primary font-bold mt-0.5">✓</span>
                  <span><strong>Accessibility</strong>: Advise us on color contrasts, screen reader compatibility, and keyboard navigation.</span>
                </li>
              </ul>
            </div>

            {/* Form Column */}
            <div className="md:col-span-3 border border-border rounded-xl p-6 bg-card shadow-sm">
              <FeedbackForm showSuccessMessageInline={true} />
            </div>
          </div>

          <p className="text-sm text-muted-foreground text-center pt-2">
            Have a specific issue or question?{' '}
            <Link to="/support" className="font-medium text-foreground hover:underline underline-offset-2">Contact our support team</Link>
            {' '}or check our{' '}
            <Link to="/#faq" className="font-medium text-foreground hover:underline underline-offset-2">FAQ page</Link>
            {' '}for instant answers.
          </p>
        </div>
      </div>
    </Layout>
  );
}
