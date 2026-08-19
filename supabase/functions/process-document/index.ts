// @ts-nocheck — Supabase Edge Function (runs on Deno, not Node/browser)
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { encodeBase64 } from "https://deno.land/std@0.168.0/encoding/base64.ts";
import {
  checkIfPdfIsEncrypted,
  extractTextFromPdfBasic,
  extractJpegsFromPdf,
  extractStringsFromBinary
} from "./extractor.ts";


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

async function ocrImageBytes(
  imageBytes: Uint8Array,
  mimeType: string,
  aiApiKey: string,
  aiModel: string,
  aiCompletionsUrl: string
): Promise<string> {
  const base64Data = encodeBase64(imageBytes);
  
  const headers: Record<string, string> = {
    "Authorization": `Bearer ${aiApiKey}`,
    "Content-Type": "application/json",
  };
  
  const response = await fetch(aiCompletionsUrl, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: aiModel,
      messages: [
        {
          role: "system",
          content: "You are a highly accurate Optical Character Recognition (OCR) AI. Extract all readable text from the provided image. Do not summarize, do not comment, and do not add any conversational text. Return ONLY the extracted text, preserving the layout, paragraphs, and order as closely as possible. If no readable text is present in the image, reply with exactly: \"No readable text was found in this image.\""
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Extract all readable text from this image."
            },
            {
              type: "image_url",
              image_url: {
                "url": `data:${mimeType};base64,${base64Data}`
              }
            }
          ]
        }
      ],
      temperature: 0.1,
    }),
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    console.error("AI OCR API error:", response.status, errorText);
    throw new Error("OCR processing failed");
  }
  
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || "";
  
  if (content.includes("No readable text was found in this image.")) {
    return "";
  }
  
  return content;
}

async function ocrPdfBytes(
  pdfBytes: Uint8Array,
  aiApiKey: string,
  aiModel: string,
  aiCompletionsUrl: string
): Promise<string> {
  const jpegs = extractJpegsFromPdf(pdfBytes);
  if (jpegs.length === 0) {
    throw new Error("No readable content was found in this PDF.");
  }
  
  let fullText = "";
  const maxPages = Math.min(jpegs.length, 10);
  for (let i = 0; i < maxPages; i++) {
    console.log(`OCRing PDF page ${i + 1}/${maxPages}...`);
    const pageText = await ocrImageBytes(jpegs[i], "image/jpeg", aiApiKey, aiModel, aiCompletionsUrl);
    if (pageText.trim()) {
      fullText += `Page ${i + 1}:\n${pageText}\n\n`;
    }
  }
  
  if (fullText.trim().length === 0) {
    throw new Error("No readable content was found in this PDF.");
  }
  
  return fullText;
}

async function cleanRawStringsWithAI(
  rawStrings: string,
  aiApiKey: string,
  aiModel: string,
  aiCompletionsUrl: string
): Promise<string> {
  const prompt = `The following text strings were extracted from a legacy binary Word document. Reconstruct and clean up the original document text. Remove all binary residue, metadata, or formatting codes. Reconstruct paragraphs, lists, and headings properly. Do not summarize or add comment. Return ONLY the reconstructed text.

RAW STRINGS:
${rawStrings.substring(0, 12000)}`;

  const headers: Record<string, string> = {
    "Authorization": `Bearer ${aiApiKey}`,
    "Content-Type": "application/json",
  };
  
  const response = await fetch(aiCompletionsUrl, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: aiModel,
      messages: [
        { role: "system", content: "You are a text reconstruction assistant. Reconstruct original document contents from messy extracted binary strings." },
        { role: "user", content: prompt }
      ],
      temperature: 0.1,
    }),
  });
  
  if (!response.ok) {
    throw new Error("Failed to clean legacy DOC strings using AI");
  }
  
  const data = await response.json();
  return data.choices?.[0]?.message?.content || "";
}

serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { documentId } = await req.json();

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

    // Require auth and enforce ownership
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !authData?.user?.id) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const userId = authData.user.id;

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

    if ((document.user_id as string) !== userId) {
      return new Response(
        JSON.stringify({ error: "Forbidden" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Update status to processing
    await supabase
      .from("documents")
      .update({ status: "processing" })
      .eq("id", documentId);

    // Download content from storage
    const { data: fileData, error: fileError } = await supabase.storage
      .from("documents")
      .download(document.file_path);

    if (fileError || !fileData) {
      console.error("File download error:", fileError?.message || "No data");
      throw new Error("Failed to download file from storage.");
    }

    const fileBuffer = await fileData.arrayBuffer();
    const bytes = new Uint8Array(fileBuffer);

    if (bytes.length === 0) {
      throw new Error("Uploaded file is empty.");
    }

    const filename = document.filename || "";
    const extension = filename.split('.').pop()?.toLowerCase() || "";

    const supportedExtensions = ["pdf", "jpg", "jpeg", "png", "doc", "docx"];
    if (!supportedExtensions.includes(extension)) {
      throw new Error("Unsupported file type. Please upload a PDF, DOC, DOCX, JPG, JPEG, or PNG file.");
    }

    let extractedText = "";

    if (extension === "pdf") {
      // Check for password protection
      if (checkIfPdfIsEncrypted(bytes)) {
        throw new Error("This PDF is password protected and cannot be processed.");
      }

      // Try basic text extraction
      const pdfStringDecoder = new TextDecoder("utf-8", { fatal: false });
      const pdfString = pdfStringDecoder.decode(bytes);
      extractedText = extractTextFromPdfBasic(pdfString);

      // OCR if scanned PDF
      if (extractedText.trim().length < 100) {
        if (!aiApiKey) {
          extractedText = `Scanned PDF: ${filename} (OCR skipped - AI_API_KEY not configured).`;
        } else {
          console.log("PDF contains little or no text. Running OCR on pages...");
          extractedText = await ocrPdfBytes(bytes, aiApiKey, aiModel, aiCompletionsUrl);
        }
      }
    } else if (["jpg", "jpeg", "png"].includes(extension)) {
      if (!aiApiKey) {
        extractedText = `Image: ${filename} (OCR skipped - AI_API_KEY not configured).`;
      } else {
        const mimeType = extension === "png" ? "image/png" : "image/jpeg";
        const text = await ocrImageBytes(bytes, mimeType, aiApiKey, aiModel, aiCompletionsUrl);
        if (!text || !text.trim()) {
          throw new Error("No readable text was found in this image.");
        }
        extractedText = text;
      }
    } else if (extension === "docx") {
      try {
        const mammoth = await import("npm:mammoth");
        const result = await mammoth.extractRawText({ buffer: bytes });
        extractedText = result.value;
        if (!extractedText || !extractedText.trim()) {
          throw new Error("Document has no readable text content.");
        }
      } catch (err) {
        console.error("Mammoth error:", err);
        throw new Error("Unable to read this document. Please upload a valid DOC/DOCX file.");
      }
    } else if (extension === "doc") {
      try {
        const rawStrings = extractStringsFromBinary(bytes);
        if (rawStrings.trim().length < 50) {
          throw new Error("Unable to read text from binary DOC.");
        }
        if (!aiApiKey) {
          extractedText = `Legacy Document: ${filename} (AI cleanup skipped - AI_API_KEY not configured).`;
        } else {
          extractedText = await cleanRawStringsWithAI(rawStrings, aiApiKey, aiModel, aiCompletionsUrl);
          if (!extractedText || !extractedText.trim()) {
            throw new Error("Cleaned text is empty.");
          }
        }
      } catch (err) {
        console.error("DOC parsing error:", err);
        throw new Error("Unable to read this document. Please upload a valid DOC/DOCX file.");
      }
    }

    console.log("Extracted text length:", extractedText.length);

    // Use AI to extract knowledge
    if (!aiApiKey) {
      console.error("AI_API_KEY not configured");
      // Create sample knowledge units for demo
      const sampleKnowledge = {
        units: [
          {
            topic: "Main Concepts from " + document.filename,
            concepts: ["Key Concept 1", "Key Concept 2", "Key Concept 3"],
            definitions: [
              { term: "Term 1", definition: "Definition of the first key term" },
              { term: "Term 2", definition: "Definition of the second key term" }
            ],
            facts: [
              "Important fact extracted from the document",
              "Another significant piece of information",
              "Third notable fact from the content"
            ],
            difficulty: "medium"
          }
        ]
      };

      for (const unit of sampleKnowledge.units) {
        await supabase.from("knowledge_units").insert({
          document_id: documentId,
          topic: unit.topic,
          concepts: unit.concepts,
          definitions: unit.definitions,
          facts: unit.facts,
          difficulty: unit.difficulty,
        });
      }

      await supabase
        .from("documents")
        .update({ status: "ready", page_count: 1 })
        .eq("id", documentId);

      return new Response(
        JSON.stringify({ success: true, message: "Document processed with sample data (API key not configured)" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!aiCompletionsUrl || !aiModel) {
      console.error("AI_BASE_URL or AI_MODEL not configured — using sample knowledge units");
      // Create sample knowledge units so the document shows as ready
      await supabase.from("knowledge_units").insert({
        document_id: documentId,
        topic: document.filename.replace(/\.pdf$/i, ""),
        concepts: ["Key Concept 1", "Key Concept 2", "Key Concept 3"],
        definitions: [
          { term: "Term 1", definition: "Definition of the first key term from the document" },
          { term: "Term 2", definition: "Definition of the second key term from the document" }
        ],
        facts: [
          "Important fact extracted from the document",
          "Another significant piece of information",
          "Third notable fact from the content"
        ],
        difficulty: "medium",
      });

      await supabase
        .from("documents")
        .update({ status: "ready", page_count: 1 })
        .eq("id", documentId);

      return new Response(
        JSON.stringify({ success: true, message: "Document processed with sample data (AI not fully configured)" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Call OpenRouter-compatible Chat Completions API
    const prompt = `Analyze the following educational text and extract structured knowledge units.
    
TEXT:
${extractedText.substring(0, 8000)}

Return a JSON object with the following structure:
{
  "units": [
    {
      "topic": "Main topic name",
      "concepts": ["concept1", "concept2", ...],
      "definitions": [{"term": "term", "definition": "definition"}, ...],
      "facts": ["fact1", "fact2", ...],
      "difficulty": "easy" | "medium" | "hard"
    }
  ]
}

Extract 2-5 knowledge units based on the content. Be thorough and accurate.
Return ONLY valid JSON, no markdown or explanations.`;

    const headers: Record<string, string> = {
      "Authorization": `Bearer ${aiApiKey}`,
      "Content-Type": "application/json",
    };

    if (aiAppUrl) {
      headers["HTTP-Referer"] = aiAppUrl;
    }

    if (aiAppName) {
      headers["X-Title"] = aiAppName;
    }

    const aiResponse = await fetch(aiCompletionsUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: aiModel,
        messages: [
          { role: "system", content: "You are a knowledge extraction AI. Extract structured learning content from educational materials. Always respond with valid JSON only." },
          { role: "user", content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 4000,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error("AI API error:", aiResponse.status, errorText);
      throw new Error("AI processing failed");
    }

    const aiData = await aiResponse.json();
    const aiContent = aiData.choices?.[0]?.message?.content || "";

    console.log("AI response:", aiContent.substring(0, 500));

    // Parse AI response
    let knowledge;
    try {
      // Try to extract JSON from the response
      const jsonMatch = aiContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        knowledge = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("Parse error:", parseError);
      // Use fallback
      knowledge = {
        units: [{
          topic: document.filename.replace(".pdf", ""),
          concepts: ["Concept 1", "Concept 2"],
          definitions: [],
          facts: ["Key information from the document"],
          difficulty: "medium"
        }]
      };
    }

    // Save knowledge units
    for (const unit of knowledge.units || []) {
      const { error: insertError } = await supabase.from("knowledge_units").insert({
        document_id: documentId,
        topic: unit.topic || "Untitled Topic",
        concepts: unit.concepts || [],
        definitions: unit.definitions || [],
        facts: unit.facts || [],
        difficulty: unit.difficulty || "medium",
      });

      if (insertError) {
        console.error("Insert error:", insertError);
      }
    }

    // Update document status
    await supabase
      .from("documents")
      .update({ status: "ready", page_count: 1 })
      .eq("id", documentId);

    return new Response(
      JSON.stringify({ success: true, units: knowledge.units?.length || 0 }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Process error:", error);

    try {
      const body = await req.clone().json().catch(() => null);
      const documentId = body?.documentId as string | undefined;
      if (documentId) {
        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
        const supabase = createClient(supabaseUrl, supabaseServiceKey);
        await supabase
          .from("documents")
          .update({
            status: "failed",
            error_message: error instanceof Error ? error.message : "Processing failed",
          })
          .eq("id", documentId);
      }
    } catch (_e) {
      // ignore
    }

    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Processing failed" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
