import fs from "fs";
import pathUtil from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = pathUtil.dirname(__filename);

const domain = "https://quizforge.in";
const currentDate = new Date().toISOString().split("T")[0];

// 1. Static Core Pages
const mainPages = [
  { loc: "", changefreq: "weekly", priority: "1.0" },
  { loc: "auth", changefreq: "monthly", priority: "0.8" },
  { loc: "dashboard", changefreq: "weekly", priority: "0.7" },
  { loc: "upload", changefreq: "monthly", priority: "0.7" },
  { loc: "quizzes", changefreq: "daily", priority: "0.8" },
  { loc: "support", changefreq: "monthly", priority: "0.6" }
];

// 2. 50+ Educational/Exam Landing Page Slugs
const landingSlugs = [
  "upsc-quiz", "gate-quiz", "jee-quiz", "neet-quiz", "ssc-quiz", "cat-quiz", "banking-quiz", 
  "current-affairs-quiz", "python-quiz", "java-quiz", "javascript-quiz", "react-quiz", 
  "nodejs-quiz", "sql-quiz", "mysql-quiz", "postgresql-quiz", "mongodb-quiz", "html-quiz", 
  "css-quiz", "bootstrap-quiz", "c-programming-quiz", "cpp-quiz", "data-structures-quiz", 
  "algorithms-quiz", "oops-quiz", "dbms-quiz", "os-quiz", "computer-networks-quiz", 
  "software-engineering-quiz", "compiler-design-quiz", "cloud-computing-quiz", 
  "cyber-security-quiz", "artificial-intelligence-quiz", "machine-learning-quiz", 
  "deep-learning-quiz", "generative-ai-quiz", "llm-quiz", "prompt-engineering-quiz", 
  "data-science-quiz", "statistics-quiz", "probability-quiz", "aptitude-quiz", 
  "reasoning-quiz", "interview-questions", "coding-interview", "system-design", 
  "hr-interview", "general-knowledge-quiz", "history-quiz", "geography-quiz", 
  "economics-quiz", "political-science-quiz", "physics-quiz", "chemistry-quiz", 
  "biology-quiz", "mathematics-quiz", "english-quiz"
];

// 3. Simulated Programmatic Quizzes
const sampleProgrammaticQuizzes = [
  "python-arrays", "python-functions", "python-loops", "python-oops", "python-exceptions",
  "react-hooks", "react-router", "sql-joins", "sql-views", "dbms-normalization", 
  "os-process", "computer-networking", "machine-learning", "data-science"
];

// 4. Blog Categories Slugs
const blogCategories = [
  "artificial-intelligence",
  "programming",
  "computer-science",
  "competitive-exams",
  "placement"
];

// 5. Dynamic Blog Post Slugs based on exams
const blogPosts = [
  "upsc-cse-2026-notification-syllabus-mock-test"
];

const programmaticExamsSlugs = [
  // Engineering Entrance
  "jee-main-2026", "jee-advanced-2026", "bitsat-2026", "viteee-2026", "srmjeee-2026",
  "comedk-uget-2026", "kcet-2026", "mht-cet-2026", "wbjee-2026", "keam-2026", 
  "ap-eamcet-2026", "ts-eamcet-2026", "cusat-cat-2026", "nest-2026", "iiser-aptitude-test-2026",
  
  // Medical
  "neet-ug-2026", "neet-pg-2026", "ini-cet-2026", "fmge-2026", "aiims-nursing-2026",
  "jipmer-nursing-2026", "gpat-2026",

  // Higher Education
  "gate-2026", "ugc-net-2026", "csir-net-2026", "iit-jam-2026",

  // UPSC
  "upsc-cse-2026", "ias-2026", "ips-2026", "ifs-2026", "nda-2026", "cds-2026",
  "capf-2026", "ies-2026", "epfo-2026", "cms-2026", "geo-scientist-2026",

  // SSC
  "ssc-cgl-2026", "ssc-chsl-2026", "ssc-mts-2026", "ssc-gd-2026", "ssc-je-2026",
  "ssc-cpo-2026", "ssc-jht-2026", "ssc-selection-post-2026",

  // Railways
  "rrb-ntpc-2026", "rrb-group-d-2026", "rrb-alp-2026", "rrb-technician-2026",
  "rrb-je-2026", "rrb-ministerial-2026", "rrb-paramedical-2026",

  // Banking
  "ibps-po-2026", "ibps-clerk-2026", "ibps-so-2026", "ibps-rrb-po-2026",
  "ibps-rrb-clerk-2026", "sbi-po-2026", "sbi-clerk-2026", "rbi-grade-b-2026",
  "rbi-assistant-2026", "nabard-grade-a-2026", "sebi-grade-a-2026", "sidbi-grade-a-2026",

  // Law
  "clat-2026", "ailet-2026", "slat-2026", "mh-cet-law-2026"
];

programmaticExamsSlugs.forEach(slug => {
  blogPosts.push(slug);
});

