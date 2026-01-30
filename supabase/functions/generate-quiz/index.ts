import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface KnowledgeUnit {
  id: string;
  topic: string;
  concepts: string[];
  definitions: { term: string; definition: string }[];
  facts: string[];
  difficulty: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { documentId, title, questionCount = 10, mode = 'practice', timeLimitMinutes } = await req.json();

    if (!documentId) {
      return new Response(
        JSON.stringify({ error: "documentId is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const openrouterKey = Deno.env.get("OPENROUTER_API_KEY");

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get auth user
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
      return new Response(
        JSON.stringify({ error: "Document not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use document user_id if not authenticated
    const quizUserId = userId || document.user_id;

    // Get knowledge units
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

    console.log("Generating quiz from", knowledgeUnits.length, "knowledge units");

    // Build context from knowledge units
    const context = (knowledgeUnits as KnowledgeUnit[]).map(ku => {
      let text = `Topic: ${ku.topic}\n`;
      if (ku.concepts?.length) text += `Concepts: ${ku.concepts.join(", ")}\n`;
      if (ku.definitions?.length) {
        text += `Definitions:\n${ku.definitions.map(d => `- ${d.term}: ${d.definition}`).join("\n")}\n`;
      }
      if (ku.facts?.length) text += `Facts: ${ku.facts.join("; ")}\n`;
      return text;
    }).join("\n---\n");

    let questions: {
      type: string;
      question: string;
      options?: string[];
      correct_answer: string;
      explanation: string;
      difficulty: string;
      knowledge_unit_index: number;
    }[] = [];

    if (!openrouterKey) {
      console.log("No OpenRouter key, generating sample questions");
      // Generate sample questions for demo
      questions = [
        {
          type: "mcq",
          question: "What is the main topic discussed in the document?",
          options: ["Option A", "Option B", "Option C", "Option D"],
          correct_answer: "Option A",
          explanation: "This is the correct answer based on the document content.",
          difficulty: "easy",
          knowledge_unit_index: 0
        },
        {
          type: "true_false",
          question: "The document contains important educational content.",
          correct_answer: "True",
          explanation: "The document was uploaded for learning purposes.",
          difficulty: "easy",
          knowledge_unit_index: 0
        },
        {
          type: "mcq",
          question: "Which concept is most relevant to understanding this material?",
          options: ["Concept A", "Concept B", "Concept C", "Concept D"],
          correct_answer: "Concept B",
          explanation: "This concept is central to the topic.",
          difficulty: "medium",
          knowledge_unit_index: 0
        }
      ];
    } else {
      // Generate questions with AI
      const prompt = `Based on the following educational content, generate ${questionCount} quiz questions.

CONTENT:
${context.substring(0, 6000)}

Generate a mix of question types:
- MCQ (multiple choice with 4 options)
- true_false 
- fill_blank (where the answer is a specific word or short phrase)

Return a JSON array of questions:
[
  {
    "type": "mcq" | "true_false" | "fill_blank",
    "question": "Question text",
    "options": ["A", "B", "C", "D"] (only for mcq),
    "correct_answer": "Correct answer text",
    "explanation": "Brief explanation of why this is correct",
    "difficulty": "easy" | "medium" | "hard",
    "knowledge_unit_index": 0
  }
]

Make questions clear, unambiguous, and educational. Return ONLY valid JSON.`;

      const aiResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${openrouterKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": supabaseUrl,
        },
        body: JSON.stringify({
          model: "google/gemini-2.0-flash-001",
          messages: [
            { role: "system", content: "You are an expert educational quiz generator. Create clear, accurate questions that test understanding. Always respond with valid JSON only." },
            { role: "user", content: prompt }
          ],
          temperature: 0.5,
          max_tokens: 4000,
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

      try {
        const jsonMatch = aiContent.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          questions = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error("No JSON array found");
        }
      } catch (parseError) {
        console.error("Parse error:", parseError);
        // Fallback questions
        questions = [
          {
            type: "mcq",
            question: "Based on the document content, what is a key takeaway?",
            options: ["Option A", "Option B", "Option C", "Option D"],
            correct_answer: "Option A",
            explanation: "This represents the main learning from the document.",
            difficulty: "medium",
            knowledge_unit_index: 0
          }
        ];
      }
    }

    // Create quiz with mode
    const { data: quiz, error: quizError } = await supabase
      .from("quizzes")
      .insert({
        user_id: quizUserId,
        document_id: documentId,
        title: title || `Quiz: ${document.filename}`,
        question_count: questions.length,
        mode: mode,
        time_limit_minutes: mode === 'exam' ? timeLimitMinutes : null,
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

    // Insert questions
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const kuIndex = Math.min(q.knowledge_unit_index || 0, knowledgeUnits.length - 1);
      const knowledgeUnit = knowledgeUnits[kuIndex];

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
        })
        .select()
        .single();

      if (qError) {
        console.error("Question insert error:", qError);
        continue;
      }

      // Link to quiz
      await supabase.from("quiz_questions").insert({
        quiz_id: quiz.id,
        question_id: question.id,
        order_index: i,
      });
    }

    // Update quiz question count
    await supabase
      .from("quizzes")
      .update({ question_count: questions.length })
      .eq("id", quiz.id);

    return new Response(
      JSON.stringify({ success: true, quizId: quiz.id, questionCount: questions.length }),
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
