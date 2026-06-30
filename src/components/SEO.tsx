import React from "react";
import { Helmet } from "react-helmet";

interface SchemaData {
  type: "Organization" | "WebSite" | "Course" | "Quiz" | "FAQPage" | "BreadcrumbList" | "ItemList" | "SoftwareApplication";
  data: any;
}

interface SEOProps {
  title: string;
  description: string;
  canonical?: string;
  robots?: string;
  ogType?: string;
  ogImage?: string;
  schemas?: SchemaData[];
}

export const SEO: React.FC<SEOProps> = ({
  title,
  description,
  canonical,
  robots = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
  ogType = "website",
  ogImage = "https://quizforge.in/quizforge-og.svg",
  schemas = []
}) => {
  const currentUrl = canonical || window.location.href;

  return (
    <Helmet>
      {/* Primary HTML Meta Tags */}
      <title>{title}</title>
      <meta name="title" content={title} />
      <meta name="description" content={description} />
      <meta name="robots" content={robots} />
      
      {/* Canonical Link */}
      <link rel="canonical" href={currentUrl} />

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={currentUrl} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImage} />

      {/* Twitter Cards */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={currentUrl} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {/* Inject JSON-LD Schema.org Data */}
      {schemas.map((schema, index) => {
        const jsonSchema = {
          "@context": "https://schema.org",
          ...schema.data
        };
        return (
          <script key={`json-ld-schema-${index}`} type="application/ld+json">
            {JSON.stringify(jsonSchema)}
          </script>
        );
      })}
    </Helmet>
  );
};