// Helper to construct sitemap XML content
function buildSitemapXml(urls) {
  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n`;
  xml += `        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n`;

  urls.forEach(item => {
    xml += `  <url>\n`;
    xml += `    <loc>${domain}/${item.loc}</loc>\n`;
    xml += `    <lastmod>${currentDate}</lastmod>\n`;
    xml += `    <changefreq>${item.changefreq}</changefreq>\n`;
    xml += `    <priority>${item.priority}</priority>\n`;
    
    if (item.image) {
      xml += `    <image:image>\n`;
      xml += `      <image:loc>${item.image.loc}</image:loc>\n`;
      xml += `      <image:title>${item.image.title}</image:title>\n`;
      xml += `    </image:image>\n`;
    }
    
    xml += `  </url>\n`;
  });

  xml += `</urlset>\n`;
  return xml;
}

function generate() {
  console.log("Starting sitemap compilation...");

  // Generate sitemap-main.xml
  const mainUrls = mainPages.map(page => ({
    loc: page.loc,
    changefreq: page.changefreq,
    priority: page.priority
  }));
  fs.writeFileSync(pathUtil.join(__dirname, "../public/sitemap-main.xml"), buildSitemapXml(mainUrls));
  console.log("Created sitemap-main.xml");

  // Generate sitemap-exams.xml (Landing pages with images)
  const examUrls = landingSlugs.map(slug => ({
    loc: slug,
    changefreq: "weekly",
    priority: "0.9",
    image: {
      loc: `${domain}/assets/images/topics/${slug}.webp`,
      title: `${slug.replace("-", " ")} Practice Exam Dashboard`
    }
  }));
  fs.writeFileSync(pathUtil.join(__dirname, "../public/sitemap-exams.xml"), buildSitemapXml(examUrls));
  console.log("Created sitemap-exams.xml");

  // Generate sitemap-programmatic-1.xml
  const programmaticUrls = sampleProgrammaticQuizzes.map(quizSlug => ({
    loc: `quiz/${quizSlug}`,
    changefreq: "weekly",
    priority: "0.8"
  }));
  fs.writeFileSync(pathUtil.join(__dirname, "../public/sitemap-programmatic-1.xml"), buildSitemapXml(programmaticUrls));
  console.log("Created sitemap-programmatic-1.xml");

  // Generate sitemap-blogs.xml (Blog index, categories, and articles)
  const blogUrls = [];
  
  // Blog Index
  blogUrls.push({ loc: "blog", changefreq: "daily", priority: "0.8" });

  // Blog Categories
  blogCategories.forEach(cat => {
    blogUrls.push({ loc: `blog/category/${cat}`, changefreq: "weekly", priority: "0.7" });
  });

  // Blog Articles
  blogPosts.forEach(postSlug => {
    blogUrls.push({ 
      loc: `blog/${postSlug}`, 
      changefreq: "weekly", 
      priority: "0.7",
      image: {
        loc: `${domain}/assets/images/blog/${postSlug.split("-")[0]}.webp`,
        title: `${postSlug.replace(/-/g, " ")} educational study guide`
      }
    });
  });

  fs.writeFileSync(pathUtil.join(__dirname, "../public/sitemap-blogs.xml"), buildSitemapXml(blogUrls));
  console.log("Created sitemap-blogs.xml");

  // Generate root sitemap.xml index pointing to individual segments
  let indexXml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  indexXml += `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
  
  const sitemaps = [
    "sitemap-main.xml",
    "sitemap-exams.xml",
    "sitemap-programmatic-1.xml",
    "sitemap-blogs.xml"
  ];

  sitemaps.forEach(sitemap => {
    indexXml += `  <sitemap>\n`;
    indexXml += `    <loc>${domain}/${sitemap}</loc>\n`;
    indexXml += `    <lastmod>${currentDate}</lastmod>\n`;
    indexXml += `  </sitemap>\n`;
  });

  indexXml += `</sitemapindex>\n`;
  fs.writeFileSync(pathUtil.join(__dirname, "../public/sitemap.xml"), indexXml);
  console.log("Created root sitemap.xml index");

  // Generate feed.xml (RSS Feed)
  let rssXml = `<?xml version="1.0" encoding="UTF-8" ?>\n`;
  rssXml += `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n`;
  rssXml += `  <channel>\n`;
  rssXml += `    <title>QuizForge Educational Blog</title>\n`;
  rssXml += `    <link>${domain}/blog</link>\n`;
  rssXml += `    <description>Study notes, mock tests, syllabus timelines, and preparation guides for competitive and programming exams.</description>\n`;
  rssXml += `    <language>en-in</language>\n`;
  rssXml += `    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>\n`;
  rssXml += `    <atom:link href="${domain}/feed.xml" rel="self" type="application/rss+xml" />\n`;

  blogPosts.forEach(postSlug => {
    const formattedTitle = postSlug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
    rssXml += `    <item>\n`;
    rssXml += `      <title>${formattedTitle} - Preparation Blueprint</title>\n`;
    rssXml += `      <link>${domain}/blog/${postSlug}</link>\n`;
    rssXml += `      <guid>${domain}/blog/${postSlug}</guid>\n`;
    rssXml += `      <pubDate>${new Date(currentDate).toUTCString()}</pubDate>\n`;
    rssXml += `      <description>Complete syllabus guide, registration dates, selection process, and exam-level MCQs with solutions for ${formattedTitle.replace(" 2026", "")}.</description>\n`;
    rssXml += `    </item>\n`;
  });

  rssXml += `  </channel>\n`;
  rssXml += `</rss>\n`;
  fs.writeFileSync(pathUtil.join(__dirname, "../public/feed.xml"), rssXml);
  console.log("Created public/feed.xml (RSS Feed)");
  console.log("Sitemap and RSS generation completed successfully!");
}

generate();
