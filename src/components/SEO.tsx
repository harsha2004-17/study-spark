import React from "react";
import { Helmet } from "react-helmet";
import { buildBreadcrumb, buildWebPage } from "@/seo/schemaBuilder";
import { normalizeUrl } from "@/seo/urlUtils";

interface SchemaData {
  type: string;
  data: Record<string, unknown>;
}

interface SEOProps {
  title: string;
  description: string;
  canonical?: string;
  robots?: string;
  ogType?: string;
  ogImage?: string;
  schemas?: SchemaData[];
  alternates?: { hrefLang: string; href: string }[];
}

export const SEO: React.FC<SEOProps> = ({
  title,
  description,
  canonical,
  robots = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
  ogType = "website",
  ogImage = "https://quizforge.in/quizforge-og.svg",
  schemas = [],
  alternates = []
}) => {
  const currentUrl = normalizeUrl(canonical);

  // Generate automated breadcrumbs based on pathname
  const pathname = typeof window !== "undefined" ? window.location.pathname : "/";
  const cleanPathname = pathname.split("?")[0].split("#")[0].replace(/\/+/g, "/");
  const pathSegments = cleanPathname.split("/").filter(Boolean);
  
  const breadcrumbItems = [
    { name: "Home", item: "https://quizforge.in/" }
  ];

  let currentLink = "https://quizforge.in";
  pathSegments.forEach((segment) => {
    currentLink += `/${segment}`;
    
    // Format segment name
    let name = segment
      .split("-")
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
      
    // Specific overrides
    if (segment === "gate-quizzes") name = "GATE Quizzes";
    else if (segment === "jee-quizzes") name = "JEE Quizzes";
    else if (segment === "neet-quizzes") name = "NEET Quizzes";
    else if (segment === "upsc-quizzes") name = "UPSC Quizzes";
    else if (segment === "topic-practice") name = "Topic Practice";
    else if (segment === "blog") name = "Blog";
    else if (segment === "category") name = "Category";
    
    breadcrumbItems.push({ name, item: currentLink });
  });

  const autoBreadcrumbSchema = buildBreadcrumb(breadcrumbItems);
  const autoWebPageSchema = buildWebPage(title, description, currentUrl);

  return (
    <Helmet>
      {/* Primary HTML Meta Tags */}
      <title>{title}</title>
      <meta name="title" content={title} />
      <meta name="description" content={description} />
      <meta name="robots" content={robots} />
      
      {/* Canonical Link */}
      <link rel="canonical" href={currentUrl} />

      {/* hreflang Alternate Links */}
      {alternates.map((alt, index) => (
        <link key={`hreflang-${index}`} rel="alternate" hrefLang={alt.hrefLang} href={alt.href} />
      ))}
      {/* Default English self-reference for GSC compliance */}
      <link rel="alternate" hrefLang="x-default" href={currentUrl} />
      <link rel="alternate" hrefLang="en" href={currentUrl} />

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

      {/* WebPage JSON-LD Schema */}
      <script type="application/ld+json">
        {JSON.stringify(autoWebPageSchema)}
      </script>

      {/* Dynamic and Automated JSON-LD Schema.org Data */}
      {/* Injected Automated Breadcrumb */}
      {cleanPathname !== "/" && (
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            ...autoBreadcrumbSchema
          })}
        </script>
      )}

      {schemas.map((schema, index) => {
        if (!schema || !schema.data) return null;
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

