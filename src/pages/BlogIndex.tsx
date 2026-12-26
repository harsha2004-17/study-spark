import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { notify } from "@/lib/notify";
import { blogPostsRegistry, blogCategories } from "@/data/blogPostsData";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { Search, BookMarked, Calendar, User, ArrowRight, HelpCircle, Mail, Tag, BookOpen } from "lucide-react";
import { SEO } from "@/components/SEO";

const POSTS_PER_PAGE = 6;

export default function BlogIndex() {
  const allPosts = Object.values(blogPostsRegistry);
  
  // State for search and pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  const heroReveal = useScrollReveal(0.05);
  const contentReveal = useScrollReveal(0.05);

  // Filter posts by search query (checks Title, Category, Subcategory, Tags, and Description)
  const filteredPosts = allPosts.filter(post => {
    const query = searchQuery.toLowerCase();
    return (
      post.title.toLowerCase().includes(query) ||
      post.category.toLowerCase().includes(query) ||
      post.subcategory.toLowerCase().includes(query) ||
      post.metaDescription.toLowerCase().includes(query) ||
      post.tags.some(tag => tag.toLowerCase().includes(query))
    );
  });

  // Featured Articles (e.g. UPSC and GATE high-priority guides)
  const featuredPosts = allPosts.filter(p => 
    p.slug.includes("upsc-cse-2026") || p.slug.includes("gate-2026-syllabus")
  ).slice(0, 2);

  // Trending Articles (e.g. Exam mock tests)
  const trendingPosts = allPosts.filter(p => 
    p.slug.includes("mock-test")
  ).slice(0, 3);

  // Pagination calculation
  const totalPages = Math.ceil(filteredPosts.length / POSTS_PER_PAGE);
  const paginatedPosts = filteredPosts.slice(
    (currentPage - 1) * POSTS_PER_PAGE,
    currentPage * POSTS_PER_PAGE
  );

  // Popular tags extracted dynamically
  const popularTags = Array.from(
    new Set(allPosts.flatMap(p => p.tags))
  ).slice(0, 8);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1); // reset to page 1 on search
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 400, behavior: "smooth" });
    }
  };

  return (
    <Layout>
      <SEO
        title="QuizForge Blog | AI Quiz Tips, JEE/NEET Study Strategies & Exam Preparation Guides"
        description="Expert articles on using AI for exam prep, creating effective mock tests, latest JEE/NEET/UPSC patterns, and maximizing your QuizForge practice sessions. Resources for students and educators."
        canonical="https://quizforge.in/blog"
      />
        {/* Modern Hero & Search Section */}
        <section className="py-20 bg-muted/50 border-b border-border" ref={heroReveal.ref}>
          <div className="container mx-auto px-4 max-w-4xl text-center space-y-6">
            <span className="text-xs font-mono font-semibold tracking-wider uppercase text-muted-foreground">
              QuizForge Resource Hub
            </span>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-semibold tracking-tight text-foreground leading-tight">
              Study Guides & Exam Blueprints
            </h1>
            <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
              Master your competitive syllabus, download revision notes, and prepare for placement tests with interactive AI-powered quizzes.
            </p>

            {/* Premium Search Bar */}
            <div className="max-w-xl mx-auto pt-4 relative">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search exams, coding concepts, or preparation tips..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="w-full pl-12 pr-4 py-3.5 bg-background border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary shadow-sm"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Blog Catalog & Sidebar Layout */}
        <section className="py-16 md:py-20" ref={contentReveal.ref}>
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
              
              {/* Left Column: Articles Grid (8 cols) */}
              <div className="lg:col-span-8 space-y-12">
                {/* Search result indicator */}
                {searchQuery && (
                  <p className="text-sm text-muted-foreground">
                    Found {filteredPosts.length} results matching <strong className="text-foreground">"{searchQuery}"</strong>
                  </p>
                )}

                {/* 1. Featured Section (Only when no search query is active) */}
                {!searchQuery && featuredPosts.length > 0 && (
                  <div className="space-y-6">
                    <h2 className="text-xl font-semibold tracking-tight text-foreground flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-foreground" /> Featured Articles
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {featuredPosts.map(post => (
                        <article 
                          key={post.slug}
                          className="bg-card text-card-foreground border border-border rounded-2xl overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full group"
                        >
                          <div className="aspect-video bg-muted flex items-center justify-center border-b border-border relative">
                            <BookMarked className="w-10 h-10 text-muted-foreground/30 group-hover:scale-105 transition-transform duration-300" />
                            <span className="absolute top-3 left-3 bg-primary text-primary-foreground text-[10px] font-semibold px-2 py-0.5 rounded">
                              Featured · {post.subcategory}
                            </span>
                          </div>
                          <div className="p-5 flex-grow flex flex-col justify-between space-y-4">
                            <div className="space-y-2">
                              <Link to={`/blog/${post.slug}`} className="block">
                                <h3 className="text-lg font-semibold text-foreground group-hover:underline leading-snug">
                                  {post.title}
                                </h3>
                              </Link>
                              <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                                {post.metaDescription}
                              </p>
                            </div>
                            <Link to={`/blog/${post.slug}`} className="text-xs font-semibold text-foreground hover:underline flex items-center gap-1">
                              Read Blueprint <ArrowRight className="w-3 h-3" />
                            </Link>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                )}

                {/* 2. Trending Section (Only when no search query is active) */}
                {!searchQuery && trendingPosts.length > 0 && (
                  <div className="space-y-6 pt-6 border-t border-border">
                    <h2 className="text-xl font-semibold tracking-tight text-foreground">
                      Trending Practice Guides
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {trendingPosts.map(post => (
                        <article 
                          key={post.slug}
                          className="bg-muted/40 p-5 rounded-xl border border-border space-y-3 flex flex-col justify-between"
                        >
                          <div className="space-y-1.5">
                            <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                              {post.subcategory} Test
                            </span>
                            <Link to={`/blog/${post.slug}`} className="block">
                              <h3 className="text-sm font-semibold text-foreground hover:underline line-clamp-2">
                                {post.title}
                              </h3>
                            </Link>
                          </div>
                          <Link to={`/blog/${post.slug}`} className="text-[11px] font-semibold text-muted-foreground hover:text-foreground flex items-center gap-0.5">
                            Start Mock <ArrowRight className="w-3 h-3" />
                          </Link>
                        </article>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3. Latest Articles / Paginated Results Grid */}
                <div className="space-y-6 pt-6 border-t border-border">
                  <h2 className="text-xl font-semibold tracking-tight text-foreground">
                    {searchQuery ? "Search Results" : "Latest Articles"}
                  </h2>
                  
                  {paginatedPosts.length === 0 ? (
                    <div className="text-center py-12 space-y-3">
                      <HelpCircle className="w-12 h-12 text-muted-foreground/35 mx-auto" />
                      <p className="text-muted-foreground">No articles matched your search. Try adjusting keywords.</p>
                      <Button size="sm" onClick={() => setSearchQuery("")}>Reset Search</Button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {paginatedPosts.map(post => (
                        <article
                          key={post.slug}
                          className="bg-card text-card-foreground border border-border rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col h-full group"
                        >
                          <div className="aspect-video bg-muted flex items-center justify-center border-b border-border relative">
                            <BookMarked className="w-10 h-10 text-muted-foreground/30 group-hover:scale-105 transition-transform duration-300" />
                            <span className="absolute top-3 left-3 bg-primary text-primary-foreground text-[10px] font-semibold px-2 py-0.5 rounded">
                              {post.category}
                            </span>
                          </div>
                          <div className="p-5 flex-grow flex flex-col justify-between space-y-4">
                            <div className="space-y-2">
                              <div className="flex items-center gap-3 text-[10px] text-muted-foreground font-mono">
                                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {post.publishedDate}</span>
                                <span className="flex items-center gap-1"><User className="w-3 h-3" /> By {post.author.slice(0, 15)}</span>
                              </div>
                              <Link to={`/blog/${post.slug}`} className="block">
                                <h3 className="text-base font-semibold text-foreground group-hover:underline leading-snug">
                                  {post.title}
                                </h3>
                              </Link>
                              <p className="text-[12px] text-muted-foreground line-clamp-2 leading-relaxed">
                                {post.metaDescription}
                              </p>
                            </div>
                            <div className="pt-2 border-t border-border flex items-center justify-between">
                              <span className="text-[10px] text-muted-foreground">{post.readingTime}</span>
                              <Link to={`/blog/${post.slug}`} className="text-xs font-semibold text-foreground flex items-center gap-1 hover:underline">
                                Read Guide <ArrowRight className="w-3 h-3" />
                              </Link>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>

                {/* 4. Pagination Controls */}
                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-2 pt-6 border-t border-border">
                    <button
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-muted text-muted-foreground disabled:opacity-50 hover:bg-muted/80 transition-colors"
                    >
                      Previous
                    </button>
                    {Array.from({ length: totalPages }).map((_, i) => (
                      <button
                        key={i}
                        onClick={() => handlePageChange(i + 1)}
                        className={`w-8 h-8 text-xs font-semibold rounded-lg transition-colors ${
                          currentPage === i + 1
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                    <button
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-muted text-muted-foreground disabled:opacity-50 hover:bg-muted/80 transition-colors"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>

              {/* Right Column: Sidebar (4 cols) */}
              <div className="lg:col-span-4 space-y-8">
                <div className="sticky top-24 space-y-8">
                  
                  {/* Categories Widget */}
                  <div className="p-6 bg-card text-card-foreground rounded-2xl border border-border space-y-4">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                      Syllabus Directories
                    </h3>
                    <ul className="space-y-2">
                      {blogCategories.map(cat => (
                        <li key={cat.slug}>
                          <Link 
                            to={`/blog/category/${cat.slug}`}
                            className="group flex items-center justify-between text-[14px] text-muted-foreground hover:text-foreground hover:underline transition-colors py-1.5"
                          >
                            <span>{cat.name}</span>
                            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/30 group-hover:translate-x-0.5 transition-transform" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Practice by Exam Widget */}
                  <div className="p-6 bg-card text-card-foreground rounded-2xl border border-border space-y-4">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                      Practice by Exam
                    </h3>
                    <ul className="space-y-2 text-[14px]">
                      <li>
                        <Link to="/jee-quizzes" className="text-muted-foreground hover:text-foreground hover:underline transition-colors py-1 block">
                          JEE Main &amp; Advanced
                        </Link>
                      </li>
                      <li>
                        <Link to="/neet-quizzes" className="text-muted-foreground hover:text-foreground hover:underline transition-colors py-1 block">
                          NEET Biology &amp; Physics
                        </Link>
                      </li>
                      <li>
                        <Link to="/upsc-quizzes" className="text-muted-foreground hover:text-foreground hover:underline transition-colors py-1 block">
                          UPSC Prelims GS
                        </Link>
                      </li>
                      <li>
                        <Link to="/gate-quizzes" className="text-muted-foreground hover:text-foreground hover:underline transition-colors py-1 block">
                          GATE Computer Science
                        </Link>
                      </li>
                    </ul>
                  </div>

                  {/* Practice by Topic Widget */}
                  <div className="p-6 bg-card text-card-foreground rounded-2xl border border-border space-y-4">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                      Practice by Topic
                    </h3>
                    <ul className="space-y-2 text-[14px]">
                      <li>
                        <Link to="/python-quiz" className="text-muted-foreground hover:text-foreground hover:underline transition-colors py-1 block">
                          Python Programming
                        </Link>
                      </li>
                      <li>
                        <Link to="/javascript-quiz" className="text-muted-foreground hover:text-foreground hover:underline transition-colors py-1 block">
                          JavaScript Basics
                        </Link>
                      </li>
                      <li>
                        <Link to="/sql-quiz" className="text-muted-foreground hover:text-foreground hover:underline transition-colors py-1 block">
                          SQL &amp; DBMS
                        </Link>
                      </li>
                      <li>
                        <Link to="/system-design" className="text-muted-foreground hover:text-foreground hover:underline transition-colors py-1 block">
                          System Design
                        </Link>
                      </li>
                      <li>
                        <Link to="/upsc-quiz" className="text-muted-foreground hover:text-foreground hover:underline transition-colors py-1 block">
                          UPSC GS Prelims
                        </Link>
                      </li>
                      <li>
                        <Link to="/gate-quiz" className="text-muted-foreground hover:text-foreground hover:underline transition-colors py-1 block">
                          GATE CS Practice
                        </Link>
                      </li>
                    </ul>
                  </div>

                  {/* Popular Tags Widget */}
                  {popularTags.length > 0 && (
                    <div className="p-6 bg-card text-card-foreground rounded-2xl border border-border space-y-4">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <Tag className="w-4 h-4" /> Popular Tags
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {popularTags.map(tag => (
                          <button
                            key={tag}
                            onClick={() => setSearchQuery(tag)}
                            className="text-xs bg-muted border border-border hover:bg-muted/85 text-muted-foreground px-3 py-1 rounded-md transition-colors"
                          >
                            #{tag}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Sidebar Newsletter Widget */}
                  <div className="p-6 bg-card text-card-foreground rounded-2xl border border-border space-y-4">
                    <div className="flex items-center gap-3">
                      <Mail className="w-5 h-5 text-foreground" />
                      <h4 className="font-semibold text-foreground">Prep Newsletter</h4>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Receive weekly solved exam mock papers and tech interview guides directly.
                    </p>
                    {newsletterSubscribed ? (
                      <div className="text-xs text-green-600 font-semibold py-2">
                        ✓ Subscribed successfully!
                      </div>
                    ) : (
                      <form
                        className="space-y-2"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const form = e.currentTarget;
                          const input = form.querySelector('input[type="email"]') as HTMLInputElement | null;
                          const emailVal = input?.value.trim().toLowerCase() || '';
                          if (!emailVal) return;
                          try {
                            const { supabase } = await import('@/integrations/supabase/client');
                            const { error } = await (supabase as unknown as {
                              from: (t: string) => { insert: (row: Record<string, unknown>) => Promise<{ error: { code?: string; message?: string } | null }> };
                            }).from('newsletter_subscribers').insert({ email: emailVal, source: 'blog_index' });
                            if (error && error.code !== '23505') {
                              throw error;
                            }
                            setNewsletterSubscribed(true);
                            notify.success('Subscribed', 'You are subscribed to study updates.');
                          } catch (err) {
                            notify.error('Subscription failed', err, 'newsletter', 'BlogIndex');
                          }
                        }}
                      >
                        <input 
                          type="email" 
                          required
                          placeholder="Enter your email" 
                          className="w-full bg-background border border-border text-xs px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-primary"
                        />
                        <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-2">
                          Subscribe
                        </Button>
                      </form>
                    )}
                  </div>

                </div>
              </div>

            </div>
          </div>
        </section>
      </Layout>
  );
}

// Chevron Right SVG helper for clean mapping
function ChevronRight(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      {...props}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  );
}
