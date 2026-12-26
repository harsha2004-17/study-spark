// @ts-nocheck — Supabase Edge Function (runs on Deno, not Node/browser)
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { buildCorsHeaders, handleCorsPreflight } from "../_shared/cors.ts";
import { requireAuth } from "../_shared/auth.ts";
import { callAiWithFallback, extractJsonFromAiText, getAiConfig, logAiTelemetry, type AiFallbackResult } from "../_shared/ai.ts";

interface KnowledgeUnit {
  id: string;
  topic: string;
  concepts: string[];
  definitions: { term: string; definition: string }[];
  facts: string[];
  difficulty: string;
}

type ExamType = "general" | "gate" | "jee" | "neet" | "upsc";
type QuestionTypeFilter = "mixed" | "mcq" | "true_false" | "fill_blank";
type DifficultyFilter = "mixed" | "easy" | "medium" | "hard";

interface GeneratedQuestionInput {
  type?: string;
  question?: string;
  options?: unknown;
  correct_answer?: string;
  explanation?: string;
  difficulty?: string;
  knowledge_unit_index?: number;
  topic?: string;
  chapter?: string;
  page_reference?: number | null;
  exam_relevance?: string;
  tags?: string[];
}

export interface ValidatedQuestion {
  type: "mcq" | "true_false" | "fill_blank";
  question: string;
  options: string[] | null;
  correct_answer: string;
  explanation: string;
  difficulty: "easy" | "medium" | "hard";
  knowledge_unit_index: number;
  topic: string | null;
  chapter: string | null;
  exam_relevance: string | null;
  tags: string[];
}

const EXAM_PROMPTS: Record<ExamType, { system: string; questionStyle: string }> = {
  general: {
    system: "You are an expert educational quiz generator. Create clear, accurate questions that test understanding.",
    questionStyle: "Focus on conceptual understanding and clear, unambiguous phrasing.",
  },
  gate: {
    system: "You are an expert GATE exam question setter. Create engineering-depth questions with numerical reasoning and conceptual traps.",
    questionStyle: "Emphasis on numerical reasoning, conceptual depth, subtle traps, and realistic engineering distractors.",
  },
  jee: {
    system: "You are an expert JEE exam question setter. Create speed-focused questions requiring concept application and formula-based reasoning.",
    questionStyle: "Focus on concept application, formula-based reasoning, and distractors based on common calculation errors.",
  },
  neet: {
    system: "You are an expert NEET exam question setter. Create questions with high factual density testing memory and application.",
    questionStyle: "High factual density, precise terminology, and distractors using closely related concepts.",
  },
  upsc: {
    system: "You are an expert UPSC exam question setter. Create conceptual and analytical questions with assertion-based thinking patterns.",
    questionStyle: "Conceptual + factual mix, assertion-based thinking, and distractors testing incomplete understanding.",
  },
};

function normalizeQuestionKey(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function stripOptionPrefix(opt: string): string {
  return opt.replace(/^[A-Da-d1-4][.)]\s*/, "").trim();
}

