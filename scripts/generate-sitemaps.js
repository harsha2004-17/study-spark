import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

// 3. Simulated Programmatic Quizzes (Scalable up to 100,000+ entries)
const sampleProgrammaticQuizzes = [
  "python-arrays", "python-functions", "python-loops", "python-oops", "python-exceptions",
  "react-hooks", "react-router", "sql-joins", "sql-views", "dbms-normalization", 
  "os-process", "computer-networking", "machine-learning", "data-science"
];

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
    
    // Add image nodes for relevant landing pages to optimize image search crawls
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
  const mainXml = buildSitemapXml(mainUrls);
  fs.writeFileSync(path.join(__dirname, "../public/sitemap-main.xml"), mainXml);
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
  const examXml = buildSitemapXml(examUrls);
  fs.writeFileSync(path.join(__dirname, "../public/sitemap-exams.xml"), examXml);
  console.log("Created sitemap-exams.xml");

  // Generate sitemap-programmatic-1.xml
  const programmaticUrls = sampleProgrammaticQuizzes.map(quizSlug => ({
    loc: `quiz/${quizSlug}`,
    changefreq: "weekly",
    priority: "0.8"
  }));
  const progXml = buildSitemapXml(programmaticUrls);
  fs.writeFileSync(path.join(__dirname, "../public/sitemap-programmatic-1.xml"), progXml);
  console.log("Created sitemap-programmatic-1.xml");

  // Generate root sitemap.xml index pointing to individual segments
  let indexXml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  indexXml += `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
  
  const sitemaps = [
    "sitemap-main.xml",
    "sitemap-exams.xml",
    "sitemap-programmatic-1.xml"
  ];

  sitemaps.forEach(sitemap => {
    indexXml += `  <sitemap>\n`;
    indexXml += `    <loc>${domain}/${sitemap}</loc>\n`;
    indexXml += `    <lastmod>${currentDate}</lastmod>\n`;
    indexXml += `  </sitemap>\n`;
  });

  indexXml += `</sitemapindex>\n`;
  fs.writeFileSync(path.join(__dirname, "../public/sitemap.xml"), indexXml);
  console.log("Created root sitemap.xml index");
  console.log("Sitemap generation completed successfully!");
}

generate();
