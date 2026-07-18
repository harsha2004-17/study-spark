import fs from "fs";
import pathUtil from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = pathUtil.dirname(__filename);

const domain = "https://quizforge.in";
const defaultDate = "2026-06-30";

// Load JSON data files
const landingPagesJson = JSON.parse(fs.readFileSync(pathUtil.join(__dirname, "../src/data/landingPages.json"), "utf8"));
const blogPostsJson = JSON.parse(fs.readFileSync(pathUtil.join(__dirname, "../src/data/blogPosts.json"), "utf8"));

// Helper to construct sitemap XML content
function buildSitemapXml(urls) {
  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n`;
  xml += `        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n`;

  urls.forEach(item => {
    xml += `  <url>\n`;
    xml += `    <loc>${domain}/${item.loc.replace(/\/$/, "")}</loc>\n`;
    xml += `    <lastmod>${item.lastmod || defaultDate}</lastmod>\n`;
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
  console.log("Starting production-grade sitemap compilation...");

  // 1. Generate sitemap-static.xml
  const staticUrls = [
    { loc: "", changefreq: "daily", priority: "1.0", lastmod: defaultDate },
    { loc: "about", changefreq: "monthly", priority: "0.7", lastmod: defaultDate },
    { loc: "features", changefreq: "monthly", priority: "0.8", lastmod: defaultDate },
    { loc: "faq", changefreq: "weekly", priority: "0.7", lastmod: defaultDate },
    { loc: "support", changefreq: "monthly", priority: "0.4", lastmod: defaultDate },
    { loc: "feedback", changefreq: "monthly", priority: "0.5", lastmod: defaultDate },
    { loc: "privacy", changefreq: "monthly", priority: "0.3", lastmod: defaultDate },
    { loc: "terms", changefreq: "monthly", priority: "0.3", lastmod: defaultDate }
  ];
  fs.writeFileSync(pathUtil.join(__dirname, "../public/sitemap-static.xml"), buildSitemapXml(staticUrls));
  console.log("Created sitemap-static.xml");

  // 2. Generate sitemap-practice.xml (Practice index paths)
  const practiceUrls = [
    { loc: "gate-quizzes", changefreq: "weekly", priority: "0.8", lastmod: defaultDate },
    { loc: "jee-quizzes", changefreq: "weekly", priority: "0.8", lastmod: defaultDate },
    { loc: "neet-quizzes", changefreq: "weekly", priority: "0.8", lastmod: defaultDate },
    { loc: "upsc-quizzes", changefreq: "weekly", priority: "0.8", lastmod: defaultDate },
    { loc: "topic-practice", changefreq: "weekly", priority: "0.8", lastmod: defaultDate }
  ];
  fs.writeFileSync(pathUtil.join(__dirname, "../public/sitemap-practice.xml"), buildSitemapXml(practiceUrls));
  console.log("Created sitemap-practice.xml");

  // 3. Generate sitemap-exams.xml (Landing pages)
  const landingSlugs = [
    ...Object.keys(landingPagesJson.manualPages),
    ...landingPagesJson.remainingSlugs
  ];
  
  const examUrls = landingSlugs.map(slug => {
    const isManual = !!landingPagesJson.manualPages[slug];
    const item = landingPagesJson.manualPages[slug];
    return {
      loc: slug,
      changefreq: "weekly",
      priority: "0.9",
      lastmod: defaultDate,
      image: {
        loc: isManual && item.suggestedImage ? item.suggestedImage.src : `${domain}/assets/images/topics/${slug}.webp`,
        title: isManual ? item.title : `${slug.replace("-", " ")} Online Practice Test`
      }
    };
  });
  fs.writeFileSync(pathUtil.join(__dirname, "../public/sitemap-exams.xml"), buildSitemapXml(examUrls));
  console.log("Created sitemap-exams.xml");

  // 4. Generate sitemap-blog.xml (Blog posts)
  const blogUrls = [
    { loc: "blog", changefreq: "daily", priority: "0.8", lastmod: defaultDate }
  ];

  // Manual Blog Posts
  Object.keys(blogPostsJson.manualPosts).forEach(slug => {
    const post = blogPostsJson.manualPosts[slug];
    blogUrls.push({
      loc: `blog/${slug}`,
      changefreq: "weekly",
      priority: "0.8",
      lastmod: post.updatedDate || post.publishedDate,
      image: post.featuredImage ? {
        loc: post.featuredImage.src,
        title: post.featuredImage.alt
      } : undefined
    });
  });

  // Programmatic Exam Notification Guides
  blogPostsJson.programmaticExams.forEach(exam => {
    const slug = exam.slugPrefix;
    blogUrls.push({
      loc: `blog/${slug}`,
      changefreq: "weekly",
      priority: "0.8",
      lastmod: "2026-06-30",
      image: {
        loc: `${domain}/assets/images/blog/${slug}.webp`,
        title: `${exam.examName} Preparation Guide`
      }
    });
  });
  fs.writeFileSync(pathUtil.join(__dirname, "../public/sitemap-blog.xml"), buildSitemapXml(blogUrls));
  console.log("Created sitemap-blog.xml");

  // 5. Generate sitemap-categories.xml (Blog categories)
  const categoryUrls = blogPostsJson.blogCategories.map(cat => ({
    loc: `blog/category/${cat.slug}`,
    changefreq: "weekly",
    priority: "0.8",
    lastmod: defaultDate
  }));
  fs.writeFileSync(pathUtil.join(__dirname, "../public/sitemap-categories.xml"), buildSitemapXml(categoryUrls));
  console.log("Created sitemap-categories.xml");

  // 6. Generate sitemap-images.xml (Images for logo, blogs, exams)
  const imageUrls = [];
  
  // Logo
  imageUrls.push({
    loc: "",
    changefreq: "monthly",
    priority: "0.5",
    lastmod: defaultDate,
    image: {
      loc: `${domain}/quizforge-logo.svg`,
      title: "QuizForge Brand Logo"
    }
  });

  // Landing page topic images
  examUrls.forEach(url => {
    if (url.image) {
      imageUrls.push({
        loc: url.loc,
        changefreq: "weekly",
        priority: "0.5",
        lastmod: defaultDate,
        image: url.image
      });
    }
  });

  // Blog images
  blogUrls.forEach(url => {
    if (url.loc !== "blog" && url.image) {
      imageUrls.push({
        loc: url.loc,
        changefreq: "weekly",
        priority: "0.5",
        lastmod: url.lastmod,
        image: url.image
      });
    }
  });
  fs.writeFileSync(pathUtil.join(__dirname, "../public/sitemap-images.xml"), buildSitemapXml(imageUrls));
  console.log("Created sitemap-images.xml");

  // 7. Generate root sitemap.xml index
  let indexXml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  indexXml += `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
  
  const subSitemaps = [
    "sitemap-static.xml",
    "sitemap-practice.xml",
    "sitemap-exams.xml",
    "sitemap-blog.xml",
    "sitemap-categories.xml",
    "sitemap-images.xml"
  ];

  subSitemaps.forEach(sitemap => {
    indexXml += `  <sitemap>\n`;
    indexXml += `    <loc>${domain}/${sitemap}</loc>\n`;
    indexXml += `    <lastmod>${defaultDate}</lastmod>\n`;
    indexXml += `  </sitemap>\n`;
  });

  indexXml += `</sitemapindex>\n`;
  fs.writeFileSync(pathUtil.join(__dirname, "../public/sitemap.xml"), indexXml);
  console.log("Created root sitemap.xml index");

  // 8. Generate feed.xml (RSS Feed)
  let rssXml = `<?xml version="2.0" encoding="UTF-8" ?>\n`;
  rssXml += `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n`;
  rssXml += `  <channel>\n`;
  rssXml += `    <title>QuizForge Educational Blog</title>\n`;
  rssXml += `    <link>${domain}/blog</link>\n`;
  rssXml += `    <description>Study notes, mock tests, syllabus timelines, and preparation guides for competitive and programming exams.</description>\n`;
  rssXml += `    <language>en-in</language>\n`;
  rssXml += `    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>\n`;
  rssXml += `    <atom:link href="${domain}/feed.xml" rel="self" type="application/rss+xml" />\n`;

  // Manual Articles
  Object.keys(blogPostsJson.manualPosts).forEach(slug => {
    const post = blogPostsJson.manualPosts[slug];
    const pubDate = new Date(post.publishedDate).toUTCString();
    rssXml += `    <item>\n`;
    rssXml += `      <title>${post.title}</title>\n`;
    rssXml += `      <link>${domain}/blog/${slug}</link>\n`;
    rssXml += `      <guid>${domain}/blog/${slug}</guid>\n`;
    rssXml += `      <pubDate>${pubDate}</pubDate>\n`;
    rssXml += `      <description>${post.metaDescription}</description>\n`;
    rssXml += `    </item>\n`;
  });

  // Programmatic Articles
  blogPostsJson.programmaticExams.forEach(exam => {
    const slug = exam.slugPrefix;
    const pubDate = new Date("2026-06-20").toUTCString();
    rssXml += `    <item>\n`;
    rssXml += `      <title>${exam.examName} Complete Guide</title>\n`;
    rssXml += `      <link>${domain}/blog/${slug}</link>\n`;
    rssXml += `      <guid>${domain}/blog/${slug}</guid>\n`;
    rssXml += `      <pubDate>${pubDate}</pubDate>\n`;
    rssXml += `      <description>Syllabus guide, notification timelines, eligibility rules, and custom practice mock tests for ${exam.examName}.</description>\n`;
    rssXml += `    </item>\n`;
  });

  rssXml += `  </channel>\n`;
  rssXml += `</rss>\n`;
  fs.writeFileSync(pathUtil.join(__dirname, "../public/feed.xml"), rssXml);
  console.log("Created public/feed.xml (RSS Feed)");
  console.log("Sitemap and RSS generation completed successfully!");
}

generate();