export function validateAndNormalizeGeneratedQuestions(
  rawItems: GeneratedQuestionInput[],
  allowedType: QuestionTypeFilter,
  forcedDifficulty: DifficultyFilter
): { valid: ValidatedQuestion[]; skippedCount: number } {
  const valid: ValidatedQuestion[] = [];
  const seenQuestions = new Set<string>();
  let skippedCount = 0;

  for (const item of rawItems) {
    if (!item || typeof item !== "object") {
      skippedCount++;
      continue;
    }

    const qText = typeof item.question === "string" ? item.question.trim() : "";
    if (qText.length < 8) {
      skippedCount++;
      continue;
    }

    const dedupKey = normalizeQuestionKey(qText);
    if (seenQuestions.has(dedupKey)) {
      skippedCount++;
      continue;
    }

    const rawType = String(item.type || "mcq").toLowerCase();
    let qType: "mcq" | "true_false" | "fill_blank" =
      rawType === "true_false" ? "true_false" : rawType === "fill_blank" ? "fill_blank" : "mcq";

    if (allowedType !== "mixed" && qType !== allowedType) {
      qType = allowedType;
    }

    let options: string[] | null = null;
    let correctAnswer = typeof item.correct_answer === "string" ? stripOptionPrefix(item.correct_answer) : "";

    if (qType === "mcq") {
      const rawOpts = Array.isArray(item.options)
        ? item.options.map((o) => stripOptionPrefix(String(o ?? ""))).filter(Boolean)
        : [];
      const uniqueOpts = Array.from(new Set(rawOpts)).slice(0, 4);
      if (uniqueOpts.length < 2) {
        skippedCount++;
        continue;
      }
      if (!correctAnswer || !uniqueOpts.some((o) => o.toLowerCase() === correctAnswer.toLowerCase())) {
        // Check if correct_answer was a letter A/B/C/D
        const letterIdx = ["a", "b", "c", "d"].indexOf(String(item.correct_answer || "").trim().toLowerCase());
        if (letterIdx >= 0 && uniqueOpts[letterIdx]) {
          correctAnswer = uniqueOpts[letterIdx];
        } else {
          skippedCount++;
          continue;
        }
      } else {
        correctAnswer = uniqueOpts.find((o) => o.toLowerCase() === correctAnswer.toLowerCase()) || correctAnswer;
      }
      options = uniqueOpts;
    } else if (qType === "true_false") {
      options = ["True", "False"];
      const lower = correctAnswer.toLowerCase();
      if (lower !== "true" && lower !== "false") {
        skippedCount++;
        continue;
      }
      correctAnswer = lower === "true" ? "True" : "False";
    } else {
      options = null;
      if (!correctAnswer) {
        skippedCount++;
        continue;
      }
    }

    const diffRaw = String(item.difficulty || "medium").toLowerCase();
    const difficulty: "easy" | "medium" | "hard" =
      forcedDifficulty !== "mixed"
        ? forcedDifficulty
        : diffRaw === "easy" || diffRaw === "hard"
          ? diffRaw
          : "medium";

    seenQuestions.add(dedupKey);
    valid.push({
      type: qType,
      question: qText,
      options,
      correct_answer: correctAnswer,
      explanation: typeof item.explanation === "string" && item.explanation.trim()
        ? item.explanation.trim()
        : `The correct answer is "${correctAnswer}".`,
      difficulty,
      knowledge_unit_index: Number.isFinite(Number(item.knowledge_unit_index))
        ? Number(item.knowledge_unit_index)
        : 0,
      topic: typeof item.topic === "string" && item.topic.trim() ? item.topic.trim().slice(0, 120) : null,
      chapter: typeof item.chapter === "string" && item.chapter.trim() ? item.chapter.trim().slice(0, 120) : null,
      exam_relevance: typeof item.exam_relevance === "string" && item.exam_relevance.trim()
        ? item.exam_relevance.trim().slice(0, 300)
        : null,
      tags: Array.isArray(item.tags)
        ? item.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 5)
        : [],
    });
  }

  return { valid, skippedCount };
}

