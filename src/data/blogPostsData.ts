import blogPostsJson from "./blogPosts.json";

export interface BlogPost {
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  category: string;
  subcategory: string;
  tags: string[];
  author: string;
  publishedDate: string;
  updatedDate: string;
  readingTime: string;
  introduction: string;
  contentBody: string;
  faqs: { question: string; answer: string }[];
  outline: string[];
  quizId?: string;
  featuredImage: { src: string; alt: string };
  ogImage: string;
}

export const blogCategories = blogPostsJson.blogCategories;

export const blogPostsRegistry: Record<string, BlogPost> = {
  ...(blogPostsJson.manualPosts as unknown as Record<string, BlogPost>)
};

const programmaticExams = blogPostsJson.programmaticExams;

programmaticExams.forEach(exam => {
  const slug = exam.slugPrefix;
  
  blogPostsRegistry[slug] = {
    slug: slug,
    title: `${exam.examName}: Complete Guide to Notification, Syllabus, Eligibility & Quizzes`,
    metaTitle: `${exam.examName} Notification, Syllabus, Eligibility & Quizzes | QuizForge`,
    metaDescription: `Prepare for the ${exam.examName} exam. Access complete updates on notifications, syllabus, eligibility criteria, important dates, selection process, and mock tests with solutions.`,
    category: exam.category,
    subcategory: exam.sub,
    tags: [exam.examName, "Notification", "Syllabus", "Eligibility", `${exam.examName} Mock Test`],
    author: "QuizForge Educational Editorial Team",
    publishedDate: "2026-06-20",
    updatedDate: "2026-06-30",
    readingTime: "12 mins read",
    featuredImage: {
      src: `https://quizforge.in/assets/images/blog/${slug}.webp`,
      alt: `${exam.examName} preparation resource infographic mockup`
    },
    ogImage: `https://quizforge.in/assets/images/blog/${slug}-og.webp`,
    outline: [
      "Overview & Latest Updates",
      "Official Notification Details",
      "Important Exam Dates",
      "Registration & How to Apply Online",
      "Eligibility Criteria & Age Limits",
      "Exam Pattern & Selection Process",
      "Detailed Subject-wise Syllabus",
      "Preparation Strategy & Best Books",
      "Previous Year Papers & Cut Off Trends",
      "Mock Tests & MCQ Practice Questions",
      "Salary and Career Benefits",
      "Frequently Asked Questions"
    ],
    introduction: `A top score in the ${exam.examName} is highly rewarding. However, achieving it requires a strategic study timetable and rigorous active testing. This comprehensive guide covers timelines, eligibility requirements, best books, syllabus breakdowns, and sample MCQs compiled by our subject experts.`,
    faqs: [
      {
        question: `When will the official notification for ${exam.examName} release?`,
        answer: `The recruitment authority is expected to release the official advertisement and start the online registration window in late 2025 or early 2026.`
      },
      {
        question: `How can QuizForge help in my ${exam.examName} preparation?`,
        answer: `QuizForge lets you convert textbooks, PDFs, and notes into customized practice quizzes dynamically. This active recall method reinforces key formulas and facts.`
      }
    ],
    contentBody: `<h3>1. Overview & Latest Updates</h3><p>The ${exam.examName} is a highly competitive standardized test. Scoring above the baseline percentile is essential to secure a seat or job. The governing body will coordinate the exam cycle across all authorized cities.</p><h3>2. Official Notification Details</h3><p>The registration board will publish the guidelines online. The announcement will outline category relaxation, application fees, test center allocations, and overall vacancy details.</p><h3>3. Important Exam Dates</h3><p>Align your preparation calendar with these tentative dates:</p><table><thead><tr><th>Event Stage</th><th>Timelines (2026 Cycle)</th></tr></thead><tbody><tr><td><strong>Notification & Registration Start</strong></td><td>To be announced in late 2025 / early 2026.</td></tr><tr><td><strong>Application Form Deadline</strong></td><td>Approximately 20–30 days from the start of registration.</td></tr><tr><td><strong>Admit Card Release</strong></td><td>Usually 10–14 days before the exam date.</td></tr><tr><td><strong>Scheduled Exam Date</strong></td><td>To be coordinated based on official calendars.</td></tr></tbody></table><h3>4. Registration & How to Apply Online</h3><p>Aspirants must log in to the official portal, fill out required details, upload recent documents (passport photo, signature, qualifying degree), pay the registration fee online, and lock in their preferred center locations.</p><h3>5. Eligibility Criteria & Age Limits</h3><p>Eligibility requirements generally include:</p><ul><li><strong>Age limits:</strong> General category candidates must fall within the prescribed age boundaries (relaxations apply to reserved categories).</li><li><strong>Education:</strong> A bachelor's degree, 12th pass certificate, or equivalent engineering qualification depending on the specific exam guidelines.</li></ul><h3>6. Exam Pattern & Selection Process</h3><p>The evaluation typically consists of written exams, computer-based testing, and/or physical standards tests depending on category rules. Most CBT formats apply a deduction penalty (usually 0.25 or 0.33) for incorrect responses.</p><h3>7. Detailed Subject-wise Syllabus</h3><p>Syllabus segments require methodic learning of technical topics, verbal logic, quantitative aptitude, and core subject categories. Candidates should focus on high-yield chapters first.</p><h3>8. Preparation Strategy & Best Books</h3><p>Success requires shifting from passive reading to active recall testing. Supplement your prep with these essential resources: </p><ul><li>Standard Reference volumes and syllabus guides.</li><li>Chapter-wise summaries and active note-making.</li><li>Attempting full-length timed mock tests.</li></ul><h3>9. Previous Year Papers & Cut Off Trends</h3><p>Reviewing historical cutoff trends helps set realistic target scores. It is recommended to attempt past 5–10 years' solved question papers to understand question styles.</p><h3>10. Mock Tests & MCQ Practice Questions</h3><div style="background-color:#f3f4f6; padding:1.5rem; border-radius:8px; margin: 1.5rem 0;"><p><strong>Practice Question:</strong> Which study methodology provides the highest retention rate during competitive exam preparation?</p><p>A) Highlighting notes passively<br>B) Re-reading chapters repeatedly<br>C) Active recall and mock testing<br>D) Summarizing pages in booklets</p><p><strong>Correct Answer: C</strong><br><em>Explanation:</em> Active recall (retrieving information from memory) is scientifically proven to form stronger neural links compared to passive reading methods.</p></div><h3>11. Salary and Career Benefits</h3><p>Recruited candidates receive competitive salary structures under the pay commission scales, including allowances (dearness allowance, rent support, medical coverage) and opportunities for promotions.</p>`
  };
});
