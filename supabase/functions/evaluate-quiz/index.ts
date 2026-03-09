// @ts-nocheck — Supabase Edge Function (runs on Deno, not Node/browser)
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://quizforge.in",
  "http://localhost:5173",
  "http://localhost:4173",
  "http://localhost:8080",
]);

function buildCorsHeaders(req: Request) {
  const origin = req.headers.get("Origin") || "";
  const allowOrigin = allowedOrigins.has(origin) ? origin : "*";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Max-Age": "86400",
  };
}

interface Question {
  id: string;
  question_text: string;
  correct_answer: string;
  question_type: string;
  explanation: string | null;
}

interface QuestionFeedback {
  question_id: string;
  correct: boolean;
  user_answer: string;
  correct_answer: string;
  explanation: string | null;
}

serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { quizId, answers } = await req.json();

    if (!quizId || !answers) {
      return new Response(
        JSON.stringify({ error: "quizId and answers are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Require auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    const userId = authData?.user?.id || null;
    if (authError || !userId) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get quiz with questions
    const { data: quiz, error: quizError } = await supabase
      .from("quizzes")
      .select("*")
      .eq("id", quizId)
      .single();

    if (quizError || !quiz) {
      return new Response(
        JSON.stringify({ error: "Quiz not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (quiz.user_id !== userId) {
      return new Response(
        JSON.stringify({ error: "Forbidden" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get questions
    const { data: quizQuestions, error: qqError } = await supabase
      .from("quiz_questions")
      .select(`
        question_id,
        question:questions(*)
      `)
      .eq("quiz_id", quizId);

    if (qqError || !quizQuestions) {
      return new Response(
        JSON.stringify({ error: "Failed to fetch questions" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const questions: Question[] = quizQuestions.map((qq: { question: Question | Question[] }) => {
      return Array.isArray(qq.question) ? qq.question[0] : qq.question;
    }).filter(Boolean);

    // Helper: strip leading letter-prefix like "A. ", "B) ", "1. ", "2) " etc.
    const stripPrefix = (s: string) => s.replace(/^[A-Da-d1-4][.)]\s*/, "").trim();

    // Evaluate answers
    let score = 0;
    const questionFeedback: QuestionFeedback[] = [];
    const topicScores: Record<string, { correct: number; total: number }> = {};

    for (const question of questions) {
      const userAnswer = answers[question.id] || "";
      let isCorrect = false;

      // Compare answers (case-insensitive for text)
      if (question.question_type === "fill_blank") {
        // For fill in blank, check if answer contains key words
        const normalizedUser = userAnswer.toLowerCase().trim();
        const normalizedCorrect = stripPrefix(question.correct_answer).toLowerCase();
        isCorrect = normalizedUser === normalizedCorrect ||
          normalizedCorrect.includes(normalizedUser) ||
          normalizedUser.includes(normalizedCorrect);
      } else {
        // For MCQ and True/False: normalize both sides to strip any letter-prefix
        // (the UI strips prefixes from options but the DB may store them on correct_answer)
        const normalizedUser = stripPrefix(userAnswer).toLowerCase();
        const normalizedCorrect = stripPrefix(question.correct_answer).toLowerCase();
        isCorrect = normalizedUser === normalizedCorrect;
      }

      if (isCorrect) score++;

      // Track for topic analysis
      const topicKey = question.id.substring(0, 8); // Simplified topic tracking
      if (!topicScores[topicKey]) {
        topicScores[topicKey] = { correct: 0, total: 0 };
      }
      topicScores[topicKey].total++;
      if (isCorrect) topicScores[topicKey].correct++;

      questionFeedback.push({
        question_id: question.id,
        correct: isCorrect,
        user_answer: userAnswer,
        correct_answer: stripPrefix(question.correct_answer),
        explanation: question.explanation,
      });
    }

    const total = questions.length;
    const percentage = Math.round((score / total) * 100);

    // Generate feedback
    const weakTopics: string[] = [];
    const strongTopics: string[] = [];
    const suggestions: string[] = [];

    // Analyze performance
    if (percentage < 50) {
      suggestions.push("Consider reviewing the source material more thoroughly before retaking.");
      suggestions.push("Focus on understanding the key concepts rather than memorizing facts.");
    } else if (percentage < 70) {
      suggestions.push("Good effort! Review the questions you missed to improve.");
      suggestions.push("Try taking the quiz again after reviewing weak areas.");
    } else if (percentage < 90) {
      suggestions.push("Great job! A few areas could use some extra attention.");
    } else {
      suggestions.push("Excellent performance! You have a strong grasp of this material.");
    }

    // Count wrong answers by type
    const wrongByType: Record<string, number> = {};
    for (const fb of questionFeedback) {
      if (!fb.correct) {
        const question = questions.find(q => q.id === fb.question_id);
        if (question) {
          wrongByType[question.question_type] = (wrongByType[question.question_type] || 0) + 1;
        }
      }
    }

    if (wrongByType["fill_blank"] && wrongByType["fill_blank"] > 0) {
      suggestions.push("Practice recalling specific terms and definitions without multiple choice options.");
    }

    const feedback = {
      score,
      total,
      percentage,
      weak_topics: weakTopics,
      strong_topics: strongTopics,
      suggestions,
      question_feedback: questionFeedback,
    };

    // Save attempt
    await supabase.from("quiz_attempts").insert({
      user_id: userId,
      quiz_id: quizId,
      score,
      total_questions: total,
      answers,
      feedback,
      completed_at: new Date().toISOString(),
    });

    return new Response(
      JSON.stringify({ success: true, feedback }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Evaluate error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Evaluation failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
