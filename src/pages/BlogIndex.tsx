import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { blogPostsRegistry, blogCategories } from "@/data/blogPostsData";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { Search, BookMarked, Calendar, User, ArrowRight, HelpCircle, Mail, Tag, BookOpen } from "lucide-react";
import { Helmet } from "react-helmet";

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
    <>
      <Helmet>
        <title>QuizForge Educational Blog - Study notes, Mock Tests & Prep Guides</title>
        <meta name="description" content="Prepare for competitive exams (UPSC, GATE, JEE, NEET, SSC), learn programming (Python, Java, React), and download cheat sheets with practice quizzes." />
        <link rel="canonical" href="https://quizforge.in/blog" />
      </Helmet>

      <Layout>
        {/* Modern Hero & Search Section */}
        <section className="py-20 bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-100 dark:border-zinc-900" ref={heroReveal.ref}>
          <div className="container mx-auto px-4 max-w-4xl text-center space-y-6">
            <span className="text-xs font-mono font-semibold tracking-wider uppercase text-zinc-500 dark:text-zinc-400">
              QuizForge Resource Hub
            </span>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 leading-tight">
              Study Guides & Exam Blueprints
            </h1>
            <p className="text-base md:text-lg text-zinc-500 dark:text-zinc-400 max-w-2xl mx-auto">
              Master your competitive syllabus, download revision notes, and prepare for placement tests with interactive AI-powered quizzes.
            </p>

            {/* Premium Search Bar */}
            <div className="max-w-xl mx-auto pt-4 relative">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Search exams, coding concepts, or preparation tips..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="w-full pl-12 pr-4 py-3.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-500/20 focus:border-zinc-800 dark:focus:border-zinc-200 shadow-sm"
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
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Found {filteredPosts.length} results matching <strong className="text-zinc-800 dark:text-zinc-200">"{searchQuery}"</strong>
                  </p>
                )}

                {/* 1. Featured Section (Only when no search query is active) */}
                {!searchQuery && featuredPosts.length > 0 && (
                  <div className="space-y-6">
                    <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-zinc-800 dark:text-zinc-200" /> Featured Articles
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {featuredPosts.map(post => (
                        <article 
                          key={post.slug}
                          className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full group"
                        >
                          <div className="aspect-video bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center border-b border-zinc-100 dark:border-zinc-800 relative">
                            <BookMarked className="w-10 h-10 text-zinc-400 dark:text-zinc-500 opacity-20 group-hover:scale-105 transition-transform duration-300" />
                            <span className="absolute top-3 left-3 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[10px] font-semibold px-2 py-0.5 rounded">
                              Featured · {post.subcategory}
                            </span>
                          </div>
                          <div className="p-5 flex-grow flex flex-col justify-between space-y-4">
                            <div className="space-y-2">
                              <Link to={`/blog/${post.slug}`} className="block">
                                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 group-hover:underline leading-snug">
                                  {post.title}
                                </h3>
                              </Link>
                              <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                                {post.metaDescription}
                              </p>
                            </div>
                            <Link to={`/blog/${post.slug}`} className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:underline flex items-center gap-1">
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
                  <div className="space-y-6 pt-6 border-t border-zinc-100 dark:border-zinc-900">
                    <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                      Trending Practice Guides
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {trendingPosts.map(post => (
                        <article 
                          key={post.slug}
                          className="bg-zinc-50/50 dark:bg-zinc-900/40 p-5 rounded-xl border border-zinc-100 dark:border-zinc-800 space-y-3 flex flex-col justify-between"
                        >
                          <div className="space-y-1.5">
                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-semibold uppercase tracking-wider">
                              {post.subcategory} Test
                            </span>
                            <Link to={`/blog/${post.slug}`} className="block">
                              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:underline line-clamp-2">
                                {post.title}
                              </h3>
                            </Link>
                          </div>
                          <Link to={`/blog/${post.slug}`} className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 flex items-center gap-0.5">
                            Start Mock <ArrowRight className="w-3 h-3" />
                          </Link>
                        </article>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3. Latest Articles / Paginated Results Grid */}
                <div className="space-y-6 pt-6 border-t border-zinc-100 dark:border-zinc-900">
                  <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                    {searchQuery ? "Search Results" : "Latest Articles"}
                  </h2>
                  
                  {paginatedPosts.length === 0 ? (
                    <div className="text-center py-12 space-y-3">
                      <HelpCircle className="w-12 h-12 text-zinc-300 mx-auto" />
                      <p className="text-zinc-500 dark:text-zinc-400">No articles matched your search. Try adjusting keywords.</p>
                      <Button size="sm" onClick={() => setSearchQuery("")}>Reset Search</Button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {paginatedPosts.map(post => (
                        <article
                          key={post.slug}
                          className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col h-full group"
                        >
                          <div className="aspect-video bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center border-b border-zinc-100 dark:border-zinc-800 relative">
                            <BookMarked className="w-10 h-10 text-zinc-400 dark:text-zinc-500 opacity-20 group-hover:scale-105 transition-transform duration-300" />
                            <span className="absolute top-3 left-3 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[10px] font-semibold px-2 py-0.5 rounded">
                              {post.category}
                            </span>
                          </div>
                          <div className="p-5 flex-grow flex flex-col justify-between space-y-4">
                            <div className="space-y-2">
                              <div className="flex items-center gap-3 text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">
                                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {post.publishedDate}</span>
                                <span className="flex items-center gap-1"><User className="w-3 h-3" /> By {post.author.slice(0, 15)}</span>
                              </div>
                              <Link to={`/blog/${post.slug}`} className="block">
                                <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 group-hover:underline leading-snug">
                                  {post.title}
                                </h3>
                              </Link>
                              <p className="text-[12px] text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                                {post.metaDescription}
                              </p>
                            </div>
                            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                              <span className="text-[10px] text-zinc-400 dark:text-zinc-500">{post.readingTime}</span>
                              <Link to={`/blog/${post.slug}`} className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1 hover:underline">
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
                  <div className="flex justify-center items-center gap-2 pt-6 border-t border-zinc-100 dark:border-zinc-850">
                    <button
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 disabled:opacity-50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      Previous
                    </button>
                    {Array.from({ length: totalPages }).map((_, i) => (
                      <button
                        key={i}
                        onClick={() => handlePageChange(i + 1)}
                        className={`w-8 h-8 text-xs font-semibold rounded-lg transition-colors ${
                          currentPage === i + 1
                            ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                            : "bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                    <button
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 disabled:opacity-50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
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
                  <div className="p-6 bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl border border-zinc-100 dark:border-zinc-800 space-y-4">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                      Syllabus Directories
                    </h3>
                    <ul className="space-y-2">
                      {blogCategories.map(cat => (
                        <li key={cat.slug}>
                          <Link 
                            to={`/blog/category/${cat.slug}`}
                            className="group flex items-center justify-between text-[14px] text-zinc-600 dark:text-zinc-400 hover:underline transition-colors py-1.5"
                          >
                            <span>{cat.name}</span>
                            <ChevronRight className="w-3.5 h-3.5 text-zinc-300 dark:text-zinc-700 group-hover:translate-x-0.5 transition-transform" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Popular Tags Widget */}
                  {popularTags.length > 0 && (
                    <div className="p-6 bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl border border-zinc-100 dark:border-zinc-800 space-y-4">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 flex items-center gap-1.5">
                        <Tag className="w-4 h-4" /> Popular Tags
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {popularTags.map(tag => (
                          <button
                            key={tag}
                            onClick={() => setSearchQuery(tag)}
                            className="text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 px-3 py-1 rounded-md transition-colors"
                          >
                            #{tag}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Sidebar Newsletter Widget */}
                  <div className="p-6 bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl border border-zinc-100 dark:border-zinc-800 space-y-4">
                    <div className="flex items-center gap-3">
                      <Mail className="w-5 h-5 text-zinc-900 dark:text-zinc-100" />
                      <h4 className="font-semibold text-zinc-900 dark:text-zinc-100">Prep Newsletter</h4>
                    </div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                      Receive weekly solved exam mock papers and tech interview guides directly.
                    </p>
                    {newsletterSubscribed ? (
                      <div className="text-xs text-green-600 font-semibold py-2">
                        ✓ Subscribed successfully!
                      </div>
                    ) : (
                      <form 
                        className="space-y-2" 
                        onSubmit={(e) => {
                          e.preventDefault();
                          setNewsletterSubscribed(true);
                        }}
                      >
                        <input 
                          type="email" 
                          required
                          placeholder="Enter your email" 
                          className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-zinc-800 dark:focus:border-zinc-200"
                        />
                        <Button type="submit" className="w-full bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 py-2">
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
    </>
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
