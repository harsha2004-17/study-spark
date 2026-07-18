import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "@/context/ThemeProvider";
import { FeedbackModal } from "@/features/feedback";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Upload from "./pages/Upload";
import DocumentDetail from "./pages/DocumentDetail";
import QuizTaking from "./pages/QuizTaking";
import QuizList from "./pages/QuizList";
import Support from "./pages/Support";
import Feedback from "./pages/Feedback";
import GatePracticeQuizzes from "./pages/GatePracticeQuizzes";
import JeePracticeQuizzes from "./pages/JeePracticeQuizzes";
import NeetPracticeQuizzes from "./pages/NeetPracticeQuizzes";
import UpscPracticeQuizzes from "./pages/UpscPracticeQuizzes";
import TopicPractice from "./pages/TopicPractice";
import QuizLandingPage from "./pages/QuizLandingPage";
import BlogIndex from "./pages/BlogIndex";
import BlogCategory from "./pages/BlogCategory";
import BlogPostDetail from "./pages/BlogPostDetail";
import NotFound from "./pages/NotFound";
import AnalyticsTracker from "@/components/AnalyticsTracker";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <AnalyticsTracker />
            <FeedbackModal />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/upload" element={<Upload />} />
              <Route path="/document/:id" element={<DocumentDetail />} />
              <Route path="/quiz/:id" element={<QuizTaking />} />
              <Route path="/quizzes" element={<QuizList />} />
              <Route path="/support" element={<Support />} />
              <Route path="/feedback" element={<Feedback />} />
              <Route path="/gate-quizzes" element={<GatePracticeQuizzes />} />
              <Route path="/jee-quizzes" element={<JeePracticeQuizzes />} />
              <Route path="/neet-quizzes" element={<NeetPracticeQuizzes />} />
              <Route path="/upsc-quizzes" element={<UpscPracticeQuizzes />} />
              <Route path="/topic-practice" element={<TopicPractice />} />
              <Route path="/blog" element={<BlogIndex />} />
              <Route path="/blog/category/:category" element={<BlogCategory />} />
              <Route path="/blog/:postSlug" element={<BlogPostDetail />} />
              <Route path="/:slug" element={<QuizLandingPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
