export interface RouteExperience {
  chatbot: boolean;
  feedback: boolean;
}

export const getRouteExperience = (pathname: string): RouteExperience => {
  // 1. Exclude authentication routes completely
  if (pathname.startsWith("/auth")) {
    return {
      chatbot: false,
      feedback: false,
    };
  }

  // 2. Public landing page
  if (pathname === "/") {
    return {
      chatbot: true,
      feedback: false,
    };
  }

  // 3. Dedicated Feedback Page (Public, no popup triggers)
  if (pathname === "/feedback") {
    return {
      chatbot: true,
      feedback: false,
    };
  }

  // 3. Eligible application pages for feedback
  const eligibleFeedbackRoutes = [
    "/dashboard",
    "/upload",
    "/quizzes",
    "/support",
    "/gate-quizzes",
    "/jee-quizzes",
    "/neet-quizzes",
    "/upsc-quizzes",
    "/topic-practice",
    "/blog",
  ];

  if (eligibleFeedbackRoutes.includes(pathname)) {
    return {
      chatbot: true,
      feedback: true,
    };
  }

  // Dynamic application sub-routes eligible for feedback
  if (
    pathname.startsWith("/document/") ||
    pathname.startsWith("/quiz/") ||
    pathname.startsWith("/blog/")
  ) {
    return {
      chatbot: true,
      feedback: true,
    };
  }

  // 4. Default fallback (e.g., non-existent / 404 pages)
  return {
    chatbot: true,
    feedback: false,
  };
};
