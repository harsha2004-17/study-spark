import React from "react";
import { Helmet } from "react-helmet";
import { BlogPost } from "@/data/blogPostsData";

interface BlogSEOProps {
  post: BlogPost;
}

export const BlogSEO: React.FC<BlogSEOProps> = ({ post }) => {
  const url = `https://quizforge.in/blog/${post.slug}`;

  // 1. Article/BlogPosting Schema
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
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
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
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
        "name": "Blog",
        "item": "https://quizforge.in/blog"
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": post.category,
        "item": `https://quizforge.in/blog/category/${post.category.toLowerCase().replace(/\s+/g, "-")}`
      },
      {
        "@type": "ListItem",
        "position": 4,
        "name": post.title,
        "item": url
      }
    ]
  };

  // 3. FAQ Schema
  const faqSchema = post.faqs.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": post.faqs.map(faq => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer
      }
    }))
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
      <script type="application/ld+json">{JSON.stringify(articleSchema)}</script>
      <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
      {faqSchema && <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>}
    </Helmet>
  );
};
export default BlogSEO;
