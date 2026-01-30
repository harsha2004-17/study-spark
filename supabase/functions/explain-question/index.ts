import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface ExplainRequest {
  question_text: string;
  options: string[];
  correct_answer: string;
  mode: "exam" | "practice";
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { question_text, options, correct_answer, mode } = await req.json() as ExplainRequest;

    if (!question_text || !correct_answer) {
      return new Response(
        JSON.stringify({ error: "question_text and correct_answer are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");
    
    if (!lovableApiKey) {
      // Return a basic explanation if no API key
      const basicExplanation = mode === "exam" 
        ? {
            correct_explanation: `The correct answer is "${correct_answer}".`,
            options_analysis: options?.reduce((acc, opt, i) => {
              const letter = String.fromCharCode(65 + i);
              acc[letter] = opt === correct_answer 
                ? "This is the correct answer."
                : "This option is incorrect.";
              return acc;
            }, {} as Record<string, string>) || {}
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

    // Build the prompt based on mode
    const optionsText = options?.map((opt, i) => `${String.fromCharCode(65 + i)}. ${opt}`).join("\n") || "";
    
    const prompt = mode === "exam" 
      ? `ROLE:
You are an expert subject tutor.

TASK:
Analyze the following MCQ AFTER a timed quiz attempt.

CONSTRAINTS:
- Keep explanations concise (1–2 lines per option)
- Explain all options, not only the correct one
- Mention real-world or practical use where applicable
- Do NOT repeat the question

INPUT:
Question: ${question_text}
Options:
${optionsText}
Correct Answer: ${correct_answer}

OUTPUT FORMAT (JSON ONLY):
{
  "correct_explanation": "",
  "options_analysis": {
    "A": "short explanation + use",
    "B": "short explanation + use",
    "C": "short explanation + use",
    "D": "short explanation + use"
  }
}`
      : `ROLE:
You are a patient and clear subject mentor.

TASK:
Explain an MCQ in a learning-focused way for practice mode.

CONSTRAINTS:
- Explain EVERY option clearly
- 2–4 lines per option
- Include intuition or practical application
- Assume the learner is revising concepts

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

    console.log("Generating explanation with mode:", mode);

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { 
            role: "system", 
            content: "You are an expert educational tutor. Respond ONLY with valid JSON matching the requested format. No markdown, no code blocks, just pure JSON." 
          },
          { role: "user", content: prompt }
        ],
        temperature: 0.4,
        max_tokens: 2000,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error("AI error:", aiResponse.status, errorText);
      throw new Error("AI explanation generation failed");
    }

    const aiData = await aiResponse.json();
    const aiContent = aiData.choices?.[0]?.message?.content || "";

    console.log("AI response:", aiContent.substring(0, 300));

    // Parse the JSON response
    let explanation;
    try {
      // Try to extract JSON from the response
      const jsonMatch = aiContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        explanation = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("Parse error:", parseError);
      // Fallback explanation
      explanation = mode === "exam"
        ? {
            correct_explanation: `The correct answer is "${correct_answer}".`,
            options_analysis: {}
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
