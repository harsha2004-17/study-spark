import React from "react";
import { Helmet } from "react-helmet";
import { BlogPost } from "@/data/blogPostsData";
import { buildArticle, buildFAQ, buildBreadcrumb } from "@/seo/schemaBuilder";

interface BlogSEOProps {
  post: BlogPost;
}

export const BlogSEO: React.FC<BlogSEOProps> = ({ post }) => {
  const url = `https://quizforge.in/blog/${post.slug}`;

  // 1. Article/BlogPosting Schema
  const blogPostingSchema = {
    "@context": "https://schema.org",
    ...buildArticle(post, url)
  };

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": url
    },
    "headline": post.title,
    "description": post.metaDescription,
    "image": post.ogImage,
    "author": {
      "@type": "Person",
      "name": post.author,
      "jobTitle": "Education Subject Expert"
    },
    "publisher": {
      "@type": "Organization",
      "name": "QuizForge",
      "logo": {
        "@type": "ImageObject",
        "url": "https://quizforge.in/quizforge-logo.svg"
      }
    },
    "datePublished": post.publishedDate,
    "dateModified": post.updatedDate
  };

  // 2. Breadcrumb Schema
  const breadcrumbItems = [
    { name: "Home", item: "https://quizforge.in" },
    { name: "Blog", item: "https://quizforge.in/blog" },
    { name: post.category, item: `https://quizforge.in/blog/category/${post.category.toLowerCase().replace(/\s+/g, "-")}` },
    { name: post.title, item: url }
  ];
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    ...buildBreadcrumb(breadcrumbItems)
  };

  // 3. FAQ Schema
  const faqSchemaData = buildFAQ(post.faqs);
  const faqSchema = faqSchemaData ? {
    "@context": "https://schema.org",
    ...faqSchemaData
  } : null;

  return (
    <Helmet>
      <title>{post.title} | QuizForge Blog</title>
      <meta name="title" content={`${post.title} | QuizForge Blog`} />
      <meta name="description" content={post.metaDescription} />
      <link rel="canonical" href={url} />

      {/* Open Graph */}
      <meta property="og:type" content="article" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={post.title} />
      <meta property="og:description" content={post.metaDescription} />
      <meta property="og:image" content={post.ogImage} />
      <meta property="article:published_time" content={post.publishedDate} />
      <meta property="article:modified_time" content={post.updatedDate} />
      <meta property="article:section" content={post.category} />

      {/* Twitter Cards */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={url} />
      <meta name="twitter:title" content={post.title} />
      <meta name="twitter:description" content={post.metaDescription} />
      <meta name="twitter:image" content={post.ogImage} />

      {/* Inject JSON-LD Schema.org Data */}
      <script type="application/ld+json">{JSON.stringify(blogPostingSchema)}</script>
      <script type="application/ld+json">{JSON.stringify(articleSchema)}</script>
      <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
      {faqSchema && <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>}
    </Helmet>
  );
};
export default BlogSEO;
