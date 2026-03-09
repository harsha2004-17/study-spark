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

function getChatCompletionsUrl() {
  const base = Deno.env.get("AI_BASE_URL") || Deno.env.get("AI_GATEWAY_URL") || "";
  if (!base) return null;
  if (base.endsWith("/chat/completions")) return base;
  return base.replace(/\/$/, "") + "/chat/completions";
}

interface KnowledgeUnit {
  id: string;
  topic: string;
  concepts: string[];
  definitions: { term: string; definition: string }[];
  facts: string[];
  difficulty: string;
}

type ExamType = "general" | "gate" | "jee" | "neet" | "upsc";

const EXAM_PROMPTS: Record<ExamType, { system: string; questionStyle: string }> = {
  general: {
    system: "You are an expert educational quiz generator. Create clear, accurate questions that test understanding.",
    questionStyle: "Generate balanced questions with a mix of easy, medium, and hard difficulty. Focus on concept understanding.",
  },
  gate: {
    system: "You are an expert GATE exam question setter. Create engineering-depth questions with numerical reasoning and conceptual traps. Questions should match GATE pattern and difficulty.",
    questionStyle: `Generate GATE-style questions with:
 - Higher weight on medium & hard questions
 - Emphasis on numerical reasoning and problem-solving
 - Conceptual depth with subtle traps
 - Fewer but deeper questions
 - Options that test thorough understanding
 - Make distractors realistic exam traps that test misconceptions.`,
  },
  jee: {
    system: "You are an expert JEE exam question setter. Create speed-focused questions requiring concept application and formula-based reasoning. Questions should match JEE pattern.",
    questionStyle: `Generate JEE-style questions with:
 - Speed + accuracy focus
 - Concept application over rote learning
 - Close options with subtle differences
 - Formula-based reasoning required
 - Elimination logic for solving
 - Make distractors test common calculation errors and conceptual misunderstandings.`,
  },
  neet: {
    system: "You are an expert NEET exam question setter. Create questions with high factual density testing memory and application, especially in biology and life sciences.",
    questionStyle: `Generate NEET-style questions with:
 - High factual density
 - Memory + application testing
 - Biology-heavy terminology
 - Definitions and precise usage
 - Application of biological concepts
 - Make distractors use similar-sounding terms and common confusions.`,
  },
  upsc: {
    system: "You are an expert UPSC exam question setter. Create conceptual and factual questions with broad coverage and assertion-based thinking patterns.",
    questionStyle: `Generate UPSC-style questions with:
 - Conceptual + factual mix
 - Broad coverage of topics
 - Assertion-based thinking
 - Testing conceptual boundaries
 - Application to governance and society
 - Make distractors test incomplete understanding and common misconceptions.`,
  },
};

serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const {
      documentId,
      title,
      questionCount = 10,
      mode = "practice",
      timeLimitMinutes,
      examType = "general",
    } = await req.json();

    if (!documentId) {
      return new Response(
        JSON.stringify({ error: "documentId is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const aiApiKey = Deno.env.get("AI_API_KEY");
    const aiModel = Deno.env.get("AI_MODEL");
    const aiCompletionsUrl = getChatCompletionsUrl();
    const aiAppUrl = Deno.env.get("AI_APP_URL");
    const aiAppName = Deno.env.get("AI_APP_NAME");

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get auth user (optional)
    const authHeader = req.headers.get("Authorization");
    let userId: string | null = null;
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.replace("Bearer ", "");
      const { data: authData } = await supabase.auth.getUser(token);
      userId = authData?.user?.id || null;
    }

    // Get document
    const { data: document, error: docError } = await supabase
      .from("documents")
      .select("*")
      .eq("id", documentId)
      .single();

    if (docError || !document) {
      console.error("Document error:", docError);
      return new Response(
        JSON.stringify({ error: "Document not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const quizUserId = userId || (document.user_id as string);

    const { data: knowledgeUnits, error: kuError } = await supabase
      .from("knowledge_units")
      .select("*")
      .eq("document_id", documentId);

    if (kuError || !knowledgeUnits || knowledgeUnits.length === 0) {
      return new Response(
        JSON.stringify({ error: "No knowledge units found. Please process the document first." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const normalizedExamType = (examType as ExamType) || "general";
    const examConfig = EXAM_PROMPTS[normalizedExamType] || EXAM_PROMPTS.general;

    console.log("Generating quiz from", knowledgeUnits.length, "knowledge units for exam type:", normalizedExamType);

    const context = (knowledgeUnits as KnowledgeUnit[])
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

    let questions: {
      type: string;
      question: string;
      options?: string[];
      correct_answer: string;
      explanation: string;
      difficulty: string;
      knowledge_unit_index: number;
      exam_relevance?: string;
    }[] = [];

    if (!aiApiKey || !aiCompletionsUrl || !aiModel) {
      // AI not fully configured — generate questions directly from knowledge_units data
      console.log("AI not fully configured, generating questions from knowledge units data");

      for (let kuIdx = 0; kuIdx < (knowledgeUnits as KnowledgeUnit[]).length && questions.length < questionCount; kuIdx++) {
        const ku = (knowledgeUnits as KnowledgeUnit[])[kuIdx];
        const allConcepts = (knowledgeUnits as KnowledgeUnit[]).flatMap(k => k.concepts || []);

        // Generate fill_blank from definitions
        for (const def of (ku.definitions || []).slice(0, 3)) {
          if (questions.length >= questionCount) break;
          questions.push({
            type: "fill_blank",
            question: `What is the meaning of "${def.term}"?`,
            correct_answer: def.definition,
            explanation: `${def.term} refers to: ${def.definition}`,
            difficulty: ku.difficulty || "medium",
            knowledge_unit_index: kuIdx,
          });
        }

        // Generate MCQ from concepts (one correct, three random others as distractors)
        for (const concept of (ku.concepts || []).slice(0, 3)) {
          if (questions.length >= questionCount) break;
          const distractors = allConcepts.filter(c => c !== concept).slice(0, 3);
          if (distractors.length < 3) continue;
          const opts = [concept, ...distractors].sort(() => Math.random() - 0.5);
          questions.push({
            type: "mcq",
            question: `Which of the following is a key concept in "${ku.topic}"?`,
            options: opts,
            correct_answer: concept,
            explanation: `"${concept}" is a core concept of ${ku.topic}.`,
            difficulty: ku.difficulty || "medium",
            knowledge_unit_index: kuIdx,
          });
        }

        // Generate true_false from facts
        for (const fact of (ku.facts || []).slice(0, 2)) {
          if (questions.length >= questionCount) break;
          questions.push({
            type: "true_false",
            question: fact,
            options: ["True", "False"],
            correct_answer: "True",
            explanation: `This is a verified fact: ${fact}`,
            difficulty: "easy",
            knowledge_unit_index: kuIdx,
          });
        }
      }

      // Ensure we always have at least 1 question
      if (questions.length === 0) {
        const ku = (knowledgeUnits as KnowledgeUnit[])[0];
        questions.push({
          type: "mcq",
          question: `What is the main topic of this document?`,
          options: [ku.topic, "Unknown Topic", "Not Specified", "None of the above"],
          correct_answer: ku.topic,
          explanation: `The document covers the topic: ${ku.topic}`,
          difficulty: "easy",
          knowledge_unit_index: 0,
        });
      }
    } else {
      const prompt = `Based on the following educational content, generate ${questionCount} quiz questions.

 EXAM CONTEXT: ${normalizedExamType !== "general" ? normalizedExamType.toUpperCase() + " Competitive Exam" : "General Learning"}

 ${examConfig.questionStyle}

 CONTENT:
 ${context.substring(0, 10000)}

 Generate a mix of question types:
 - MCQ (multiple choice with 4 options) - majority
 - true_false
 - fill_blank (where the answer is a specific word or short phrase)

 Return a JSON array of questions with this EXACT schema:
 [
   {
     "type": "mcq" | "true_false" | "fill_blank",
     "question": "Question text here",
     "options": ["First answer choice", "Second answer choice", "Third answer choice", "Fourth answer choice"],
     "correct_answer": "First answer choice",
     "explanation": "Brief explanation of why this is correct",
     "difficulty": "easy" | "medium" | "hard",
     "knowledge_unit_index": 0,
     "exam_relevance": "Why this question matters for the exam (only for competitive exams)"
   }
 ]

 CRITICAL RULES FOR OPTIONS:
 - Each option MUST be the full answer text (e.g. "4", "Newton", "True", "Paris")
 - NEVER use just a single letter like "A", "B", "C", "D" as an option
 - NEVER prefix options with letters like "A)", "B)", "A.", "B." etc.
 - The options array must contain the actual answer choices, not labels
 - correct_answer MUST exactly match one of the option strings

 ${normalizedExamType !== "general" ? `IMPORTANT: Make questions match ${normalizedExamType.toUpperCase()} exam pattern, difficulty, and language style. Avoid generic academic phrasing.` : ""}

 Make questions clear, unambiguous, and educational. Return ONLY valid JSON array, no markdown.`;

      const headers: Record<string, string> = {
        "Authorization": `Bearer ${aiApiKey}`,
        "Content-Type": "application/json",
      };

      if (aiAppUrl) headers["HTTP-Referer"] = aiAppUrl;
      if (aiAppName) headers["X-Title"] = aiAppName;

      const aiResponse = await fetch(aiCompletionsUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: aiModel,
          messages: [
            { role: "system", content: examConfig.system + " Always respond with valid JSON only." },
            { role: "user", content: prompt },
          ],
          temperature: 0.5,
          max_tokens: 6000,
        }),
      });

      if (!aiResponse.ok) {
        const errorText = await aiResponse.text();
        console.error("AI error:", aiResponse.status, errorText);
        throw new Error("AI quiz generation failed");
      }

      const aiData = await aiResponse.json();
      const aiContent = aiData.choices?.[0]?.message?.content || "";
      console.log("AI quiz response:", aiContent.substring(0, 500));

      const cleanedContent = aiContent
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

      try {
        try {
          const direct = JSON.parse(cleanedContent);
          if (Array.isArray(direct)) {
            questions = direct;
          } else {
            throw new Error("Not an array");
          }
        } catch {
          const jsonMatch = cleanedContent.match(/\[[\s\S]*\]/);
          if (jsonMatch) {
            questions = JSON.parse(jsonMatch[0]);
          } else {
            throw new Error("No JSON array found in AI response");
          }
        }
      } catch (parseError) {
        console.error("JSON parse error:", parseError);
        console.error("Raw AI content (first 1000 chars):", aiContent.substring(0, 1000));
        return new Response(
          JSON.stringify({ error: "Quiz generation failed: The AI returned invalid JSON. Please try again." }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (!Array.isArray(questions) || questions.length === 0) {
        console.error("No questions parsed from AI response");
        return new Response(
          JSON.stringify({ error: "Quiz generation failed: No questions were generated. Please try again." }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      console.log(`Parsed ${questions.length} questions from AI response`);
    }

    // ── Shared: Save quiz + questions to the database ──────────────────────
    const { data: quiz, error: quizError } = await supabase
      .from("quizzes")
      .insert({
        user_id: quizUserId,
        document_id: documentId,
        title: title || `Quiz: ${document.filename}`,
        question_count: questions.length,
        mode,
        time_limit_minutes: mode === "exam" ? timeLimitMinutes : null,
        exam_type: normalizedExamType,
      })
      .select()
      .single();

    if (quizError || !quiz) {
      console.error("Quiz creation error:", quizError);
      return new Response(
        JSON.stringify({ error: "Failed to create quiz" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let savedCount = 0;
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const kuIndex = Math.min(q.knowledge_unit_index || 0, knowledgeUnits.length - 1);
      const knowledgeUnit = knowledgeUnits[kuIndex] as { id: string };

      const { data: question, error: qError } = await supabase
        .from("questions")
        .insert({
          knowledge_unit_id: knowledgeUnit.id,
          question_type: q.type === "mcq" ? "mcq" : q.type === "true_false" ? "true_false" : "fill_blank",
          question_text: q.question,
          options: q.options || null,
          correct_answer: q.correct_answer,
          explanation: q.explanation,
          difficulty: q.difficulty || "medium",
          exam_relevance: q.exam_relevance || null,
        })
        .select()
        .single();

      if (qError || !question) {
        console.error(`Question[${i}] insert error:`, JSON.stringify(qError));
        continue;
      }

      const { error: qqError } = await supabase.from("quiz_questions").insert({
        quiz_id: quiz.id,
        question_id: question.id,
        order_index: savedCount,
      });

      if (qqError) {
        console.error(`quiz_questions[${i}] insert error:`, JSON.stringify(qqError));
        continue;
      }

      savedCount++;
    }

    console.log(`Saved ${savedCount} of ${questions.length} questions`);

    if (savedCount === 0) {
      console.error("All question inserts failed — check RLS policies or column constraints");
      return new Response(
        JSON.stringify({ error: "Quiz generation failed: could not save questions. Please try again." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    await supabase
      .from("quizzes")
      .update({ question_count: savedCount })
      .eq("id", quiz.id);

    return new Response(
      JSON.stringify({ success: true, quizId: quiz.id, questionCount: savedCount }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Generate error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Quiz generation failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});