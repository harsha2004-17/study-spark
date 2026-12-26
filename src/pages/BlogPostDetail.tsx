import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { notify } from "@/lib/notify";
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
        <div className="bg-muted/50 py-3 border-b border-border">
          <div className="container mx-auto px-4 max-w-5xl flex items-center gap-2 text-xs text-muted-foreground font-medium">
            <Link to="/" className="hover:text-foreground hover:underline">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <Link to="/blog" className="hover:text-foreground hover:underline">Blog</Link>
            <ChevronRight className="w-3 h-3" />
            <Link to={`/blog/category/${post.category.toLowerCase().replace(/\s+/g, "-")}`} className="hover:text-foreground hover:underline">{post.category}</Link>
            <ChevronRight className="w-3 h-3 text-muted-foreground/30" />
            <span className="text-foreground truncate max-w-[200px] md:max-w-xs">{post.title}</span>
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
                  <span className="text-xs bg-muted text-foreground px-3 py-1 rounded-full font-medium">
                    {post.category}
                  </span>
                  <h1 className="text-3xl md:text-4xl font-bold text-foreground leading-tight">
                    {post.title}
                  </h1>
                  <div className="flex flex-wrap items-center gap-6 text-xs text-muted-foreground border-b border-border pb-6">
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
                <p className="text-lg text-muted-foreground leading-relaxed font-normal italic">
                  {post.introduction}
                </p>

                {/* Main Content Body */}
                <div 
                  className="prose prose-zinc dark:prose-invert max-w-none text-foreground/80 leading-relaxed text-[16px] space-y-6 
                    prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-foreground
                    prose-h3:text-xl prose-h3:mt-8 prose-h3:mb-4
                    prose-ul:list-disc prose-ul:pl-6 prose-ul:space-y-2
                    prose-table:w-full prose-table:border-collapse prose-table:border prose-table:border-border
                    prose-th:bg-muted prose-th:p-3 prose-th:border prose-th:border-border prose-th:text-left
                    prose-td:p-3 prose-td:border prose-td:border-border"
                  dangerouslySetInnerHTML={{ __html: post.contentBody }} 
                />

                {/* Interactive Practice Quiz CTA Box */}
                <div className="bg-card text-card-foreground border border-border p-6 md:p-8 rounded-2xl space-y-4 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-foreground/5 rounded-full translate-x-8 -translate-y-8" />
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">🤖</span>
                    <div>
                      <h3 className="text-lg font-semibold text-foreground">Practice this topic on QuizForge</h3>
                      <p className="text-xs text-muted-foreground">Generate exam-calibrated quizzes dynamically using AI</p>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Improve accuracy and retention through active testing. Upload notes/PDFs or input syllabus categories to practice unlimited mock questions with step-by-step solutions.
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-4">
                    <Link to="/auth?mode=signup">
                      <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-sm">
                        Create Free Account & Practice
                      </Button>
                    </Link>
                  </div>
                </div>

                {/* Tags Section */}
                <div className="flex flex-wrap gap-2 pt-6 border-t border-border">
                  {post.tags.map((tag, idx) => (
                    <span key={idx} className="text-xs bg-muted text-muted-foreground px-3 py-1 rounded-full font-medium">
                      #{tag}
                    </span>
                  ))}
                </div>

                {/* Social Share Buttons */}
                <div className="flex items-center gap-4 py-4 border-y border-border">
                  <span className="text-xs font-semibold uppercase text-muted-foreground flex items-center gap-1">
                    <Share2 className="w-3.5 h-3.5" /> Share Article:
                  </span>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={handleCopyLink}
                      className="text-xs font-medium text-foreground bg-muted px-3 py-1.5 rounded-lg hover:bg-muted/80"
                    >
                      {copiedShare ? "Link Copied!" : "Copy Link"}
                    </button>
                    <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noopener noreferrer" className="p-2 text-muted-foreground hover:text-foreground transition-colors">
                      <Twitter className="w-4 h-4" />
                    </a>
                    <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noopener noreferrer" className="p-2 text-muted-foreground hover:text-foreground transition-colors">
                      <Facebook className="w-4 h-4" />
                    </a>
                    <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noopener noreferrer" className="p-2 text-muted-foreground hover:text-foreground transition-colors">
                      <Linkedin className="w-4 h-4" />
                    </a>
                  </div>
                </div>

                {/* Newsletter Box */}
                <div className="bg-muted/30 p-6 rounded-2xl border border-border space-y-4">
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-muted-foreground" />
                    <h4 className="font-semibold text-foreground">Subscribe to our Prep Newsletter</h4>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Get weekly high-yield study updates, solved exam previous papers, cheat sheets, and syllabus guides delivered directly to your inbox.
                  </p>
                  <form
                    className="flex gap-2"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const input = form.querySelector('input[type="email"]') as HTMLInputElement | null;
                      const submitBtn = form.querySelector('button[type="submit"]') as HTMLButtonElement | null;
                      const emailVal = input?.value.trim().toLowerCase() || '';
                      if (!emailVal) return;
                      if (submitBtn) submitBtn.disabled = true;
                      try {
                        const { supabase } = await import('@/integrations/supabase/client');
                        const { error } = await (supabase as unknown as {
                          from: (t: string) => { insert: (row: Record<string, unknown>) => Promise<{ error: { code?: string } | null }> };
                        }).from('newsletter_subscribers').insert({ email: emailVal, source: 'blog_post' });
                        if (!error || error.code === '23505') {
                          if (input) input.value = '';
                          if (submitBtn) submitBtn.textContent = 'Subscribed ✓';
                          notify.success('Subscribed', 'You are subscribed to study updates.');
                        } else {
                          notify.error('Subscription failed', error, 'newsletter', 'BlogPostDetail');
                        }
                      } catch (err) {
                        notify.error('Subscription failed', err, 'newsletter', 'BlogPostDetail');
                      } finally {
                        if (submitBtn && submitBtn.textContent !== 'Subscribed ✓') {
                          submitBtn.disabled = false;
                        }
                      }
                    }}
                  >
                    <input
                      type="email"
                      required
                      placeholder="Enter your email"
                      className="bg-background border border-border text-sm px-4 py-2 rounded-xl flex-grow focus:outline-none focus:border-primary"
                    />
                    <Button type="submit" className="bg-primary hover:bg-primary/90 text-primary-foreground">Subscribe</Button>
                  </form>
                </div>
              </div>

              {/* Right Column: Sticky Table of Contents & Related Posts (4 cols) */}
              <div className="lg:col-span-4 space-y-8">
                <div className="sticky top-24 space-y-8">
                  {/* Table of Contents */}
                  {post.outline.length > 0 && (
                    <div className="p-6 bg-card text-card-foreground rounded-2xl border border-border space-y-4">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                        <BookOpen className="w-4 h-4" /> Outline
                      </h3>
                      <ul className="space-y-3">
                        {post.outline.map((item, index) => (
                          <li key={index} className="text-sm text-muted-foreground hover:text-foreground hover:underline transition-colors">
                            <a href={`#${item.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} className="flex items-start gap-2">
                              <span className="text-muted-foreground/60 font-mono text-[10px] mt-1">0{index + 1}.</span>
                              <span>{item}</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Related Articles */}
                  {relatedPosts.length > 0 && (
                    <div className="p-6 bg-card text-card-foreground rounded-2xl border border-border space-y-4">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                        Related Guides
                      </h3>
                      <ul className="space-y-4">
                        {relatedPosts.map((rPost, idx) => (
                          <li key={idx} className="space-y-1">
                            <Link 
                              to={`/blog/${rPost.slug}`}
                              className="text-sm font-semibold text-foreground/80 hover:text-foreground hover:underline block leading-snug"
                            >
                              {rPost.title}
                            </Link>
                            <span className="text-[11px] text-muted-foreground block">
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
