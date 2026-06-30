import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/hooks/useAuth";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { SEO } from "@/components/SEO";
import { landingPagesRegistry } from "@/data/landingPagesData";
import { ChevronDown, ArrowRight, ExternalLink, HelpCircle, BookOpen } from "lucide-react";
import NotFound from "./NotFound";

export default function QuizLandingPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  // Scroll reveal helpers
  const heroReveal = useScrollReveal(0.05);
  const contentReveal = useScrollReveal(0.05);
  const faqReveal = useScrollReveal(0.05);
  const linksReveal = useScrollReveal(0.05);
  const ctaReveal = useScrollReveal(0.05);

  if (!slug || !landingPagesRegistry[slug]) {
    return <NotFound />;
  }

  const pageData = landingPagesRegistry[slug];

  // Redirect authenticated users to the dashboard
  useEffect(() => {
    if (!loading && user) {
      navigate("/dashboard");
    }
  }, [user, loading, navigate]);

  // Construct schemas for the SEO component
  const pageSchemas: any[] = [
    {
      type: "WebPage",
      data: {
        "@type": "WebPage",
        "@id": `https://quizforge.in/${slug}#webpage`,
        "url": `https://quizforge.in/${slug}`,
        "name": pageData.title,
        "description": pageData.description,
        "breadcrumb": {
          "@id": `https://quizforge.in/${slug}#breadcrumb`
        }
      }
    },
    {
      type: "BreadcrumbList",
      data: {
        "@type": "BreadcrumbList",
        "@id": `https://quizforge.in/${slug}#breadcrumb`,
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": "https://quizforge.in"
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": pageData.h1,
            "item": `https://quizforge.in/${slug}`
          }
        ]
      }
    }
  ];

  // If there are FAQs, inject FAQPage schema
  if (pageData.faqs.length > 0) {
    pageSchemas.push({
      type: "FAQPage",
      data: {
        "@type": "FAQPage",
        "mainEntity": pageData.faqs.map(faq => ({
          "@type": "Question",
          "name": faq.question,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": faq.answer
          }
        }))
      }
    });
  }

  // If it's a technical quiz or course keyword, inject Course schema
  const isTechSubject = ["python-quiz", "java-quiz", "javascript-quiz", "react-quiz", "nodejs-quiz", "sql-quiz", "mysql-quiz", "postgresql-quiz", "mongodb-quiz", "html-quiz", "css-quiz", "bootstrap-quiz", "c-programming-quiz", "cpp-quiz", "data-structures-quiz", "algorithms-quiz", "oops-quiz", "dbms-quiz", "os-quiz", "computer-networks-quiz", "software-engineering-quiz", "compiler-design-quiz", "cloud-computing-quiz", "cyber-security-quiz", "artificial-intelligence-quiz", "machine-learning-quiz", "deep-learning-quiz", "generative-ai-quiz", "llm-quiz", "prompt-engineering-quiz", "data-science-quiz", "statistics-quiz", "probability-quiz"].includes(slug);
  if (isTechSubject) {
    pageSchemas.push({
      type: "Course",
      data: {
        "@type": "Course",
        "name": `${pageData.h1} & Assessment Course`,
        "description": pageData.description,
        "provider": {
          "@type": "Organization",
          "name": "QuizForge",
          "sameAs": "https://quizforge.in"
        },
        "hasCourseInstance": {
          "@type": "CourseInstance",
          "courseMode": "Online",
          "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "INR",
            "category": "Free"
          }
        }
      }
    });
  }

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  return (
    <>
      <SEO
        title={pageData.title}
        description={pageData.description}
        canonical={`https://quizforge.in/${slug}`}
        schemas={pageSchemas}
      />

      <Layout>
        {/* Hero Section */}
        <section className="py-16 md:py-24 border-b border-zinc-100 dark:border-zinc-900" ref={heroReveal.ref}>
          <div className="container mx-auto px-4">
            <div className="max-w-3xl">
              <span className="text-sm font-semibold tracking-wider uppercase text-indigo-600 dark:text-indigo-400">
                Practice & Learn
              </span>
              <h1
                className="mt-3 text-4xl md:text-5xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 leading-tight"
                style={{
                  opacity: heroReveal.visible ? 1 : 0,
                  transform: heroReveal.visible ? "translateY(0)" : "translateY(12px)",
                  transition: "opacity 500ms ease-out, transform 500ms ease-out"
                }}
              >
                {pageData.h1}
              </h1>
              <p
                className="mt-6 text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl"
                style={{
                  opacity: heroReveal.visible ? 1 : 0,
                  transform: heroReveal.visible ? "translateY(0)" : "translateY(12px)",
                  transition: "opacity 500ms ease-out, transform 500ms ease-out",
                  transitionDelay: "100ms"
                }}
              >
                {pageData.description}
              </p>
              <div
                className="mt-10 flex flex-wrap items-center gap-4"
                style={{
                  opacity: heroReveal.visible ? 1 : 0,
                  transform: heroReveal.visible ? "translateY(0)" : "translateY(12px)",
                  transition: "opacity 500ms ease-out, transform 500ms ease-out",
                  transitionDelay: "200ms"
                }}
              >
                <Link to="/auth?mode=signup">
                  <Button size="lg" className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-8 shadow-sm">
                    {pageData.ctaText}
                  </Button>
                </Link>
                <Link to="/auth">
                  <Button variant="outline" size="lg" className="border-zinc-200 dark:border-zinc-800">
                    Sign In
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Content Outline & Main Body Section */}
        <section className="py-16 md:py-20 border-b border-zinc-100 dark:border-zinc-900" ref={contentReveal.ref}>
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
              {/* Main Content Body */}
              <div
                className="lg:col-span-2 space-y-8"
                style={{
                  opacity: contentReveal.visible ? 1 : 0,
                  transform: contentReveal.visible ? "translateY(0)" : "translateY(12px)",
                  transition: "opacity 500ms ease-out, transform 500ms ease-out"
                }}
              >
                <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                  {pageData.h2}
                </h2>
                
                {/* Render content outline headings */}
                {pageData.outline.length > 0 && (
                  <div className="p-6 bg-zinc-50 dark:bg-zinc-900/50 rounded-xl border border-zinc-100 dark:border-zinc-800">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-4 flex items-center gap-2">
                      <BookOpen className="w-4 h-4" /> Table of Contents
                    </h3>
                    <ul className="space-y-2">
                      {pageData.outline.map((item, index) => (
                        <li key={index} className="flex items-center gap-2 text-[15px] text-zinc-600 dark:text-zinc-400">
                          <span className="text-indigo-500 font-mono text-xs">0{index + 1}.</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Render raw content HTML template safely */}
                <div 
                  className="prose prose-zinc dark:prose-invert max-w-none text-zinc-600 dark:text-zinc-400 leading-relaxed text-[16px] space-y-6"
                  dangerouslySetInnerHTML={{ __html: pageData.contentBody }} 
                />
              </div>

              {/* Sidebar with suggested image details and keyword targets */}
              <div className="lg:col-span-1 space-y-8">
                <div className="sticky top-24 p-6 bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl border border-zinc-100 dark:border-zinc-800 space-y-6">
                  <div>
                    <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">Study Resources</h3>
                    <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">Suggested visualization for active recall</p>
                  </div>
                  
                  {/* Mock Image Box representing the suggested visual asset */}
                  <div className="aspect-video bg-zinc-200 dark:bg-zinc-800 rounded-xl flex flex-col items-center justify-center p-4 text-center border border-zinc-300/50 dark:border-zinc-700/50 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/10 to-purple-500/10 opacity-100" />
                    <span className="text-2xl mb-2">📊</span>
                    <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">{pageData.suggestedImage.title}</span>
                    <span className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-1 max-w-[200px] leading-tight">
                      {pageData.suggestedImage.alt}
                    </span>
                  </div>

                  <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">Topic Keywords Covered</h4>
                    <div className="flex flex-wrap gap-2">
                      {pageData.keywords.map((kw, index) => (
                        <span key={index} className="text-xs bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 px-3 py-1 rounded-full font-medium">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQs Accordion */}
        {pageData.faqs.length > 0 && (
          <section className="py-16 md:py-20 border-b border-zinc-100 dark:border-zinc-900" ref={faqReveal.ref}>
            <div className="container mx-auto px-4 max-w-3xl">
              <div className="text-center mb-12">
                <HelpCircle className="w-8 h-8 text-indigo-600 dark:text-indigo-400 mx-auto mb-3" />
                <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                  Frequently Asked Questions
                </h2>
                <p className="mt-3 text-zinc-500 dark:text-zinc-400 text-sm">
                  Find answers to common questions about preparing for {pageData.h1.replace(" Quiz Hub", "")}.
                </p>
              </div>

              <div className="border-t border-zinc-200 dark:border-zinc-800">
                {pageData.faqs.map((faq, index) => (
                  <div key={index} className="border-b border-zinc-200 dark:border-zinc-800">
                    <button
                      onClick={() => toggleFaq(index)}
                      className="w-full py-5 flex items-start justify-between text-left gap-4 hover:opacity-80 transition-opacity"
                    >
                      <span className="font-medium text-zinc-900 dark:text-zinc-100 text-[15px]">{faq.question}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-zinc-400 dark:text-zinc-500 flex-shrink-0 transition-transform duration-300 ${
                          openFaqIndex === index ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    <div
                      style={{
                        maxHeight: openFaqIndex === index ? "200px" : "0px",
                        overflow: "hidden",
                        transition: "all 300ms cubic-bezier(0.4, 0, 0.2, 1)"
                      }}
                    >
                      <p className="pb-5 text-zinc-600 dark:text-zinc-400 text-[15px] leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Resources & Linking Section */}
        <section className="py-16 md:py-20 border-b border-zinc-100 dark:border-zinc-900" ref={linksReveal.ref}>
          <div className="container mx-auto px-4 max-w-4xl">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              {/* Internal Linking Silo */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Related Practice Areas</h3>
                <ul className="space-y-3">
                  {pageData.internalLinks.map((link, index) => (
                    <li key={index}>
                      <Link to={link.path} className="group flex items-center text-zinc-600 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors text-[15px]">
                        <ArrowRight className="w-4 h-4 mr-2 text-indigo-500 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                        <span>{link.anchor}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* External Authority Links */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Official Reference Links</h3>
                <ul className="space-y-3">
                  {pageData.externalLinks.map((link, index) => (
                    <li key={index}>
                      <a href={link.url} target="_blank" rel="noopener noreferrer" className="flex items-center text-zinc-600 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors text-[15px]">
                        <ExternalLink className="w-3.5 h-3.5 mr-2 text-zinc-400" />
                        <span>{link.anchor}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA Block */}
        <section className="py-20 bg-zinc-50 dark:bg-zinc-950" ref={ctaReveal.ref}>
          <div className="container mx-auto px-4 text-center max-w-3xl space-y-6">
            <h2 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              Ready to generate your custom practice test?
            </h2>
            <p className="text-zinc-500 dark:text-zinc-400 max-w-xl mx-auto leading-relaxed">
              Start practicing with our advanced AI generators. Upload coaching materials or query specific syllabus guidelines to make exam-calibrated mock questions.
            </p>
            <div className="pt-4">
              <Link to="/auth?mode=signup">
                <Button size="lg" className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-10 py-6 rounded-xl shadow-md">
                  Create Account & Practice Free
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </Layout>
    </>
  );
}
