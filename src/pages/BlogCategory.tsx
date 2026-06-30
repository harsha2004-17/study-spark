import React from "react";
import { useParams, Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { blogPostsRegistry, blogCategories } from "@/data/blogPostsData";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { Calendar, User, ArrowRight, BookMarked, HelpCircle } from "lucide-react";
import { Helmet } from "react-helmet";
import NotFound from "./NotFound";

export default function BlogCategory() {
  const { category } = useParams<{ category: string }>();
  
  const currentCat = blogCategories.find(
    cat => cat.slug === category
  );

  if (!category || !currentCat) {
    return <NotFound />;
  }

  // Filter posts by category name
  const filteredPosts = Object.values(blogPostsRegistry).filter(
    post => post.category.toLowerCase().replace(/\s+/g, "-") === category
  );

  const heroReveal = useScrollReveal(0.05);
  const contentReveal = useScrollReveal(0.05);

  return (
    <>
      <Helmet>
        <title>{currentCat.name} Study Guides & Quizzes | QuizForge Blog</title>
        <meta name="description" content={`Browse our latest tutorials, exam patterns, study notes, and dynamic MCQ practice sets for ${currentCat.name}.`} />
        <link rel="canonical" href={`https://quizforge.in/blog/category/${category}`} />
      </Helmet>

      <Layout>
        {/* Category Header */}
        <section className="py-16 md:py-20 border-b border-zinc-100 dark:border-zinc-900" ref={heroReveal.ref}>
          <div className="container mx-auto px-4 text-center max-w-3xl">
            <Link
              to="/blog"
              className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:underline"
            >
              ← Back to Resource Hub
            </Link>
            <h1 className="mt-3 text-4xl md:text-5xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 leading-tight">
              Category: {currentCat.name}
            </h1>
            <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto">
              {currentCat.desc}
            </p>
          </div>
        </section>

        {/* Filtered Posts List */}
        <section className="py-16 md:py-20" ref={contentReveal.ref}>
          <div className="container mx-auto px-4 max-w-5xl">
            {filteredPosts.length === 0 ? (
              <div className="text-center py-12 space-y-4">
                <HelpCircle className="w-12 h-12 text-zinc-300 mx-auto" />
                <p className="text-zinc-500 dark:text-zinc-400">No guides found in this category yet. Stay tuned!</p>
                <Link to="/blog">
                  <span className="text-xs bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 px-4 py-2 rounded-lg font-semibold transition-colors inline-block mt-2">
                    Browse All Guides
                  </span>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {filteredPosts.map((post, index) => (
                  <article
                    key={index}
                    className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col h-full group"
                  >
                    <div className="aspect-video bg-zinc-100 dark:bg-zinc-800 relative overflow-hidden flex items-center justify-center border-b border-zinc-100 dark:border-zinc-800">
                      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/20 to-transparent z-10" />
                      <BookMarked className="w-12 h-12 text-zinc-400 dark:text-zinc-500 opacity-20 group-hover:scale-110 transition-transform duration-300" />
                    </div>

                    <div className="p-6 flex-grow flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-4 text-xs text-zinc-400 dark:text-zinc-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" /> {post.publishedDate}
                          </span>
                          <span className="flex items-center gap-1">
                            <User className="w-3.5 h-3.5" /> {post.author}
                          </span>
                        </div>
                        
                        <Link to={`/blog/${post.slug}`} className="block">
                          <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 group-hover:underline leading-tight">
                            {post.title}
                          </h2>
                        </Link>
                        
                        <p className="text-sm text-zinc-500 dark:text-zinc-400 line-clamp-3">
                          {post.metaDescription}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                        <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500">{post.readingTime}</span>
                        <Link
                          to={`/blog/${post.slug}`}
                          className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1 hover:underline"
                        >
                          Read Article <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </Layout>
    </>
  );
}
