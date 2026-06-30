import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { blogPostsRegistry } from "@/data/blogPostsData";
import { BlogSEO } from "@/components/BlogSEO";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { Calendar, User, ArrowRight, Share2, Mail, CheckCircle2, ChevronRight, BookOpen, Facebook, Twitter, Linkedin } from "lucide-react";
import NotFound from "./NotFound";

export default function BlogPostDetail() {
  const { postSlug } = useParams<{ postSlug: string }>();
  const [copiedShare, setCopiedShare] = useState(false);

  const post = postSlug ? blogPostsRegistry[postSlug] : null;

  const contentReveal = useScrollReveal(0.05);

  if (!post) {
    return <NotFound />;
  }

  // Find related articles (same category, excluding the current one)
  const relatedPosts = Object.values(blogPostsRegistry)
    .filter(p => p.category === post.category && p.slug !== post.slug)
    .slice(0, 2);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  };

  return (
    <>
      <BlogSEO post={post} />

      <Layout>
        {/* Breadcrumb Navigation */}
        <div className="bg-zinc-50 dark:bg-zinc-950 py-3 border-b border-zinc-100 dark:border-zinc-900">
          <div className="container mx-auto px-4 max-w-5xl flex items-center gap-2 text-xs text-zinc-400 dark:text-zinc-500 font-medium">
            <Link to="/" className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <Link to="/blog" className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline">Blog</Link>
            <ChevronRight className="w-3 h-3" />
            <Link to={`/blog/category/${post.category.toLowerCase().replace(/\s+/g, "-")}`} className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline">{post.category}</Link>
            <ChevronRight className="w-3 h-3 text-zinc-300" />
            <span className="text-zinc-600 dark:text-zinc-300 truncate max-w-[200px] md:max-w-xs">{post.title}</span>
          </div>
        </div>

        {/* Blog Post Detail Container */}
        <section className="py-12 md:py-16" ref={contentReveal.ref}>
          <div className="container mx-auto px-4 max-w-5xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
              
              {/* Left Column: Article Body (8 cols) */}
              <div 
                className="lg:col-span-8 space-y-8"
                style={{
                  opacity: contentReveal.visible ? 1 : 0,
                  transform: contentReveal.visible ? "translateY(0)" : "translateY(12px)",
                  transition: "opacity 500ms ease-out, transform 500ms ease-out"
                }}
              >
                {/* Meta details */}
                <div className="space-y-4">
                  <span className="text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-3 py-1 rounded-full font-medium">
                    {post.category}
                  </span>
                  <h1 className="text-3xl md:text-4xl font-bold text-zinc-900 dark:text-zinc-50 leading-tight">
                    {post.title}
                  </h1>
                  <div className="flex flex-wrap items-center gap-6 text-xs text-zinc-400 dark:text-zinc-500 border-b border-zinc-100 dark:border-zinc-800 pb-6">
                    <span className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" /> Reviewed by: {post.author}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" /> Updated: {post.updatedDate}
                    </span>
                    <span>{post.readingTime}</span>
                  </div>
                </div>

                {/* Introduction Paragraph */}
                <p className="text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed font-normal italic">
                  {post.introduction}
                </p>

                {/* Main Content Body */}
                <div 
                  className="prose prose-zinc dark:prose-invert max-w-none text-zinc-700 dark:text-zinc-300 leading-relaxed text-[16px] space-y-6 
                    prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-zinc-900 dark:prose-headings:text-zinc-100
                    prose-h3:text-xl prose-h3:mt-8 prose-h3:mb-4
                    prose-ul:list-disc prose-ul:pl-6 prose-ul:space-y-2
                    prose-table:w-full prose-table:border-collapse prose-table:border prose-table:border-zinc-200 dark:prose-table:border-zinc-800
                    prose-th:bg-zinc-50 dark:prose-th:bg-zinc-900/50 prose-th:p-3 prose-th:border prose-th:border-zinc-200 dark:prose-th:border-zinc-800 prose-th:text-left
                    prose-td:p-3 prose-td:border prose-td:border-zinc-200 dark:prose-td:border-zinc-800"
                  dangerouslySetInnerHTML={{ __html: post.contentBody }} 
                />

                {/* Interactive Practice Quiz CTA Box */}
                <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 md:p-8 rounded-2xl space-y-4 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-zinc-500/5 rounded-full translate-x-8 -translate-y-8" />
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">🤖</span>
                    <div>
                      <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Practice this topic on QuizForge</h3>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">Generate exam-calibrated quizzes dynamically using AI</p>
                    </div>
                  </div>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    Improve accuracy and retention through active testing. Upload notes/PDFs or input syllabus categories to practice unlimited mock questions with step-by-step solutions.
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-4">
                    <Link to="/auth?mode=signup">
                      <Button className="bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 font-medium shadow-sm">
                        Create Free Account & Practice
                      </Button>
                    </Link>
                  </div>
                </div>

                {/* Tags Section */}
                <div className="flex flex-wrap gap-2 pt-6 border-t border-zinc-100 dark:border-zinc-800">
                  {post.tags.map((tag, idx) => (
                    <span key={idx} className="text-xs bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 px-3 py-1 rounded-full font-medium">
                      #{tag}
                    </span>
                  ))}
                </div>

                {/* Social Share Buttons */}
                <div className="flex items-center gap-4 py-4 border-y border-zinc-100 dark:border-zinc-800">
                  <span className="text-xs font-semibold uppercase text-zinc-400 dark:text-zinc-500 flex items-center gap-1">
                    <Share2 className="w-3.5 h-3.5" /> Share Article:
                  </span>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={handleCopyLink}
                      className="text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-800 px-3 py-1.5 rounded-lg hover:opacity-80"
                    >
                      {copiedShare ? "Link Copied!" : "Copy Link"}
                    </button>
                    <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noopener noreferrer" className="p-2 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
                      <Twitter className="w-4 h-4" />
                    </a>
                    <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noopener noreferrer" className="p-2 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
                      <Facebook className="w-4 h-4" />
                    </a>
                    <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noopener noreferrer" className="p-2 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
                      <Linkedin className="w-4 h-4" />
                    </a>
                  </div>
                </div>

                {/* Newsletter Box */}
                <div className="bg-zinc-50 dark:bg-zinc-900/50 p-6 rounded-2xl border border-zinc-100 dark:border-zinc-800 space-y-4">
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-zinc-650 dark:text-zinc-350" />
                    <h4 className="font-semibold text-zinc-900 dark:text-zinc-100">Subscribe to our Prep Newsletter</h4>
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    Get weekly high-yield study updates, solved exam previous papers, cheat sheets, and syllabus guides delivered directly to your inbox.
                  </p>
                  <form className="flex gap-2" onSubmit={(e) => e.preventDefault()}>
                    <input 
                      type="email" 
                      placeholder="Enter your email" 
                      className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-sm px-4 py-2 rounded-xl flex-grow focus:outline-none focus:border-zinc-800 dark:focus:border-zinc-200"
                    />
                    <Button type="submit" className="bg-zinc-900 hover:bg-zinc-850 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900">Subscribe</Button>
                  </form>
                </div>
              </div>

              {/* Right Column: Sticky Table of Contents & Related Posts (4 cols) */}
              <div className="lg:col-span-4 space-y-8">
                <div className="sticky top-24 space-y-8">
                  {/* Table of Contents */}
                  {post.outline.length > 0 && (
                    <div className="p-6 bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl border border-zinc-100 dark:border-zinc-800 space-y-4">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 flex items-center gap-2">
                        <BookOpen className="w-4 h-4" /> Outline
                      </h3>
                      <ul className="space-y-3">
                        {post.outline.map((item, index) => (
                          <li key={index} className="text-sm text-zinc-650 dark:text-zinc-350 hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline transition-colors">
                            <a href={`#${item.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} className="flex items-start gap-2">
                              <span className="text-zinc-500 font-mono text-[10px] mt-1">0{index + 1}.</span>
                              <span>{item}</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Related Articles */}
                  {relatedPosts.length > 0 && (
                    <div className="p-6 bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl border border-zinc-100 dark:border-zinc-800 space-y-4">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                        Related Guides
                      </h3>
                      <ul className="space-y-4">
                        {relatedPosts.map((rPost, idx) => (
                          <li key={idx} className="space-y-1">
                            <Link 
                              to={`/blog/${rPost.slug}`}
                              className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 hover:text-zinc-950 dark:hover:text-zinc-50 hover:underline block leading-snug"
                            >
                              {rPost.title}
                            </Link>
                            <span className="text-[11px] text-zinc-400 dark:text-zinc-500 block">
                              {rPost.publishedDate}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        </section>
      </Layout>
    </>
  );
}
