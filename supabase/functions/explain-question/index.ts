// @ts-nocheck — Supabase Edge Function (runs on Deno, not Node/browser)
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { buildCorsHeaders, handleCorsPreflight } from "../_shared/cors.ts";
import { requireAuth } from "../_shared/auth.ts";
import { callAiWithFallback, extractJsonFromAiText, getAiConfig, logAiTelemetry } from "../_shared/ai.ts";

type ExamType = 'general' | 'gate' | 'jee' | 'neet' | 'upsc';

interface ExplainRequest {
  question_text: string;
  options: string[];
  correct_answer: string;
  mode: "exam" | "practice";
  exam_type?: ExamType;
}

const EXAM_CONTEXT: Record<ExamType, string> = {
  general: "general learning context",
  gate: "GATE (Graduate Aptitude Test in Engineering) - focus on engineering depth, numerical reasoning, and conceptual understanding",
  jee: "JEE (Joint Entrance Examination) - focus on speed, concept application, and formula-based reasoning",
  neet: "NEET (National Eligibility cum Entrance Test) - focus on biology, factual density, and medical terminology",
  upsc: "UPSC (Union Public Service Commission) - focus on conceptual clarity, factual recall, and governance context"
};

serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;
  const corsHeaders = buildCorsHeaders(req);

  try {
    const { ctx, error: authErr } = await requireAuth(req);
    if (!ctx) {
      return new Response(
        JSON.stringify({ error: authErr || "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { question_text, options, correct_answer, mode, exam_type = 'general' } = await req.json() as ExplainRequest;

    if (!question_text || !correct_answer) {
      return new Response(
        JSON.stringify({ error: "question_text and correct_answer are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (String(question_text).length > 4000 || String(correct_answer).length > 1000) {
      return new Response(
        JSON.stringify({ error: "Input exceeds maximum allowed length" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const aiCfg = getAiConfig();
    const examContext = EXAM_CONTEXT[exam_type] || EXAM_CONTEXT.general;

    if (!aiCfg) {
      // Return a basic explanation if no API key
      const basicExplanation = mode === "exam"
        ? {
          question_concept: "This question tests understanding of the topic.",
          options_analysis: options?.reduce((acc, opt, i) => {
            const letter = String.fromCharCode(65 + i);
            acc[letter] = {
              explanation: opt === correct_answer
                ? "This is the correct answer."
                : "This option is incorrect.",
              is_correct: opt === correct_answer
            };
            return acc;
          }, {} as Record<string, { explanation: string; is_correct: boolean }>) || {},
          exam_tip: "Review the core concepts related to this topic."
        }
        : {
          question_summary: question_text,
          options_analysis: options?.reduce((acc, opt, i) => {
            const letter = String.fromCharCode(65 + i);
            acc[letter] = {
              explanation: opt === correct_answer
                ? "This is the correct answer based on the concepts covered."
                : "This option does not match the expected answer.",
              use_case: "Review this concept in the source material."
            };
            return acc;
          }, {} as Record<string, { explanation: string; use_case: string }>) || {},
          final_takeaway: `Remember: The correct answer is "${correct_answer}".`
        };

      return new Response(
        JSON.stringify({ success: true, explanation: basicExplanation }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // AI configured via _shared/ai.ts — proceed to prompt generation

    // Build the prompt based on mode
    const optionsText = options?.map((opt, i) => `${String.fromCharCode(65 + i)}. ${opt}`).join("\n") || "";

    // Find correct option letter
    const correctOptionIndex = options?.findIndex(opt => opt === correct_answer) ?? -1;
    const correctOptionLetter = correctOptionIndex >= 0 ? String.fromCharCode(65 + correctOptionIndex) : "";

    const examContextNote = exam_type !== 'general'
      ? `\nEXAM CONTEXT: ${examContext}\nMake explanations relevant to this competitive exam. Highlight common traps and exam-specific tips.`
      : '';

    const prompt = mode === "exam"
      ? `ROLE:
You are an experienced competitive exam mentor performing post-test analysis.

TASK:
Explain an MCQ AFTER a timed${exam_type !== 'general' ? ` ${exam_type.toUpperCase()}` : ''} quiz has ended.
${examContextNote}

CONSTRAINTS:
- Explain ALL options (correct and incorrect)
- Each option explanation must be 1–2 lines only
- Mention practical use, application, or exam relevance
- Be concise and exam-review oriented
- Highlight common traps${exam_type !== 'general' ? ` specific to ${exam_type.toUpperCase()}` : ''}
- Do NOT repeat the question text
- Do NOT give step-by-step derivations
- Output must be structured JSON only

INPUT:
Question: ${question_text}
Options:
${optionsText}
Correct Option: ${correctOptionLetter}

OUTPUT FORMAT (JSON ONLY):
{
  "question_concept": "short description of what the question tests${exam_type !== 'general' ? ` (mention ${exam_type.toUpperCase()} relevance)` : ''}",
  "options_analysis": {
    "A": {
      "explanation": "1–2 line explanation with exam relevance/application",
      "is_correct": false
    },
    "B": {
      "explanation": "1–2 line explanation with exam relevance/application",
      "is_correct": true
    },
    "C": {
      "explanation": "1–2 line explanation with exam relevance/application",
      "is_correct": false
    },
    "D": {
      "explanation": "1–2 line explanation with exam relevance/application",
      "is_correct": false
    }
  },
  "exam_tip": "one short tip to avoid confusion in similar ${exam_type !== 'general' ? exam_type.toUpperCase() + ' ' : ''}questions"
}`
      : `ROLE:
You are a patient and clear subject mentor.

TASK:
Explain an MCQ in a learning-focused way for practice mode.
${examContextNote}

CONSTRAINTS:
- Explain EVERY option clearly
- 2–4 lines per option
- Include intuition or practical application
- Assume the learner is revising concepts${exam_type !== 'general' ? ` for ${exam_type.toUpperCase()}` : ''}

INPUT:
Question: ${question_text}
Options:
${optionsText}
Correct Answer: ${correct_answer}

OUTPUT FORMAT (JSON ONLY):
{
  "question_summary": "",
  "options_analysis": {
    "A": {
      "explanation": "",
      "use_case": ""
    },
    "B": {
      "explanation": "",
      "use_case": ""
    },
    "C": {
      "explanation": "",
      "use_case": ""
    },
    "D": {
      "explanation": "",
      "use_case": ""
    }
  },
  "final_takeaway": ""
}`;

    console.log("Generating explanation with mode:", mode, "exam_type:", exam_type);

    const aiResult = await callAiWithFallback<string>({
      temperature: 0.4,
      maxTokens: 2000,
      timeoutMs: 25000,
      responseFormatJson: true,
      messages: [
        {
          role: "system",
          content: `You are an expert educational tutor${exam_type !== 'general' ? ` specializing in ${exam_type.toUpperCase()} exam preparation` : ''}. Respond ONLY with valid JSON matching the requested format. No markdown, no code blocks, just pure JSON.`
        },
        { role: "user", content: prompt }
      ],
    });
    const aiContent = aiResult.rawText;
    await logAiTelemetry({
      supabase: ctx.supabase,
      userId: ctx.userId,
      operationType: "explain_question",
      status: "success",
      requestedModel: aiResult.requestedModel,
      actualModel: aiResult.actualModel,
      provider: aiResult.provider,
      fallbackUsed: aiResult.fallbackUsed,
      attemptCount: aiResult.attemptCount,
      totalDurationMs: aiResult.durationMs,
      inputTokens: aiResult.inputTokens,
      outputTokens: aiResult.outputTokens,
      attempts: aiResult.attempts,
    });

    // Parse the JSON response
    let explanation;
    try {
      explanation = extractJsonFromAiText<Record<string, unknown>>(aiContent);
    } catch (parseError) {
      console.error("Parse error:", parseError);
      // Fallback explanation
      explanation = mode === "exam"
        ? {
          question_concept: "This question tests understanding of the topic.",
          options_analysis: {},
          exam_tip: "Review the core concepts for better understanding."
        }
        : {
          question_summary: question_text,
          options_analysis: {},
          final_takeaway: `The correct answer is "${correct_answer}".`
        };
    }

    return new Response(
      JSON.stringify({ success: true, explanation }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Explain error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Explanation failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
