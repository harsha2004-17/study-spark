export const buildBreadcrumb = (items: { name: string; item: string }[]) => {
  return {
    "@type": "BreadcrumbList",
    "itemListElement": items.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "item": item.item
    }))
  };
};

export const buildFAQ = (faqs: { question: string; answer: string }[]) => {
  if (!faqs || faqs.length === 0) return null;
  return {
    "@type": "FAQPage",
    "mainEntity": faqs.map(faq => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer
      }
    }))
  };
};

export const buildArticle = (post: {
  title: string;
  metaDescription: string;
  ogImage: string;
  slug: string;
  author: string;
  publishedDate: string;
  updatedDate: string;
  category: string;
}, url: string) => {
  return {
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    "url": url,
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `${url}#webpage`
    },
    "headline": post.title,
    "description": post.metaDescription,
    "image": {
      "@type": "ImageObject",
      "url": post.ogImage,
      "width": 1200,
      "height": 630
    },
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
};

export const buildWebPage = (name: string, description: string, url: string) => {
  return {
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    "url": url,
    "name": name,
    "description": description,
    "isPartOf": {
      "@type": "WebSite",
      "name": "QuizForge",
      "url": "https://quizforge.in/"
    }
  };
};

export const buildWebSite = () => {
  return {
    "@type": "WebSite",
    "name": "QuizForge",
    "alternateName": "QuizForge - AI Quiz Generator",
    "url": "https://quizforge.in",
    "description": "Free AI quiz generator for students. Create practice quizzes from PDFs instantly."
  };
};

export const buildSoftwareApplication = () => {
  return {
    "@type": "WebApplication",
    "name": "QuizForge",
    "url": "https://quizforge.in",
    "description": "Free AI-powered MCQ & mock test generator that creates practice tests from PDFs and study notes. Perfect for GATE, JEE, NEET, and UPSC exam preparation.",
    "applicationCategory": "EducationalApplication",
    "operatingSystem": "All modern operating systems (Windows, macOS, Linux, iOS, Android)",
    "browserRequirements": "Requires JavaScript. Requires HTML5.",
    "softwareVersion": "1.0.0",
    "featureList": [
      "AI MCQ Generation from PDF",
      "JEE, NEET, UPSC & GATE Mock Tests",
      "Instant step-by-step AI Explanations",
      "Student Performance Analytics",
      "Difficulty Level Customization"
    ]
  };
};

export const buildCourse = (name: string, description: string, url: string) => {
  return {
    "@type": "Course",
    "name": name,
    "description": description,
    "url": url,
    "provider": {
      "@type": "Organization",
      "name": "QuizForge",
      "sameAs": "https://quizforge.in"
    },
    "hasCourseInstance": {
      "@type": "CourseInstance",
      "courseMode": "Online",
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "INR",
        "category": "Free"
      }
    }
  };
};

export const buildQuiz = (name: string, description: string, url: string) => {
  return {
    "@type": "Quiz",
    "name": name,
    "description": description,
    "url": url,
    "about": {
      "@type": "Thing",
      "name": name
    },
    "learningResourceType": "Practice Test",
    "educationalLevel": "Intermediate",
    "assesses": name
  };
};

export const buildOrganization = () => {
  return {
    "@type": "Organization",
    "name": "QuizForge",
    "alternateName": ["Quiz Forge", "QuizForge App", "QuizForge India"],
    "url": "https://quizforge.in",
    "logo": "https://quizforge.in/quizforge-logo.svg",
    "description": "QuizForge is a free AI-powered MCQ & mock test generator that transforms PDFs and study materials into interactive practice quizzes for effective exam preparation.",
    "foundingDate": "2026",
    "contactPoint": {
      "@type": "ContactPoint",
      "contactType": "customer support",
      "url": "https://quizforge.in/support",
      "availableLanguage": ["English", "Hindi"]
    }
  };
};
