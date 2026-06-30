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
  "upsc-quiz": {
    slug: "upsc-quiz",
    title: "UPSC Quiz & Prelims practice MCQs Online | QuizForge",
    description: "Prepare for UPSC Civil Services Prelims with free online practice quizzes. Test your skills on History, Geography, Polity, Economics, and Current Affairs with AI explanations.",
    h1: "UPSC Civil Services Prelims Practice Hub",
    h2: "Boost Your IAS Prep with Topic-Wise Practice MCQs",
    keywords: ["UPSC Quiz", "UPSC Mock Test", "UPSC MCQs", "IAS Preparation", "Civil Services Quiz"],
    lsiKeywords: ["current affairs practice", "GS Paper 1 mock test", "UPSC syllabus quiz", "IAS online test free", "active recall UPSC"],
    faqs: [
      {
        question: "How can QuizForge help in my UPSC preparation?",
        answer: "QuizForge uses AI to generate target quizzes from specific UPSC syllabus topics or your own PDF study notes. It provides instant explanations for every MCQ, making it excellent for active recall and rectifying mistakes."
      },
      {
        question: "Does this include Current Affairs MCQs?",
        answer: "Yes! QuizForge features daily current affairs quizzes covering national news, international affairs, government schemes, and PIB releases."
      },
      {
        question: "Can I upload my own UPSC coaching notes to generate quizzes?",
        answer: "Absolutely. You can upload any PDF or coaching booklet in the Dashboard, and our AI will automatically parse it to generate exam-ready practice MCQs."
      }
    ],
    internalLinks: [
      { anchor: "Attempt Current Affairs Quizzes", path: "/current-affairs-quiz" },
      { anchor: "Practice History MCQs", path: "/history-quiz" },
      { anchor: "Test Geography Knowledge", path: "/geography-quiz" }
    ],
    externalLinks: [
      { anchor: "Official UPSC Website", url: "https://upsc.gov.in" },
      { anchor: "UPSC Syllabus Guide on BYJUS", url: "https://byjus.com/free-ias-prep/upsc-syllabus/" }
    ],
    suggestedImage: {
      src: "https://quizforge.in/assets/images/upsc-quiz-prep.webp",
      alt: "UPSC Exam Study Desk with Practice Books and QuizForge App",
      title: "UPSC Preparation Active Recall Dashboard"
    },
    ctaText: "Generate Free UPSC Quiz Now",
    outline: [
      "Why Active Recall is Essential for UPSC Prelims",
      "Overview of UPSC General Studies (GS) Quiz Subjects",
      "How to Utilize AI to Master UPSC Mock Questions",
      "Tips for Analyzing Explanations and Tracking Weak Topics"
    ],
    contentBody: `
      <p>The UPSC Civil Services Examination (CSE) is one of the most competitive exams in India. Success in the Preliminary stage requires not just passive reading, but rigorous testing of knowledge through MCQs. QuizForge provides a streamlined platform to practice topic-wise and chapter-wise tests.</p>
      <h3>Core UPSC Syllabus Topics Covered</h3>
      <ul>
        <li><strong>Indian Polity & Governance:</strong> Practice questions on the Constitution, fundamental rights, parliament, and local governance.</li>
        <li><strong>Geography:</strong> Physical, social, and economic geography of India and the world.</li>
        <li><strong>History & Culture:</strong> Ancient, medieval, modern Indian history, and the Indian National Movement.</li>
        <li><strong>Economy:</strong> Economic development, national income, fiscal policy, inflation, and banking reforms.</li>
        <li><strong>Environment & Ecology:</strong> Biodiversity, climate change, and environmental protection guidelines.</li>
      </ul>
      <h3>Mastering the Art of Elimination</h3>
      <p>UPSC questions are famous for close options and statement-based questions. By practicing on QuizForge, you learn how to identify qualifiers, eliminate wrong alternatives, and boost your scoring accuracy under pressure.</p>
    `
  },
  "gate-quiz": {
    slug: "gate-quiz",
    title: "GATE CSE MCQ Online Test & Practice Quizzes | QuizForge",
    description: "Prepare for GATE Computer Science with free mock tests and quizzes. Practice chapter-wise MCQs for DBMS, Operating Systems, Data Structures, and Algorithms.",
    h1: "GATE Computer Science Practice Hub",
    h2: "Subject-Wise and Chapter-Wise GATE CSE Practice MCQs",
    keywords: ["GATE Quiz", "GATE Practice Questions", "Engineering MCQs", "GATE CSE Prep"],
    lsiKeywords: ["compiler design practice", "computer networks GATE questions", "DBMS normalization quiz", "GATE syllabus online tests"],
    faqs: [
      {
        question: "Are these quizzes relevant for GATE CSE?",
        answer: "Yes, our database includes standard questions aligning with the GATE Computer Science syllabus, covering technical logic and computational exercises."
      },
      {
        question: "Can I generate numerical answer type (NAT) questions?",
        answer: "QuizForge generates MCQs and MSQs (Multiple Select Questions). We are expanding our AI models to support NAT evaluation fields."
      }
    ],
    internalLinks: [
      { anchor: "Practice Python Programming", path: "/python-quiz" },
      { anchor: "Test Operating Systems Skills", path: "/os-quiz" },
      { anchor: "Learn Data Structures & Algorithms", path: "/data-structures-quiz" }
    ],
    externalLinks: [
      { anchor: "IIT Gate Portal", url: "https://gate2026.iitd.ac.in" }
    ],
    suggestedImage: {
      src: "https://quizforge.in/assets/images/gate-quiz-cse.webp",
      alt: "Computer Science Student Solving Algorithms Quiz on Laptop",
      title: "GATE Computer Science Mock Test Screen"
    },
    ctaText: "Start GATE CSE Mock Quiz",
    outline: [
      "GATE CSE Syllabus Analysis & High-Yield Topics",
      "Dynamic Chapter-Wise Tests for DBMS and Operating Systems",
      "Structuring Your Revision with AI-Generated Mock Quizzes"
    ],
    contentBody: `
      <p>Success in the Graduate Aptitude Test in Engineering (GATE) demands clear concept comprehension and numeric accuracy. QuizForge assists engineering aspirants in testing key subjects interactively.</p>
      <h3>GATE Subject Categorization</h3>
      <p>Our dynamic practice database organizes tests by primary subjects, allowing you to target your weak spots:</p>
      <ul>
        <li><strong>Theoretical Computer Science:</strong> Automata theory, formal languages, and compiler design concepts.</li>
        <li><strong>Systems:</strong> Operating systems scheduling, virtual memory, filesystems, and databases.</li>
        <li><strong>Mathematics:</strong> Discrete mathematics, linear algebra, calculus, and probability distributions.</li>
      </ul>
    `
  },
  "python-quiz": {
    slug: "python-quiz",
    title: "Free Python Quiz with Answers: Practice Python MCQs | QuizForge",
    description: "Sharpen your Python programming skills with our free online MCQ quiz. Practice questions with detailed answers, covering syntax, lists, functions, and OOP.",
    h1: "Python Programming MCQ Practice Hub",
    h2: "Solve Python Practice Questions & Online Tests",
    keywords: ["Python Quiz", "Python MCQs", "Python Programming Quiz", "Learn Python Online"],
    lsiKeywords: ["python loops mcqs", "python oops questions", "python exceptions quiz", "python coding interview prep"],
    faqs: [
      {
        question: "Is this Python quiz suitable for beginners?",
        answer: "Yes, we support different difficulty levels. You can select Basic Syntax, Intermediate Data Structures, or Advanced Decorators and Generators."
      },
      {
        question: "Do the questions include code-based answers and explanations?",
        answer: "Yes, every question provides the expected console output, code analysis, and a detailed explanation of why the output is correct."
      }
    ],
    internalLinks: [
      { anchor: "Practice Java Quizzes", path: "/java-quiz" },
      { anchor: "Test JavaScript Knowledge", path: "/javascript-quiz" },
      { anchor: "Solve Coding Interview Prep", path: "/coding-interview" }
    ],
    externalLinks: [
      { anchor: "Official Python Documentation", url: "https://docs.python.org/3/" },
      { anchor: "Python Tutorial on W3Schools", url: "https://www.w3schools.com/python/" }
    ],
    suggestedImage: {
      src: "https://quizforge.in/assets/images/python-quiz-banner.webp",
      alt: "Python Code Snippet with MCQ Choices on Web Browser",
      title: "Interactive Python Programming Quiz Platform"
    },
    ctaText: "Attempt Python MCQ Quiz",
    outline: [
      "Mastering Python Syntax & Execution Order",
      "Object-Oriented Programming (OOP) in Python Practice",
      "Preparing for Tech Interviews with Python Quizzes"
    ],
    contentBody: `
      <p>Python is the most versatile programming language today, powering web development, automation, and AI. QuizForge provides topic-wise practice tests covering basic to advanced topics.</p>
      <h3>Core Python Topics to Master</h3>
      <ul>
        <li><strong>Variables and Dynamic Typing:</strong> Understand references, mutability vs immutability, and naming rules.</li>
        <li><strong>Built-in Data Structures:</strong> Practice list comprehensions, dictionary methods, tuple unpacking, and set theory.</li>
        <li><strong>Object-Oriented Programming (OOP):</strong> Practice inheritance, polymorphism, encapsulation, and magic methods like <code>__init__</code> and <code>__str__</code>.</li>
        <li><strong>Exception Handling:</strong> Review <code>try-except-finally</code> blocks and custom exception generation.</li>
      </ul>
    `
  },
  "sql-quiz": {
    slug: "sql-quiz",
    title: "SQL & Relational Database MCQ Quiz with Explanations | QuizForge",
    description: "Practice SQL multiple choice questions for interviews and college exams. Tests cover joins, subqueries, normalization, and views with solutions.",
    h1: "SQL & Relational Database Practice Hub",
    h2: "Test Your Database Skills with Online SQL MCQs",
    keywords: ["SQL Quiz", "MySQL Quiz", "PostgreSQL Quiz", "DBMS Quiz"],
    lsiKeywords: ["sql join questions", "database normalization mcqs", "sql aggregation tests", "sql interview preparation"],
    faqs: [
      {
        question: "What databases are covered in this SQL practice test?",
        answer: "The questions focus on ANSI SQL standard syntax, which applies to MySQL, PostgreSQL, MS SQL Server, Oracle, and SQLite."
      },
      {
        question: "Are database administration questions included?",
        answer: "Yes, you can choose to include DDL (Data Definition), DML (Data Manipulation), and DCL (Data Control) questions, plus indexing and query optimization concepts."
      }
    ],
    internalLinks: [
      { anchor: "Practice MongoDB Quizzes", path: "/mongodb-quiz" },
      { anchor: "Test DBMS Core Concepts", path: "/dbms-quiz" }
    ],
    externalLinks: [
      { anchor: "SQL Standard Documentation", url: "https://www.iso.org/standard/63555.html" }
    ],
    suggestedImage: {
      src: "https://quizforge.in/assets/images/sql-quiz.webp",
      alt: "Database Schema diagram with SQL query editor mockup",
      title: "SQL Joins and Relational Database Quiz"
    },
    ctaText: "Start SQL MCQ Practice",
    outline: [
      "SQL Joins and Set Operations Demystified",
      "Database Normalization and Keys (1NF, 2NF, 3NF, BCNF)",
      "Index Types, Query Optimization, and Execution Plans"
    ],
    contentBody: `
      <p>Data is the currency of modern businesses. Writing correct SQL queries is an essential skill for software developers, data analysts, and system administrators. QuizForge provides a comprehensive testing environment for SQL concepts.</p>
      <h3>SQL Topics In-Focus</h3>
      <p>Optimize your database concepts by practicing specific modules:</p>
      <ul>
        <li><strong>Joins:</strong> INNER JOIN, LEFT OUTER JOIN, RIGHT OUTER JOIN, FULL OUTER JOIN, and SELF JOIN scenarios.</li>
        <li><strong>Aggregations:</strong> Utilizing GROUP BY, HAVING, SUM, AVG, COUNT, and standard analytical window functions.</li>
        <li><strong>Subqueries:</strong> Correlated vs uncorrelated subqueries, and EXISTS vs IN operators.</li>
      </ul>
    `
  },
  "system-design": {
    slug: "system-design",
    title: "System Design MCQ Quiz & Tech Interview Preparation | QuizForge",
    description: "Master system design interview questions. Practice MCQs on load balancers, caching, CDN, database sharding, microservices, and system scalability.",
    h1: "System Design Tech Practice Hub",
    h2: "Assess Your Scalability and System Architecture Knowledge",
    keywords: ["System Design Quiz", "Coding Interview Questions", "Technical Interview Prep", "System Architecture MCQs"],
    lsiKeywords: ["database sharding quiz", "load balancing test", "caching strategy interview questions", "microservices vs monolith"],
    faqs: [
      {
        question: "Is this system design quiz helpful for senior roles?",
        answer: "Yes! The questions cover trade-offs between SQL and NoSQL, CAP theorem, caching strategies (Write-through, Write-back), and message brokers, which are vital for mid-to-senior software engineering interviews."
      },
      {
        question: "Does it cover both High-Level Design (HLD) and Low-Level Design (LLD)?",
        answer: "Yes, the test is categorized into architectural scalability (HLD) and design patterns/object-oriented programming structures (LLD)."
      }
    ],
    internalLinks: [
      { anchor: "Practice Coding Interviews", path: "/coding-interview" },
      { anchor: "Test Software Engineering Principles", path: "/software-engineering-quiz" }
    ],
    externalLinks: [
      { anchor: "System Design Primer on GitHub", url: "https://github.com/donnemartin/system-design-primer" }
    ],
    suggestedImage: {
      src: "https://quizforge.in/assets/images/system-design.webp",
      alt: "System Architecture diagram with microservices, cache, and database nodes",
      title: "System Design and Scalability Interview Mockup"
    },
    ctaText: "Test System Design Skills",
    outline: [
      "Understanding CAP Theorem and Database Tradeoffs",
      "Caching Strategies and Load Balancing Algorithms",
      "Designing for Scale: Sharding, CDN, and Event-Driven Architectures"
    ],
    contentBody: `
      <p>System Design interviews are crucial for hiring software architects and senior engineers. These assessments evaluate your ability to architect scalable, reliable, and maintainable systems under constraints.</p>
      <h3>Topics Covered in System Design Quizzes</h3>
      <ul>
        <li><strong>Scalability:</strong> Horizontal vs vertical scaling, load balancers (Round Robin, Least Connections), and rate limiters.</li>
        <li><strong>Caching:</strong> Redis/Memcached integration, cache eviction policies (LRU, LFU), and CDN routing.</li>
        <li><strong>Databases:</strong> Sharding, replication models, consistency indexes, and SQL vs NoSQL select guidelines.</li>
        <li><strong>Communication:</strong> REST, gRPC, WebSockets, and Message Queues (Kafka, RabbitMQ).</li>
      </ul>
    `
  }
};

