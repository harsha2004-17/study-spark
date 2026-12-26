export interface LandingPageData {
  slug: string;
  title: string;
  description: string;
  h1: string;
  h2: string;
  keywords: string[];
  lsiKeywords: string[];
  faqs: { question: string; answer: string }[];
  internalLinks: { anchor: string; path: string }[];
  externalLinks: { anchor: string; url: string }[];
  suggestedImage: { src: string; alt: string; title: string };
  ctaText: string;
  outline: string[];
  contentBody: string;
}

import landingPagesJson from "./landingPages.json";

export interface LandingPageData {
  slug: string;
  title: string;
  description: string;
  h1: string;
  h2: string;
  keywords: string[];
  lsiKeywords: string[];
  faqs: { question: string; answer: string }[];
  internalLinks: { anchor: string; path: string }[];
  externalLinks: { anchor: string; url: string }[];
  suggestedImage: { src: string; alt: string; title: string };
  ctaText: string;
  outline: string[];
  contentBody: string;
}

export const landingPagesRegistry: Record<string, LandingPageData> = {
  ...(landingPagesJson.manualPages as unknown as Record<string, LandingPageData>)
};

const remainingLandingPagesSlugs = landingPagesJson.remainingSlugs;

function cleanTitle(slug: string): string {
  return slug
    .split("-")
    .map(word => {
      if (word === "quiz" || word === "quizzes") return "Quiz";
      if (word === "oops") return "OOPs";
      if (word === "dbms") return "DBMS";
      if (word === "os") return "Operating System";
      if (word === "cpp") return "C++";
      if (word === "llm") return "LLM";
      if (word === "ai") return "AI";
      if (word === "hr") return "HR";
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

remainingLandingPagesSlugs.forEach(slug => {
  if (!landingPagesRegistry[slug]) {
    const rawTitle = cleanTitle(slug);
    const subject = rawTitle.replace(" Quiz", "");
    
    landingPagesRegistry[slug] = {
      slug: slug,
      title: `${subject} Quiz: Online Practice Questions & MCQs | QuizForge`,
      description: `Test your skills in ${subject}. Take our free online practice quiz, answer detailed multiple choice questions (MCQs), and learn with AI explanations.`,
      h1: `${subject} Practice Quiz Hub`,
      h2: `Assess Your ${subject} Knowledge with Online MCQs`,
      keywords: [`${subject} Quiz`, `${subject} MCQs`, `${subject} Practice Test`, `Learn ${subject}`],
      lsiKeywords: [`${slug} online`, `${subject} interview questions`, `${subject} exam preparation`, `free ${subject} mock test`],
      faqs: [
        {
          question: `What topics are covered in the ${subject} quiz?`,
          answer: `The quiz covers foundational to advanced concepts in ${subject}, including practical problem-solving, syntax rules, and conceptual theories depending on your custom selection.`
        },
        {
          question: `Can I generate unlimited dynamic quizzes for ${subject}?`,
          answer: `Yes! By using the QuizForge AI generator, you can type in any specific sub-topic or syllabus concept within ${subject} to generate a brand new set of practice questions.`
        }
      ],
      internalLinks: [
        { anchor: "Back to Home", path: "/" },
        { anchor: "Practice Core Coding Quizzes", path: "/python-quiz" },
        { anchor: "Prepare for System Design Interviews", path: "/system-design" }
      ],
      externalLinks: [
        { anchor: `Search ${subject} reference documentation`, url: `https://www.google.com/search?q=${encodeURIComponent(subject + " reference documentation")}` }
      ],
      suggestedImage: {
        src: `https://quizforge.in/assets/images/topics/${slug}.webp`,
        alt: `${subject} conceptual quiz setup for active learning`,
        title: `${subject} Online Test Dashboard`
      },
      ctaText: `Attempt Free ${subject} Quiz`,
      outline: [
        `Key Concepts in ${subject} Study Syllabus`,
        `Effective MCQ Practice Guidelines for ${subject}`,
        `Utilizing AI Explanations to Retain Technical Details`
      ],
      contentBody: `<p>Mastering ${subject} is highly beneficial for academic exams, developer roles, and competitive entrance interviews. QuizForge enables systematic, chapter-wise learning through active testing.</p><h3>Why Practice ${subject} on QuizForge?</h3><ul><li><strong>AI Explanations:</strong> Instant step-by-step solutions that clarify underlying principles.</li><li><strong>Custom Difficulty:</strong> Select beginner, intermediate, or expert questions tailored to your prep level.</li><li><strong>Time Trial Mode:</strong> Practice pacing yourself under simulated exam countdown settings.</li></ul>`
    };
  }
});

