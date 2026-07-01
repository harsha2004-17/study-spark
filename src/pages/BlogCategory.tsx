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
        <section className="py-16 md:py-20 border-b border-border" ref={heroReveal.ref}>
          <div className="container mx-auto px-4 text-center max-w-3xl">
            <Link
              to="/blog"
              className="text-xs font-semibold text-muted-foreground hover:text-foreground hover:underline"
            >
              ← Back to Resource Hub
            </Link>
            <h1 className="mt-3 text-4xl md:text-5xl font-semibold tracking-tight text-foreground leading-tight">
              Category: {currentCat.name}
            </h1>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
              {currentCat.desc}
            </p>
          </div>
        </section>

        {/* Filtered Posts List */}
        <section className="py-16 md:py-20" ref={contentReveal.ref}>
          <div className="container mx-auto px-4 max-w-5xl">
            {filteredPosts.length === 0 ? (
              <div className="text-center py-12 space-y-4">
                <HelpCircle className="w-12 h-12 text-muted-foreground/50 mx-auto" />
                <p className="text-muted-foreground">No guides found in this category yet. Stay tuned!</p>
                <Link to="/blog">
                  <span className="text-xs bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg font-semibold transition-colors inline-block mt-2">
                    Browse All Guides
                  </span>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {filteredPosts.map((post, index) => (
                  <article
                    key={index}
                    className="bg-card text-card-foreground border border-border rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col h-full group"
                  >
                    <div className="aspect-video bg-muted relative overflow-hidden flex items-center justify-center border-b border-border">
                      <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent z-10" />
                      <BookMarked className="w-12 h-12 text-muted-foreground/30 group-hover:scale-110 transition-transform duration-300" />
                    </div>

                    <div className="p-6 flex-grow flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" /> {post.publishedDate}
                          </span>
                          <span className="flex items-center gap-1">
                            <User className="w-3.5 h-3.5" /> {post.author}
                          </span>
                        </div>
                        
                        <Link to={`/blog/${post.slug}`} className="block">
                          <h2 className="text-xl font-semibold text-foreground group-hover:underline leading-tight">
                            {post.title}
                          </h2>
                        </Link>
                        
                        <p className="text-sm text-muted-foreground line-clamp-3">
                          {post.metaDescription}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-border flex items-center justify-between">
                        <span className="text-xs font-medium text-muted-foreground">{post.readingTime}</span>
                        <Link
                          to={`/blog/${post.slug}`}
                          className="text-xs font-semibold text-foreground flex items-center gap-1 hover:underline"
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