serve(async (req: Request) => {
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

    const body = await req.json().catch(() => null);
    const documentId = typeof body?.documentId === "string" ? body.documentId.trim() : "";
    const title = typeof body?.title === "string" ? body.title.trim().slice(0, 200) : undefined;
    const rawCount = Number(body?.questionCount ?? 10);
    const questionCount = Number.isFinite(rawCount) ? Math.min(30, Math.max(1, Math.round(rawCount))) : 10;
    const mode = body?.mode === "exam" ? "exam" : "practice";
    const timeLimitMinutes = typeof body?.timeLimitMinutes === "number" ? Math.min(180, Math.max(1, body.timeLimitMinutes)) : null;
    const examType: ExamType = ["general", "gate", "jee", "neet", "upsc"].includes(body?.examType)
      ? body.examType
      : "general";
    const questionTypes: QuestionTypeFilter = ["mixed", "mcq", "true_false", "fill_blank"].includes(body?.questionTypes)
      ? body.questionTypes
      : "mixed";
    const difficulty: DifficultyFilter = ["mixed", "easy", "medium", "hard"].includes(body?.difficulty)
      ? body.difficulty
      : "mixed";
    const selectedChunkIds: string[] = Array.isArray(body?.selectedChunkIds)
      ? body.selectedChunkIds.filter((id: unknown): id is string => typeof id === "string" && id.trim().length > 0)
      : [];
    const subject = typeof body?.subject === "string" ? body.subject.trim().slice(0, 120) : "";
    const topicFilter = typeof body?.topic === "string" ? body.topic.trim().slice(0, 120) : "";
    const language = typeof body?.language === "string" && body.language.trim() ? body.language.trim().slice(0, 40) : "English";
    const additionalInstructions = typeof body?.additionalInstructions === "string"
      ? body.additionalInstructions.trim().slice(0, 500)
      : "";
    const marks = typeof body?.marks === "number" && body.marks > 0 ? Math.min(20, body.marks) : 1;
    const negativeMarks = typeof body?.negativeMarks === "number" && body.negativeMarks >= 0 ? Math.min(10, body.negativeMarks) : 0;

    if (!documentId) {
      return new Response(
        JSON.stringify({ error: "documentId is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = ctx.supabase;
    const aiCfg = getAiConfig();

    const { data: document, error: docError } = await supabase
      .from("documents")
      .select("*")
      .eq("id", documentId)
      .single();

    if (docError || !document) {
      return new Response(
        JSON.stringify({ error: "Document not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (document.user_id !== ctx.userId) {
      return new Response(
        JSON.stringify({ error: "Forbidden: you do not own this document" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const quizUserId = ctx.userId;

    const { data: knowledgeUnits, error: kuError } = await supabase
      .from("knowledge_units")
      .select("*")
      .eq("document_id", documentId);

    let chunkQuery = supabase
      .from("document_chunks")
      .select("id, chunk_index, content, page_start")
      .eq("document_id", documentId)
      .order("chunk_index", { ascending: true });

    if (selectedChunkIds.length > 0) {
      chunkQuery = chunkQuery.in("id", selectedChunkIds);
    } else {
      chunkQuery = chunkQuery.limit(15);
    }

    const { data: docChunks } = await chunkQuery;

    const hasChunks = Array.isArray(docChunks) && docChunks.length > 0;
    const hasKnowledge = !kuError && knowledgeUnits && knowledgeUnits.length > 0 && selectedChunkIds.length === 0;

    if (!hasKnowledge && !hasChunks) {
      return new Response(
        JSON.stringify({ error: "No extracted text or knowledge units found for the selected sections." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const examConfig = EXAM_PROMPTS[examType];

    // Prefer selected chunks when user picks specific chapters/sections, otherwise combine knowledge + chunks
    const context = hasChunks && (selectedChunkIds.length > 0 || !hasKnowledge)
      ? (docChunks || [])
          .map((c) => `[Chunk ${c.chunk_index + 1} | Page ${c.page_start ?? "?"}]\n${c.content}`)
          .join("\n---\n")
          .slice(0, 24000)
      : (knowledgeUnits as KnowledgeUnit[])
          .map((ku) => {
            let text = `Topic: ${ku.topic}\n`;
            if (ku.concepts?.length) text += `Concepts: ${ku.concepts.join(", ")}\n`;
            if (ku.definitions?.length) {
              text += `Definitions:\n${ku.definitions.map((d) => `- ${d.term}: ${d.definition}`).join("\n")}\n`;
            }
            if (ku.facts?.length) text += `Facts: ${ku.facts.join("; ")}\n`;
            return text;
          })
          .join("\n---\n");

    let questions: ValidatedQuestion[] = [];
    let skippedCount = 0;
    let fallbackMeta: Record<string, unknown> = {
      requestedModel: "local-knowledge-units",
      actualModel: "local-knowledge-units",
      provider: "local",
      attemptedModels: [],
      attemptCount: 0,
      fallbackUsed: false,
      durationMs: 0,
    };

    let aiFallbackResult: AiFallbackResult<{ valid: ValidatedQuestion[]; skippedCount: number }> | null = null;
    if (!aiCfg) {
      if (!hasKnowledge) {
        return new Response(
          JSON.stringify({ error: "AI provider is not configured for chunk-only quiz generation." }),
          { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const rawFallback: GeneratedQuestionInput[] = [];
      for (let kuIdx = 0; kuIdx < (knowledgeUnits as KnowledgeUnit[]).length && rawFallback.length < questionCount; kuIdx++) {
        const ku = (knowledgeUnits as KnowledgeUnit[])[kuIdx];
        const allConcepts = (knowledgeUnits as KnowledgeUnit[]).flatMap((k) => k.concepts || []);

        if (questionTypes === "mixed" || questionTypes === "fill_blank") {
          for (const def of (ku.definitions || []).slice(0, 3)) {
            if (rawFallback.length >= questionCount) break;
            rawFallback.push({
              type: "fill_blank",
              question: `What is the meaning of "${def.term}"?`,
              correct_answer: def.definition,
              explanation: `${def.term} refers to: ${def.definition}`,
              difficulty: ku.difficulty || "medium",
              knowledge_unit_index: kuIdx,
              topic: ku.topic,
            });
          }
        }

        if (questionTypes === "mixed" || questionTypes === "mcq") {
          for (const concept of (ku.concepts || []).slice(0, 3)) {
            if (rawFallback.length >= questionCount) break;
            const distractors = allConcepts.filter((c) => c !== concept).slice(0, 3);
            if (distractors.length < 3) continue;
            const opts = [concept, ...distractors].sort(() => Math.random() - 0.5);
            rawFallback.push({
              type: "mcq",
              question: `Which of the following is a key concept in "${ku.topic}"?`,
              options: opts,
              correct_answer: concept,
              explanation: `"${concept}" is a core concept of ${ku.topic}.`,
              difficulty: ku.difficulty || "medium",
              knowledge_unit_index: kuIdx,
              topic: ku.topic,
            });
          }
        }

        if (questionTypes === "mixed" || questionTypes === "true_false") {
          for (const fact of (ku.facts || []).slice(0, 2)) {
            if (rawFallback.length >= questionCount) break;
            rawFallback.push({
              type: "true_false",
              question: fact,
              options: ["True", "False"],
              correct_answer: "True",
              explanation: `This is a verified fact: ${fact}`,
              difficulty: "easy",
              knowledge_unit_index: kuIdx,
              topic: ku.topic,
            });
          }
        }
      }

      const validated = validateAndNormalizeGeneratedQuestions(rawFallback, questionTypes, difficulty);
      questions = validated.valid;
      skippedCount = validated.skippedCount;
    } else {
      const typeInstruction =
        questionTypes === "mcq"
          ? "Generate ONLY multiple-choice (mcq) questions with 4 options."
          : questionTypes === "true_false"
            ? 'Generate ONLY true_false questions with options ["True", "False"].'
            : questionTypes === "fill_blank"
              ? "Generate ONLY fill_blank questions where the answer is a concise word or phrase (options: null)."
              : "Generate a balanced mix of mcq (majority), true_false, and fill_blank questions.";

      const difficultyInstruction =
        difficulty === "mixed"
          ? "Include a balanced mix of easy, medium, and hard questions."
          : `All questions MUST be ${difficulty} difficulty.`;

      const prompt = `Based strictly on the following study content, generate ${questionCount} quiz questions.

EXAM CONTEXT: ${examType !== "general" ? examType.toUpperCase() + " Competitive Exam" : "General Learning"}
${examConfig.questionStyle}
QUESTION TYPES: ${typeInstruction}
DIFFICULTY: ${difficultyInstruction}
LANGUAGE: Write all questions, options, and explanations in ${language}.
${subject ? `SUBJECT: ${subject}` : ""}
${topicFilter ? `FOCUS TOPIC: ${topicFilter}` : ""}
${additionalInstructions ? `ADDITIONAL INSTRUCTIONS: ${additionalInstructions}` : ""}

CONTENT:
${context.substring(0, 14000)}

Return a JSON array of exactly ${questionCount} questions matching this schema:
[
  {
    "type": "mcq" | "true_false" | "fill_blank",
    "question": "Question text",
    "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
    "correct_answer": "Option 1",
    "explanation": "Concise explanation",
    "difficulty": "easy" | "medium" | "hard",
    "topic": "Short topic name",
    "chapter": "Section or chapter name if evident",
    "knowledge_unit_index": 0,
    "exam_relevance": "Exam relevance note"
  }
]

CRITICAL RULES:
- For mcq: options must be 4 full answer strings (no "A)" / "B)" prefixes), and correct_answer MUST match one option verbatim.
- For true_false: options must be ["True", "False"] and correct_answer must be "True" or "False".
- For fill_blank: options must be null and correct_answer must be a concise, unambiguous answer.
- Return ONLY a valid JSON array, no markdown fences or extra prose.`;

      const fallbackResult = await callAiWithFallback<{ valid: ValidatedQuestion[]; skippedCount: number }>({
        temperature: 0.4,
        maxTokens: 6000,
        timeoutMs: 45000,
        messages: [
          { role: "system", content: examConfig.system + " Always respond with a valid JSON array only." },
          { role: "user", content: prompt },
        ],
        validate: (raw) => {
          const parsed = extractJsonFromAiText<GeneratedQuestionInput[]>(raw);
          if (!Array.isArray(parsed) || parsed.length === 0) {
            throw new Error("EMPTY_JSON_ARRAY");
          }
          const result = validateAndNormalizeGeneratedQuestions(parsed, questionTypes, difficulty);
          if (result.valid.length === 0) {
            throw new Error("NO_VALID_QUESTIONS_IN_RESPONSE");
          }
          return result;
        },
      });

      aiFallbackResult = fallbackResult;
      questions = fallbackResult.data.valid;
      skippedCount = fallbackResult.data.skippedCount;
      fallbackMeta = {
        requestedModel: fallbackResult.requestedModel,
        actualModel: fallbackResult.actualModel,
        provider: fallbackResult.provider,
        attemptedModels: fallbackResult.attemptedModels,
        attemptCount: fallbackResult.attemptCount,
        fallbackUsed: fallbackResult.fallbackUsed,
        durationMs: fallbackResult.durationMs,
        attempts: fallbackResult.attempts,
      };
    }

    if (questions.length === 0) {
      return new Response(
        JSON.stringify({ error: "Quiz generation failed: No valid questions could be produced." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const generationMetadata = {
      ...fallbackMeta,
      requestedCount: questionCount,
      validatedCount: questions.length,
      skippedCount,
      settings: {
        questionTypes,
        difficulty,
        language,
        subject: subject || null,
        topic: topicFilter || null,
        selectedChunkCount: selectedChunkIds.length,
        marks,
        negativeMarks,
      },
    };

    const { data: quiz, error: quizError } = await supabase
      .from("quizzes")
      .insert({
        user_id: quizUserId,
        document_id: documentId,
        title: title || `Quiz: ${document.title || document.filename}`,
        subject: subject || null,
        question_count: questions.length,
        mode,
        difficulty,
        time_limit_minutes: mode === "exam" ? timeLimitMinutes : null,
        exam_type: examType,
        generation_metadata: generationMetadata,
      })
      .select()
      .single();

    if (quizError || !quiz) {
      return new Response(
        JSON.stringify({ error: "Failed to create quiz record" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let savedCount = 0;
    const kuList = Array.isArray(knowledgeUnits) ? (knowledgeUnits as { id: string }[]) : [];
    const chunkList = Array.isArray(docChunks) ? docChunks : [];

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const kuIdx = kuList.length > 0 && selectedChunkIds.length === 0
        ? Math.min(Math.max(0, q.knowledge_unit_index), kuList.length - 1)
        : -1;
      const knowledgeUnitId = kuIdx >= 0 ? kuList[kuIdx].id : null;
      const documentChunkId = chunkList.length > 0 ? chunkList[i % chunkList.length].id : null;

      const { data: question, error: qError } = await supabase
        .from("questions")
        .insert({
          knowledge_unit_id: knowledgeUnitId,
          document_chunk_id: documentChunkId,
          owner_user_id: quizUserId,
          question_type: q.type,
          question_text: q.question,
          options: q.options,
          correct_answer: q.correct_answer,
          explanation: q.explanation,
          difficulty: q.difficulty,
          topic_tag: q.topic || topicFilter || null,
          chapter: q.chapter,
          language,
          marks,
          negative_marks: negativeMarks,
          tags: q.tags,
          exam_relevance: q.exam_relevance,
        })
        .select()
        .single();

      if (qError || !question) continue;

      const { error: qqError } = await supabase.from("quiz_questions").insert({
        quiz_id: quiz.id,
        question_id: question.id,
        order_index: savedCount,
        points: marks,
      });

      if (qqError) continue;
      savedCount++;
    }

    if (savedCount === 0) {
      await supabase.from("quizzes").delete().eq("id", quiz.id);
      return new Response(
        JSON.stringify({ error: "Failed to save generated questions. Please try again." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    await supabase
      .from("quizzes")
      .update({
        question_count: savedCount,
        generation_metadata: { ...generationMetadata, savedCount },
      })
      .eq("id", quiz.id);

    if (aiFallbackResult) {
      await logAiTelemetry({
        supabase,
        userId: quizUserId,
        documentId,
        quizId: quiz.id,
        operationType: "generate_quiz",
        status: "success",
        requestedModel: aiFallbackResult.requestedModel,
        actualModel: aiFallbackResult.actualModel,
        provider: aiFallbackResult.provider,
        fallbackUsed: aiFallbackResult.fallbackUsed,
        attemptCount: aiFallbackResult.attemptCount,
        totalDurationMs: aiFallbackResult.durationMs,
        inputTokens: aiFallbackResult.inputTokens,
        outputTokens: aiFallbackResult.outputTokens,
        attempts: aiFallbackResult.attempts,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        quizId: quiz.id,
        questionCount: savedCount,
        requestedCount: questionCount,
        skippedCount,
        partial: savedCount < questionCount,
        fallbackMeta,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    const err = error as Error & {
      failureCategory?: string;
      attemptedModels?: string[];
      attempts?: { model: string; provider: string; attempt: number; status: "success" | "failed"; failureCategory?: string; httpStatus?: number; durationMs: number }[];
    };
    console.error("Generate error:", err.message);
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
      if (supabaseUrl && supabaseServiceKey && Array.isArray(err.attempts) && err.attempts.length > 0) {
        const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
        const sb = createClient(supabaseUrl, supabaseServiceKey);
        await logAiTelemetry({
          supabase: sb,
          operationType: "generate_quiz",
          status: "failed",
          requestedModel: err.attemptedModels?.[0] || err.attempts[0]?.model,
          actualModel: err.attempts[err.attempts.length - 1]?.model,
          provider: err.attempts[err.attempts.length - 1]?.provider,
          fallbackUsed: (err.attemptedModels?.length ?? 0) > 1,
          attemptCount: err.attempts.length,
          failureCategory: err.failureCategory || "provider_outage",
          totalDurationMs: err.attempts.reduce((s, a) => s + (a.durationMs || 0), 0),
          attempts: err.attempts,
        });
      }
    } catch { /* ignore */ }
    return new Response(
      JSON.stringify({
        error: err.message || "Quiz generation failed",
        failureCategory: err.failureCategory || null,
        attemptedModels: err.attemptedModels || [],
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