// Programmatic Generator to populate all remaining 50+ landing pages dynamically
const remainingLandingPagesSlugs = [
  "jee-quiz", "neet-quiz", "ssc-quiz", "cat-quiz", "banking-quiz", "current-affairs-quiz",
  "java-quiz", "javascript-quiz", "react-quiz", "nodejs-quiz", "mysql-quiz", "postgresql-quiz",
  "mongodb-quiz", "html-quiz", "css-quiz", "bootstrap-quiz", "c-programming-quiz", "cpp-quiz",
  "data-structures-quiz", "algorithms-quiz", "oops-quiz", "dbms-quiz", "os-quiz",
  "computer-networks-quiz", "software-engineering-quiz", "compiler-design-quiz",
  "cloud-computing-quiz", "cyber-security-quiz", "artificial-intelligence-quiz",
  "machine-learning-quiz", "deep-learning-quiz", "generative-ai-quiz", "llm-quiz",
  "prompt-engineering-quiz", "data-science-quiz", "statistics-quiz", "probability-quiz",
  "aptitude-quiz", "reasoning-quiz", "interview-questions", "coding-interview",
  "hr-interview", "general-knowledge-quiz", "history-quiz", "geography-quiz",
  "economics-quiz", "political-science-quiz", "physics-quiz", "chemistry-quiz",
  "biology-quiz", "mathematics-quiz", "english-quiz"
];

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
      contentBody: `
        <p>Mastering ${subject} is highly beneficial for academic exams, developer roles, and competitive entrance interviews. QuizForge enables systematic, chapter-wise learning through active testing.</p>
        <h3>Why Practice ${subject} on QuizForge?</h3>
        <ul>
          <li><strong>AI Explanations:</strong> Instant step-by-step solutions that clarify underlying principles.</li>
          <li><strong>Custom Difficulty:</strong> Select beginner, intermediate, or expert questions tailored to your prep level.</li>
          <li><strong>Time Trial Mode:</strong> Practice pacing yourself under simulated exam countdown settings.</li>
        </ul>
      `
    };
  }
});
