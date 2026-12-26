export interface RouteExperience {
  feedback: boolean;
}

export const getRouteExperience = (pathname: string): RouteExperience => {
  if (pathname.startsWith("/auth") || pathname.startsWith("/admin")) {
    return { feedback: false };
  }

  if (pathname === "/" || pathname === "/feedback" || pathname.startsWith("/share/")) {
    return { feedback: false };
  }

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
    "/analytics",
    "/blog",
  ];

  if (eligibleFeedbackRoutes.includes(pathname)) {
    return { feedback: true };
  }

  if (
    pathname.startsWith("/document/") ||
    pathname.startsWith("/quiz/") ||
    pathname.startsWith("/blog/") ||
    pathname.startsWith("/analytics/")
  ) {
    return { feedback: true };
  }

  return { feedback: false };
};
