import { lazy, Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { AuthProvider } from "@/hooks/useAuth";
import { AdminAuthProvider } from "@/features/admin/AdminAuthContext";
import { ThemeProvider } from "@/context/ThemeProvider";
import { FeedbackModal } from "@/features/feedback";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { hasSensitiveAuthParams, stripAuthParamsFromUrl } from "@/lib/authRedirect";

// Route-level code splitting to keep initial bundle lean
const Index = lazy(() => import("./pages/Index"));
const Auth = lazy(() => import("./pages/Auth"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Upload = lazy(() => import("./pages/Upload"));
const DocumentDetail = lazy(() => import("./pages/DocumentDetail"));
const QuizTaking = lazy(() => import("./pages/QuizTaking"));
const QuizList = lazy(() => import("./pages/QuizList"));
const Review = lazy(() => import("./pages/Review"));
const Analytics = lazy(() => import("./pages/Analytics"));
const AttemptDetail = lazy(() => import("./pages/AttemptDetail"));
const SharedQuizLanding = lazy(() => import("./pages/SharedQuizLanding"));
const AdminOverview = lazy(() => import("./pages/admin/AdminOverview"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminQuizzes = lazy(() => import("./pages/admin/AdminQuizzes"));
const AdminAttempts = lazy(() => import("./pages/admin/AdminAttempts"));
const AdminQuestions = lazy(() => import("./pages/admin/AdminQuestions"));
const AdminAiUsage = lazy(() => import("./pages/admin/AdminAiUsage"));
const AdminShares = lazy(() => import("./pages/admin/AdminShares"));
const AdminActivity = lazy(() => import("./pages/admin/AdminActivity"));
const AdminSystem = lazy(() => import("./pages/admin/AdminSystem"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const Settings = lazy(() => import("./pages/Settings"));
const Support = lazy(() => import("./pages/Support"));
const Feedback = lazy(() => import("./pages/Feedback"));
const GatePracticeQuizzes = lazy(() => import("./pages/GatePracticeQuizzes"));
const JeePracticeQuizzes = lazy(() => import("./pages/JeePracticeQuizzes"));
const NeetPracticeQuizzes = lazy(() => import("./pages/NeetPracticeQuizzes"));
const UpscPracticeQuizzes = lazy(() => import("./pages/UpscPracticeQuizzes"));
const TopicPractice = lazy(() => import("./pages/TopicPractice"));
const QuizLandingPage = lazy(() => import("./pages/QuizLandingPage"));
const BlogIndex = lazy(() => import("./pages/BlogIndex"));
const BlogCategory = lazy(() => import("./pages/BlogCategory"));
const BlogPostDetail = lazy(() => import("./pages/BlogPostDetail"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

const OAuthUrlGuard = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.pathname === "/auth/callback") return;
    if (hasSensitiveAuthParams(`${location.search}${location.hash}`)) {
      const target = `/auth/callback${location.search}${location.hash}`;
      if (location.pathname === "/") {
        navigate(target, { replace: true });
      } else {
        stripAuthParamsFromUrl();
      }
    }
  }, [location.pathname, location.search, location.hash, navigate]);

  return null;
};

const RouteFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AuthProvider>
        <AdminAuthProvider>
          <TooltipProvider>
          <Toaster />
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <OAuthUrlGuard />
            <AnalyticsTracker />
            <FeedbackModal />
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/auth/callback" element={<AuthCallback />} />
                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/upload" element={<ProtectedRoute><Upload /></ProtectedRoute>} />
                <Route path="/document/:id" element={<ProtectedRoute><DocumentDetail /></ProtectedRoute>} />
                <Route path="/quiz/:id" element={<ProtectedRoute><QuizTaking /></ProtectedRoute>} />
                <Route path="/quizzes" element={<ProtectedRoute><QuizList /></ProtectedRoute>} />
                <Route path="/review" element={<ProtectedRoute><Review /></ProtectedRoute>} />
                <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
                <Route path="/analytics/attempt/:attemptId" element={<ProtectedRoute><AttemptDetail /></ProtectedRoute>} />
                <Route path="/share/:shareToken" element={<SharedQuizLanding />} />
                <Route path="/admin" element={<AdminOverview />} />
                <Route path="/admin/users" element={<AdminUsers />} />
                <Route path="/admin/quizzes" element={<AdminQuizzes />} />
                <Route path="/admin/attempts" element={<AdminAttempts />} />
                <Route path="/admin/questions" element={<AdminQuestions />} />
                <Route path="/admin/ai-usage" element={<AdminAiUsage />} />
                <Route path="/admin/shares" element={<AdminShares />} />
                <Route path="/admin/activity" element={<AdminActivity />} />
                <Route path="/admin/system" element={<AdminSystem />} />
                <Route path="/admin/settings" element={<AdminSettings />} />
                <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
                <Route path="/support" element={<Support />} />
                <Route path="/feedback" element={<Feedback />} />
                <Route path="/gate-quizzes" element={<GatePracticeQuizzes />} />
                <Route path="/jee-quizzes" element={<JeePracticeQuizzes />} />
                <Route path="/neet-quizzes" element={<NeetPracticeQuizzes />} />
                <Route path="/upsc-quizzes" element={<UpscPracticeQuizzes />} />
                <Route path="/topic-practice" element={<ProtectedRoute><TopicPractice /></ProtectedRoute>} />
                <Route path="/blog" element={<BlogIndex />} />
                <Route path="/blog/category/:category" element={<BlogCategory />} />
                <Route path="/blog/:postSlug" element={<BlogPostDetail />} />
                <Route path="/:slug" element={<QuizLandingPage />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
        </AdminAuthProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
